import { createWorker, type Worker as Tesseract } from 'tesseract.js';
import type { Converter, OutputFile } from '../../types';
import { abortError, throwIfAborted, UserError } from '../../utils/errors';
import { getExtension, outputName } from '../../utils/files';

const vendor = () => new URL(`${import.meta.env.BASE_URL}vendor/`, location.origin).href;
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

async function toDocx(text: string): Promise<Blob> {
  const { Document, Packer, Paragraph } = await import('docx');
  // eslint-disable-next-line no-control-regex
  const lines = text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').split('\n');
  const doc = new Document({ sections: [{ children: lines.map((line) => new Paragraph(line)) }] });
  return new Blob([await Packer.toArrayBuffer(doc)], { type: DOCX });
}

export const recognizeText: Converter = async ([file], { options, signal, onProgress }) => {
  throwIfAborted(signal);
  const language = String(options.language ?? 'eng');
  let engine: Tesseract | null = null;
  let pageIndex = 0;
  let pageCount = 1;
  let rejectAbort: (e: unknown) => void = () => {};
  const aborted = new Promise<never>((_, reject) => { rejectAbort = reject; });
  aborted.catch(() => {});
  const onAbort = () => { void engine?.terminate(); rejectAbort(abortError()); };
  signal.addEventListener('abort', onAbort);
  const guard = <T,>(p: Promise<T>) => Promise.race([p, aborted]);

  try {
    onProgress(0, 'Loading OCR engine');
    const creating = createWorker(language, 1, {
      workerPath: `${vendor()}tesseract/worker.min.js`,
      corePath: `${vendor()}tesseract/core`,
      // English is bundled. Other languages use the Tesseract.js default download location.
      ...(language === 'eng' ? { langPath: `${vendor()}tessdata` } : {}),
      logger: (m) => {
        if (m.status === 'recognizing text') onProgress((pageIndex + m.progress) / pageCount, 'Reading text');
        else onProgress(0, m.status.includes('language') ? 'Loading language data' : 'Loading OCR engine');
      },
      errorHandler: () => {},
    });
    void creating.then((w) => { if (signal.aborted) void w.terminate(); }, () => {});
    engine = await guard(creating).catch((e) => {
      if (signal.aborted) throw abortError();
      console.warn('OCR engine failed to load', e);
      throw new UserError('The OCR engine or language data could not be loaded. Other languages need an internet connection the first time.');
    });

    const texts: string[] = [];
    if (getExtension(file!.name) === 'pdf') {
      const { openPdf, renderPage } = await import('../pdf/pdfjs');
      const { doc, close } = await openPdf(file!, signal);
      try {
        pageCount = doc.numPages;
        if (pageCount > 100) throw new UserError('OCR is limited to 100 pages per PDF. Split the file first.');
        for (pageIndex = 0; pageIndex < pageCount; pageIndex++) {
          throwIfAborted(signal);
          const { blob } = await renderPage(doc, pageIndex + 1, 200, 'image/png');
          texts.push((await guard(engine.recognize(blob))).data.text.trim());
        }
      } finally {
        await close();
      }
    } else {
      texts.push((await guard(engine.recognize(file!))).data.text.trim());
    }

    const text = texts.join('\n\n').trim();
    if (!text) throw new UserError('No text was recognised. Check the language setting and use a sharper image.');
    const outputs: OutputFile[] = [{ name: outputName(file!.name, 'txt'), blob: new Blob([text], { type: 'text/plain' }), text }];
    if (options.docx) outputs.push({ name: outputName(file!.name, 'docx'), blob: await toDocx(text) });
    return outputs;
  } finally {
    signal.removeEventListener('abort', onAbort);
    await engine?.terminate();
  }
};
