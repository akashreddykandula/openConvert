// End-to-end tests: drives the production build in Chromium and inspects real downloads.
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { PDFDocument } from 'pdf-lib';
import { chromium } from 'playwright';
import { preview } from 'vite';
import XLSX from 'xlsx';

const fx = (n) => fileURLToPath(new URL(`../fixtures/${n}`, import.meta.url));
const shots = fileURLToPath(new URL('./output/', import.meta.url));
await mkdir(shots, { recursive: true });

const server = await preview({ preview: { port: 4317, strictPort: true }, logLevel: 'error' });
const base = 'http://localhost:4317';
// Set CHROMIUM_PATH to use an already-installed Chromium.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const context = await browser.newContext({ acceptDownloads: true });
const external = [];
const consoleErrors = [];
context.on('request', (r) => { if (!/^(http:\/\/localhost|blob:|data:)/.test(r.url())) external.push(r.url()); });
const page = await context.newPage();
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`${page.url()} ${m.text()}`); });
page.on('pageerror', (e) => consoleErrors.push(e.message));

const only = process.argv[2];
let passed = 0;
const failures = [];
async function test(name, fn) {
  if (only && !name.includes(only)) return;
  try { await fn(); passed++; console.log('  ok  ', name); }
  catch (e) { failures.push(name); console.log('  FAIL', name, '\n       ', e.message.split('\n').slice(0, 6).join('\n        ')); }
}

const card = () => page.getByTestId('file-card');
const button = (name) => page.getByRole('button', { name, exact: true });
async function open(id, files) {
  await page.goto(`${base}/tools/${id}`);
  await page.locator('input[type=file]').setInputFiles(files.map(fx));
}
async function settle(timeout = 120_000) {
  await page.waitForFunction(() => {
    const c = [...document.querySelectorAll('[data-testid=file-card]')];
    return c.length && c.every((e) => ['completed', 'failed', 'cancelled'].includes(e.dataset.status));
  }, null, { timeout });
}
async function download(locator) {
  const [d] = await Promise.all([page.waitForEvent('download'), locator.click()]);
  return { name: d.suggestedFilename(), data: await readFile(await d.path()) };
}
const zip = async () => {
  const z = await download(button('Download ZIP'));
  assert.equal(z.name, 'openconvert-results.zip');
  const loaded = await JSZip.loadAsync(z.data);
  const out = {};
  for (const [n, f] of Object.entries(loaded.files)) out[n] = await f.async('nodebuffer');
  return out;
};
async function convert(id, files, options = {}, expect = 'completed') {
  await open(id, files);
  await page.getByTestId('file-card').or(page.getByRole('list', { name: 'Files in output order' })).first().waitFor();
  for (const [k, v] of Object.entries(options)) {
    const el = page.locator(`#opt-${k}`);
    if ((await el.evaluate((e) => e.tagName)) === 'SELECT') await el.selectOption(v);
    else await el.fill(v);
  }
  await button('Convert').click();
  await settle();
  const statuses = await card().evaluateAll((c) => c.map((e) => e.dataset.status));
  if (expect === 'completed') {
    const errors = await page.locator('[data-testid=file-card] [role=alert]').allTextContents();
    assert.ok(statuses.every((s) => s === 'completed'), `${statuses} ${errors}`);
    return zip();
  }
  return statuses;
}
const magic = (buf, hex) => assert.equal(buf.subarray(0, hex.length / 2).toString('hex'), hex);
const names = (z) => Object.keys(z).filter((n) => n !== 'conversion-summary.txt').sort();
const dims = (buf) => [buf.readUInt32BE(16), buf.readUInt32BE(20)];
const pages = async (buf) => (await PDFDocument.load(buf)).getPages().map((p) => Math.round(p.getHeight()));

