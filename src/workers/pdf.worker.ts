import fontkit from '@pdf-lib/fontkit';
import { PDFDocument, rgb, type PDFImage } from 'pdf-lib';
import { UserError } from '../utils/errors';
import { getExtension } from '../utils/files';
import { parseRanges } from '../utils/ranges';
import { serve } from './reply';

export type PdfRequest =
  | { op: 'merge'; files: File[] }
  | { op: 'split'; file: File; mode: 'ranges' | 'pages' | 'extract'; ranges: string }
  | { op: 'images'; files: File[]; pageSize: string; margin: number }
  | { op: 'resave'; file: File }
  | { op: 'jpegs'; pages: { data: ArrayBuffer; width: number; height: number }[] }
  | { op: 'text'; file: File; fontSize: number; pageSize: string; fontUrl: string };

export interface PdfPart { bytes: Uint8Array; label: string }

const SIZES: Record<string, [number, number]> = { a4: [595.28, 841.89], letter: [612, 792] };

async function open(file: File) {
  try {
    const doc = await PDFDocument.load(await file.arrayBuffer());
    // pdf-lib parses leniently; reading the page tree exposes damaged files.
    if (!doc.getPageCount()) throw new Error('No pages');
    return doc;
  } catch (e) {
    if (e instanceof Error && /encrypted/i.test(e.message)) {
      throw new UserError(`${file.name} is password-protected. Remove the password and try again.`);
    }
    throw new UserError(`${file.name} is damaged or not a valid PDF.`);
  }
}

async function pick(source: PDFDocument, indexes: number[]) {
  const out = await PDFDocument.create();
  for (const page of await out.copyPages(source, indexes)) out.addPage(page);
  return out.save();
}

async function embed(doc: PDFDocument, file: File): Promise<PDFImage> {
  const ext = getExtension(file.name);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new UserError(`${file.name} is damaged or cannot be decoded.`);
  }
  const { width, height } = bitmap;
  if (width * height > 50_000_000) throw new UserError(`${file.name} is larger than 50 megapixels.`);
  // Re-encode through a canvas so EXIF rotation is applied and every input type is supported.
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const jpeg = ext === 'jpg' || ext === 'jpeg';
  const blob = await canvas.convertToBlob({ type: jpeg ? 'image/jpeg' : 'image/png', quality: 0.95 });
  const data = await blob.arrayBuffer();
  return jpeg ? doc.embedJpg(data) : doc.embedPng(data);
}

async function textToPdf(req: Extract<PdfRequest, { op: 'text' }>) {
  const text = (await req.file.text()).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const response = await fetch(req.fontUrl);
  if (!response.ok) throw new UserError('The PDF font could not be loaded. Check your connection and retry.');
  const font = await doc.embedFont(await response.arrayBuffer(), { subset: true });
  const supported = new Set(font.getCharacterSet());
  const missing = [...new Set(text)].filter((c) => c !== '\n' && !supported.has(c.codePointAt(0)!));
  if (missing.length) {
    throw new UserError(`The built-in font cannot draw these characters: ${missing.slice(0, 8).join(' ')}. Latin, Greek and Cyrillic text is supported.`);
  }
  const [w, h] = SIZES[req.pageSize] ?? SIZES.a4!;
  const margin = 50;
  const size = req.fontSize;
  const lineHeight = size * 1.4;
  const widths = new Map<string, number>();
  const widthOf = (c: string) => {
    let v = widths.get(c);
    if (v === undefined) widths.set(c, (v = font.widthOfTextAtSize(c, size)));
    return v;
  };
  let page = doc.addPage([w, h]);
  let y = h - margin - size;
  const draw = (line: string) => {
    if (y < margin) { page = doc.addPage([w, h]); y = h - margin - size; }
    if (line) page.drawText(line, { x: margin, y, size, font, color: rgb(0.08, 0.08, 0.1) });
    y -= lineHeight;
  };
  for (const paragraph of text.split('\n')) {
    let line = '';
    let width = 0;
    for (const char of paragraph) {
      if (width + widthOf(char) > w - margin * 2 && line) {
        const space = line.lastIndexOf(' ');
        const cut = space > 0 ? space : line.length;
        draw(line.slice(0, cut));
        line = line.slice(cut).replace(/^ /, '');
        width = [...line].reduce((s, c) => s + widthOf(c), 0);
      }
      line += char;
      width += widthOf(char);
    }
    draw(line);
  }
  return doc.save();
}

serve<PdfRequest, PdfPart[]>(async (req, progress) => {
  if (req.op === 'merge') {
    const out = await PDFDocument.create();
    for (const [i, file] of req.files.entries()) {
      const source = await open(file);
      for (const page of await out.copyPages(source, source.getPageIndices())) out.addPage(page);
      progress((i + 1) / (req.files.length + 1));
    }
    return [{ bytes: await out.save(), label: '' }];
  }
  if (req.op === 'split') {
    const source = await open(req.file);
    const count = source.getPageCount();
    const groups = req.mode === 'pages' ? source.getPageIndices().map((i) => [i]) : parseRanges(req.ranges, count);
    if (req.mode === 'extract') return [{ bytes: await pick(source, groups.flat()), label: '-extracted' }];
    const parts: PdfPart[] = [];
    const pad = String(count).length;
    for (const [i, group] of groups.entries()) {
      const first = String(group[0]! + 1).padStart(pad, '0');
      const last = String(group.at(-1)! + 1).padStart(pad, '0');
      parts.push({ bytes: await pick(source, group), label: first === last ? `-page-${first}` : `-pages-${first}-${last}` });
      progress((i + 1) / groups.length);
    }
    return parts;
  }
  if (req.op === 'images') {
    const doc = await PDFDocument.create();
    for (const [i, file] of req.files.entries()) {
      const image = await embed(doc, file);
      const m = req.margin;
      const base = SIZES[req.pageSize];
      if (!base) {
        const page = doc.addPage([image.width + m * 2, image.height + m * 2]);
        page.drawImage(image, { x: m, y: m, width: image.width, height: image.height });
      } else {
        const [w, h] = image.width > image.height ? [base[1], base[0]] : base;
        const scale = Math.min((w - m * 2) / image.width, (h - m * 2) / image.height);
        const iw = image.width * scale;
        const ih = image.height * scale;
        doc.addPage([w, h]).drawImage(image, { x: (w - iw) / 2, y: (h - ih) / 2, width: iw, height: ih });
      }
      progress((i + 1) / (req.files.length + 1));
    }
    return [{ bytes: await doc.save(), label: '' }];
  }
  if (req.op === 'resave') {
    const doc = await open(req.file);
    return [{ bytes: await doc.save({ useObjectStreams: true }), label: '-compressed' }];
  }
  if (req.op === 'jpegs') {
    const doc = await PDFDocument.create();
    for (const p of req.pages) {
      const image = await doc.embedJpg(p.data);
      doc.addPage([p.width, p.height]).drawImage(image, { x: 0, y: 0, width: p.width, height: p.height });
    }
    return [{ bytes: await doc.save(), label: '-compressed' }];
  }
  return [{ bytes: await textToPdf(req), label: '' }];
});
