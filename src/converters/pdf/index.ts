import { runWorker } from '../../services/runWorker';
import type { ConvertContext, Converter, OutputFile } from '../../types';
import { throwIfAborted, UserError } from '../../utils/errors';
import { formatBytes, outputName } from '../../utils/files';
import { parseRanges } from '../../utils/ranges';
import type { PdfPart, PdfRequest } from '../../workers/pdf.worker';
import { openPdf, pageText, renderPage } from './pdfjs';

const worker = () => new Worker(new URL('../../workers/pdf.worker.ts', import.meta.url), { type: 'module' });
const run = (request: PdfRequest, ctx: ConvertContext) => runWorker<PdfPart[]>(worker, request, ctx.signal, ctx.onProgress);
const toPdf = (bytes: Uint8Array) => new Blob([bytes as BlobPart], { type: 'application/pdf' });
const named = (parts: PdfPart[], source: string): OutputFile[] =>
  parts.map((p) => ({ name: outputName(source, 'pdf', p.label), blob: toPdf(p.bytes) }));

export const mergePdf: Converter = async (files, ctx) => {
  const [part] = await run({ op: 'merge', files }, ctx);
  return [{ name: 'merged.pdf', blob: toPdf(part!.bytes) }];
};

export const splitPdf = (extract: boolean): Converter => async ([file], ctx) => {
  const mode = extract ? 'extract' : (String(ctx.options.mode) as 'ranges' | 'pages');
  return named(await run({ op: 'split', file: file!, mode, ranges: String(ctx.options.ranges ?? '') }, ctx), file!.name);
};

export const imagesToPdf: Converter = async (files, ctx) => {
  const request: PdfRequest = { op: 'images', files, pageSize: String(ctx.options.pageSize), margin: Number(ctx.options.margin) };
  const [part] = await run(request, ctx);
  const name = files.length === 1 ? outputName(files[0]!.name, 'pdf') : 'images.pdf';
  return [{ name, blob: toPdf(part!.bytes) }];
};

export const textToPdf: Converter = async ([file], ctx) => {
  const fontUrl = new URL(`${import.meta.env.BASE_URL}vendor/fonts/DejaVuSans.ttf`, location.origin).href;
  const request: PdfRequest = { op: 'text', file: file!, fontUrl, fontSize: Number(ctx.options.fontSize), pageSize: String(ctx.options.pageSize) };
  return named(await run(request, ctx), file!.name);
};

export const pdfToImages: Converter = async ([file], { options, signal, onProgress }) => {
  const format = String(options.format) === 'jpg' ? 'jpg' : 'png';
  const { doc, close } = await openPdf(file!, signal);
  try {
    const wanted = String(options.ranges ?? '').trim();
    const pages = wanted ? parseRanges(wanted, doc.numPages).flat() : Array.from({ length: doc.numPages }, (_, i) => i);
    if (pages.length > 300) throw new UserError('Render at most 300 pages at a time. Enter a smaller page range.');
    const pad = String(doc.numPages).length;
    const outputs: OutputFile[] = [];
    for (const [i, index] of pages.entries()) {
      throwIfAborted(signal);
      const type = format === 'jpg' ? 'image/jpeg' : 'image/png';
      const { blob } = await renderPage(doc, index + 1, Number(options.dpi), type);
      outputs.push({ name: outputName(file!.name, format, `-page-${String(index + 1).padStart(pad, '0')}`), blob });
      onProgress((i + 1) / pages.length, `Page ${i + 1} of ${pages.length}`);
    }
    return outputs;
  } finally {
    await close();
  }
};

export const pdfToText: Converter = async ([file], { signal, onProgress }) => {
  const { doc, close } = await openPdf(file!, signal);
  try {
    const pages: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      throwIfAborted(signal);
      pages.push(await pageText(doc, n));
      onProgress(n / doc.numPages);
    }
    const text = pages.join('\n\n').trim();
    if (!text) throw new UserError('No selectable text found. This looks like a scanned PDF: use Image to Text (OCR) instead.');
    return [{ name: outputName(file!.name, 'txt'), blob: new Blob([text], { type: 'text/plain' }), text }];
  } finally {
    await close();
  }
};

export const compressPdf: Converter = async ([file], ctx) => {
  const source = file!;
  let parts: PdfPart[];
  if (ctx.options.mode === 'rasterize') {
    const { doc, close } = await openPdf(source, ctx.signal);
    const pages: Extract<PdfRequest, { op: 'jpegs' }>['pages'] = [];
    try {
      if (doc.numPages > 200) throw new UserError('Image-based compression is limited to 200 pages.');
      for (let n = 1; n <= doc.numPages; n++) {
        throwIfAborted(ctx.signal);
        const page = await renderPage(doc, n, Number(ctx.options.dpi), 'image/jpeg', Number(ctx.options.quality) / 100);
        pages.push({ data: await page.blob.arrayBuffer(), width: page.width, height: page.height });
        ctx.onProgress((n / doc.numPages) * 0.9);
      }
    } finally {
      await close();
    }
    parts = await run({ op: 'jpegs', pages }, { ...ctx, onProgress: () => {} });
  } else {
    parts = await run({ op: 'resave', file: source }, ctx);
  }
  const size = parts[0]!.bytes.byteLength;
  if (size >= source.size * 0.98) {
    throw new UserError(`No meaningful saving: the result would be ${formatBytes(size)} against ${formatBytes(source.size)}. Keep the original${ctx.options.mode === 'rasterize' ? ' or lower the quality' : ', or try the image-based mode'}.`);
  }
  return named(parts, source.name);
};
