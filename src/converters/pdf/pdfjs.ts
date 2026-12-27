import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { throwIfAborted, UserError } from '../../utils/errors';

GlobalWorkerOptions.workerSrc = workerUrl;

const assets = `${import.meta.env.BASE_URL}vendor/pdfjs/`;

export async function openPdf(file: File, signal: AbortSignal) {
  throwIfAborted(signal);
  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    cMapUrl: `${assets}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${assets}standard_fonts/`,
    wasmUrl: `${assets}wasm/`,
    iccUrl: `${assets}iccs/`,
  });
  const onAbort = () => void task.destroy();
  signal.addEventListener('abort', onAbort);
  const close = async () => {
    signal.removeEventListener('abort', onAbort);
    await task.destroy();
  };
  try {
    return { doc: await task.promise, close };
  } catch (error) {
    await close();
    throwIfAborted(signal);
    const name = error instanceof Error ? error.name : '';
    if (name === 'PasswordException') throw new UserError('This PDF is password-protected. Remove the password and try again.');
    throw new UserError('This PDF is damaged or not a valid PDF.');
  }
}

export type PdfDoc = Awaited<ReturnType<typeof openPdf>>['doc'];

export async function renderPage(doc: PdfDoc, number: number, dpi: number, type: 'image/png' | 'image/jpeg', quality = 0.92) {
  const page = await doc.getPage(number);
  const base = page.getViewport({ scale: 1 });
  let scale = dpi / 72;
  // Keep very large pages within canvas limits.
  scale = Math.min(scale, Math.sqrt(30_000_000 / (base.width * base.height)));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvas, viewport, background: '#ffffff' }).promise;
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  canvas.width = canvas.height = 0;
  page.cleanup();
  if (!blob) throw new UserError('A page was too large for the browser to render.');
  return { blob, width: base.width, height: base.height };
}

export async function pageText(doc: PdfDoc, number: number) {
  const page = await doc.getPage(number);
  const content = await page.getTextContent();
  return content.items.map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : '') : '')).join('');
}