console.log('Conversions');
await test('jpg-to-png bulk, duplicate skipped, individual download', async () => {
  await open('jpg-to-png', ['photo.jpg']);
  await card().first().waitFor();
  await page.locator('input[type=file]').setInputFiles(fx('photo.jpg'));
  await page.getByText('already in the list').waitFor();
  await button('Convert').click(); await settle();
  const one = await download(button('Download photo.png'));
  magic(one.data, '89504e47'); assert.deepEqual(dims(one.data), [900, 200]);
});
await test('png-to-jpg', async () => magic((await convert('png-to-jpg', ['text.png', 'clear.png']))['clear.jpg'], 'ffd8ff'));
await test('webp-converter', async () => { const z = await convert('webp-converter', ['photo.jpg', 'text.png']); assert.equal(z['photo.webp'].subarray(8, 12).toString(), 'WEBP'); });
await test('image-converter reads bmp/tiff/webp, names do not collide', async () => {
  const z = await convert('image-converter', ['pic.bmp', 'pic.tiff', 'pic.webp']);
  assert.deepEqual(names(z), ['pic (2).png', 'pic (3).png', 'pic.png']);
  for (const n of names(z)) assert.deepEqual(dims(z[n]), [900, 200]);
});
await test('image-converter writes bmp', async () => magic((await convert('image-converter', ['text.png'], { format: 'bmp' }))['text.bmp'], '424d'));
await test('image-converter writes tiff', async () => magic((await convert('image-converter', ['text.png'], { format: 'tiff' }))['text.tiff'], '4d4d002a'));
await test('image-compressor shrinks a jpg', async () => {
  const z = await convert('image-compressor', ['photo.jpg']);
  assert.ok(z['photo-compressed.jpg'].length < (await readFile(fx('photo.jpg'))).length);
});
await test('image-resizer keeps aspect ratio', async () => assert.deepEqual(dims((await convert('image-resizer', ['text.png'], { width: '320' }))['text-resized.png']), [320, 71]));
await test('pdf-to-images', async () => {
  const z = await convert('pdf-to-images', ['three.pdf'], { dpi: '72' });
  assert.deepEqual(names(z), ['three-page-1.png', 'three-page-2.png', 'three-page-3.png']);
  assert.deepEqual(dims(z['three-page-3.png']), [300, 203]);
});
await test('images-to-pdf', async () => assert.equal((await pages((await convert('images-to-pdf', ['photo.jpg', 'pic.webp', 'clear.png']))['images.pdf'])).length, 3));
await test('pdf-merge respects reordering', async () => {
  await open('pdf-merge', ['three.pdf', 'two.pdf']);
  await button('Move two.pdf up').click();
  await button('Convert').click(); await settle();
  assert.deepEqual(await pages((await zip())['merged.pdf']), [201, 202, 201, 202, 203]);
});
await test('pdf-split per page', async () => assert.equal(names(await convert('pdf-split', ['three.pdf'])).length, 3));
await test('pdf-split ranges', async () => {
  const z = await convert('pdf-split', ['three.pdf'], { mode: 'ranges', ranges: '1-2, 3' });
  assert.deepEqual(await pages(z['three-pages-1-2.pdf']), [201, 202]);
});
await test('pdf-extract', async () => assert.deepEqual(await pages((await convert('pdf-extract', ['three.pdf'], { ranges: '3,1' }))['three-extracted.pdf']), [203, 201]));
await test('pdf-compress shrinks a scan', async () => {
  const z = await convert('pdf-compress', ['scan.pdf'], { mode: 'rasterize', dpi: '72', quality: '30' });
  assert.ok(z['scan-compressed.pdf'].length < (await readFile(fx('scan.pdf'))).length);
});
await test('pdf-to-text', async () => assert.match(String((await convert('pdf-to-text', ['three.pdf']))['three.txt']), /Page 3 of three\.pdf/));
await test('broken pdf fails with a readable message', async () => {
  assert.deepEqual(await convert('pdf-split', ['broken.pdf'], {}, 'failed'), ['failed']);
  await page.getByText(/damaged or not a valid PDF/).waitFor();
});
await test('ocr image and scanned pdf, preview, docx', async () => {
  await open('image-to-text', ['text.png', 'scan.pdf']);
  await page.getByLabel('Also create a DOCX file').check();
  await button('Convert').click(); await settle(180_000);
  const z = await zip();
  assert.deepEqual(names(z), ['scan.docx', 'scan.txt', 'text.docx', 'text.txt']);
  for (const n of ['text.txt', 'scan.txt']) assert.match(String(z[n]), /Hello\s+OpenConvert\s+2026/);
  await button('View text of text.txt').click();
  assert.match(await page.getByLabel('Extracted text').inputValue(), /Hello/);
});
await test('docx-to-pdf keeps all text across pages', async () => {
  const z = await convert('docx-to-pdf', ['report.docx']);
  await writeFile(`${shots}report.pdf`, z['report.pdf']);
  assert.ok((await pages(z['report.pdf'])).length >= 2);
  await convert('pdf-to-text', [`../e2e/output/report.pdf`]).then((t) => {
    const text = String(t['report.txt']).replace(/\s+/g, ' ');
    for (const word of ['Quarterly', 'North', '1200', 'Line 1:', 'Line 45:', 'Line 70:', 'near the river', 'zebra.']) assert.ok(text.includes(word), `missing ${word}`);
  });
});
await test('pdf-to-docx gives editable text', async () => {
  const z = await convert('pdf-to-docx', ['three.pdf']);
  await writeFile(`${shots}three.docx`, z['three.docx']);
  const xml = await (await JSZip.loadAsync(z['three.docx'])).file('word/document.xml').async('string');
  for (const n of [1, 2, 3]) assert.match(xml, new RegExp(`Page ${n} of three`));
});
await test('pdf-to-docx exact look', async () => {
  const z = await convert('pdf-to-docx', ['two.pdf'], { mode: 'images' });
  await writeFile(`${shots}two.docx`, z['two.docx']);
  const media = Object.keys((await JSZip.loadAsync(z['two.docx'])).files).filter((n) => /word\/media\/./.test(n));
  assert.equal(media.length, 2);
});
await test('excel-to-csv, one per sheet', async () => {
  const z = await convert('excel-to-csv', ['book.xlsx']);
  assert.match(String(z['book-People.csv']), /007,"Asha, R"\r\n2,'=1\+1/);
  assert.ok(z['book-Other.csv']);
});
await test('csv-to-excel keeps leading zeros', async () => {
  const book = XLSX.read((await convert('csv-to-excel', ['data.csv']))['data.xlsx']);
  assert.equal(book.Sheets.Sheet1.A2.v, '007'); assert.equal(book.Sheets.Sheet1.A3.v, 2);
});
await test('xls-to-xlsx', async () => magic((await convert('xls-to-xlsx', ['old.xls']))['old.xlsx'], '504b0304'));
await test('json-to-csv', async () => assert.match(String((await convert('json-to-csv', ['data.json']))['data.csv']), /^a,b\.c,d/));
await test('csv-to-json', async () => assert.equal(JSON.parse(String((await convert('csv-to-json', ['data.csv']))['data.json']))[0].name, 'Asha, R'));
await test('txt-to-pdf with non-ASCII text', async () => magic((await convert('txt-to-pdf', ['notes.txt']))['notes.pdf'], '25504446'));
await test('audio wav to mp3', async () => assert.ok((await convert('audio-converter', ['tone.wav']))['tone.mp3'].length > 1000));
await test('audio mp3 to wav', async () => magic((await convert('audio-converter', ['tone.mp3'], { format: 'wav' }))['tone.wav'], '52494646'));
await test('mp4-to-webm', async () => magic((await convert('mp4-to-webm', ['clip.mp4']))['clip.webm'], '1a45dfa3'));
await test('video-to-gif', async () => magic((await convert('video-to-gif', ['clip.mp4']))['clip.gif'], '47494638'));
await test('extract-audio', async () => assert.ok((await convert('extract-audio', ['clip.mp4']))['clip.mp3'].length > 1000));
await test('extract-audio without a track fails clearly', async () => {
  await convert('extract-audio', ['silent.mp4'], {}, 'failed');
  await page.getByText(/no track of the kind needed/).waitFor();
});
await test('video-compressor', async () => {
  const r = await convert('video-compressor', ['clip.mp4'], { crf: '40' }, 'any');
  assert.deepEqual(r, ['completed']);
});

console.log('Workflows');
await test('invalid types are rejected with a reason', async () => {
  await open('jpg-to-png', ['notes.txt']);
  await page.getByText(/Unsupported type/).waitFor();
  await open('png-to-jpg', ['fake.png']);
  await page.getByText(/do not match/).waitFor();
  assert.equal(await card().count(), 0);
});
await test('drag and drop', async () => {
  await page.goto(`${base}/tools/png-to-jpg`);
  const bytes = [...(await readFile(fx('text.png')))];
  const data = await page.evaluateHandle((b) => { const d = new DataTransfer(); d.items.add(new File([new Uint8Array(b)], 'dropped.png')); return d; }, bytes);
  await page.getByText('Drag and drop files here').dispatchEvent('drop', { dataTransfer: data });
  await page.getByText('dropped.png').waitFor();
});
await test('partial failure keeps successes, retry, remove, clear', async () => {
  await open('pdf-split', ['two.pdf', 'broken.pdf']);
  await button('Convert').click(); await settle();
  assert.match(await page.getByTestId('counts').textContent(), /1 completed · 1 failed · 0 remaining/);
  assert.equal(names(await zip()).length, 2);
  await button('Retry broken.pdf').click(); await settle();
  await button('Remove broken.pdf').click();
  assert.equal(await card().count(), 1);
  await button('Clear all').click();
  assert.equal(await card().count(), 0);
});
await test('cancel one and cancel all', async () => {
  await open('mp4-to-webm', ['clip.mp4', 'silent.mp4']);
  await button('Convert').click();
  await button('Cancel silent.mp4').click();
  await button('Cancel all').click();
  await settle();
  assert.deepEqual(await card().evaluateAll((c) => c.map((e) => e.dataset.status)), ['cancelled', 'cancelled']);
  await button('Retry clip.mp4').click(); await settle();
  assert.equal(await card().first().getAttribute('data-status'), 'completed');
});
await test('home drop suggests tools and hands files over', async () => {
  await page.goto(base);
  await page.locator('input[type=file]').setInputFiles(fx('data.csv'));
  await page.getByRole('link', { name: /CSV to JSON/ }).first().click();
  await card().waitFor();
});
await test('routes, navigation, 404', async () => {
  await page.goto(base);
  for (const [link, heading] of [['All Tools', 'All Tools'], ['Image Converter', 'Image Converter'], ['PDF Converter', 'PDF Converter'], ['OCR', 'Image to Text'], ['About', 'About OpenConvert'], ['Home', 'Convert Anything. In Bulk.']]) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: link, exact: true }).click();
    await page.getByRole('heading', { level: 1, name: heading }).waitFor();
  }
  await page.goto(`${base}/nope`);
  await page.getByText('Page not found').waitFor();
});
await test('filter chips and artwork load', async () => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(base);
  await button('Audio').click();
  await page.getByRole('link', { name: /Audio Converter/ }).waitFor();
  await page.goto(`${base}/tools`);
  const broken = await page.evaluate(async () => {
    const images = [...document.images];
    await Promise.all(images.map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); }));
    return images.filter((i) => !i.naturalWidth).map((i) => i.src);
  });
  assert.deepEqual(broken, []);
});
await test('no horizontal overflow at six widths, both themes', async () => {
  for (const width of [320, 375, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/tools', '/about', '/tools/image-resizer', '/tools/images-to-pdf']) {
      await page.goto(base + path);
      if (path.includes('/tools/')) {
        await page.locator('input[type=file]').setInputFiles({ name: 'a-very-long-file-name-without-any-spaces-'.repeat(3) + '.png', mimeType: 'image/png', buffer: await readFile(fx('text.png')) });
        await button('Convert').click();
        if (path.endsWith('resizer')) await settle(); else await button('Download ZIP').waitFor();
      }
      await page.locator('h1').waitFor();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(over <= 0, `${path} overflows by ${over}px at ${width}`);
      if ([320, 768, 1440].includes(width) && (path === '/' || path.endsWith('resizer'))) {
        await page.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.decode().catch(() => {}); })));
        await page.screenshot({ path: `${shots}${path === '/' ? 'home' : 'tool'}-${width}.png`, fullPage: true });
      }
    }
  }
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(base);
  await button('Menu').click();
  await page.getByRole('navigation', { name: 'Mobile' }).getByRole('link', { name: 'About' }).click();
  await page.getByRole('heading', { level: 1, name: 'About OpenConvert' }).waitFor();
  await button('Switch to dark theme').click();
  await page.goto(`${base}/tools/pdf-compress`);
  assert.ok(await page.evaluate(() => document.documentElement.classList.contains('dark')), 'theme persists');
  await page.locator('h1').waitFor();
  await page.screenshot({ path: `${shots}tool-dark-375.png`, fullPage: true });
});
await test('password-protected pdf is explained', async () => {
  for (const id of ['pdf-split', 'pdf-to-images']) {
    await convert(id, ['locked.pdf'], {}, 'failed');
    await page.getByText(/password-protected/).waitFor();
  }
});
await test('bulk batch of 60 files', async () => {
  await page.goto(`${base}/tools/png-to-jpg`);
  const buffer = await readFile(fx('text.png'));
  await page.locator('input[type=file]').setInputFiles(Array.from({ length: 60 }, (_, i) => ({ name: `image-${i}.png`, mimeType: 'image/png', buffer })));
  await button('Convert').click(); await settle();
  assert.equal(names(await zip()).length, 60);
});
await test('oversized file is rejected', async () => {
  await page.goto(`${base}/tools/txt-to-pdf`);
  await page.locator('input[type=file]').setInputFiles({ name: 'big.txt', mimeType: 'text/plain', buffer: Buffer.alloc(21 * 1024 * 1024, 65) });
  await page.getByText(/larger than the 20 MB limit/).waitFor();
});
await test('no third-party requests', async () => assert.deepEqual(external, []));
await test('no console errors', async () => assert.deepEqual(consoleErrors, []));

await browser.close();
await server.close();
console.log(`\n${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
