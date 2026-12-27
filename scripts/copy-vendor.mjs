// Copies engine binaries out of node_modules so the app serves them itself (no third-party CDN).
import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const mod = (...p) => join(root, 'node_modules', ...p);
const out = (...p) => join(root, 'public', 'vendor', ...p);

async function copy(from, to) {
  await mkdir(dirname(to), { recursive: true });
  await copyFile(from, to);
}

for (const f of ['ffmpeg-core.js', 'ffmpeg-core.wasm']) await copy(mod('@ffmpeg/core/dist/esm', f), out('ffmpeg', f));
await copy(mod('tesseract.js/dist/worker.min.js'), out('tesseract', 'worker.min.js'));
for (const f of await readdir(mod('tesseract.js-core'))) {
  if (f.includes('lstm') && /\.(js|wasm)$/.test(f)) await copy(mod('tesseract.js-core', f), out('tesseract', 'core', f));
}
await copy(mod('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'), out('tessdata', 'eng.traineddata.gz'));
await copy(mod('dejavu-fonts-ttf/ttf/DejaVuSans.ttf'), out('fonts', 'DejaVuSans.ttf'));
// PDF.js needs these to render PDFs that use CJK encodings or non-embedded standard fonts.
for (const dir of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) {
  for (const f of await readdir(mod('pdfjs-dist', dir))) await copy(mod('pdfjs-dist', dir, f), out('pdfjs', dir, f));
}
console.log('Vendor assets copied to public/vendor');
