/**
 * DOCX to PDF: the document is laid out by docx-preview in a hidden frame, captured page by page,
 * and written into a PDF with an invisible text layer so it stays searchable.
 */
import fontkit from '@pdf-lib/fontkit';
import { renderAsync } from 'docx-preview';
import html2canvas from 'html2canvas-pro';
import JSZip from 'jszip';
import { PDFDocument, type PDFFont } from 'pdf-lib';
import type { Converter } from '../../types';
import { throwIfAborted, UserError } from '../../utils/errors';
import { outputName } from '../../utils/files';

const PT = 72 / 96; // CSS px to PDF points
const MAX_PAGES = 150;

interface Word { text: string; x: number; y: number; w: number; h: number }

function findWords(section: HTMLElement): Word[] {
  const doc = section.ownerDocument;
  const origin = section.getBoundingClientRect();
  const walker = doc.createTreeWalker(section, NodeFilter.SHOW_TEXT);
  const range = doc.createRange();
  const words: Word[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    for (const match of (node.textContent ?? '').matchAll(/\S+/g)) {
      range.setStart(node, match.index);
      range.setEnd(node, match.index + match[0].length);
      const rect = range.getClientRects()[0];
      if (rect) words.push({ text: match[0], x: rect.left - origin.left, y: rect.top - origin.top, w: rect.width, h: rect.height });
    }
  }
  return words;
}

/** Moves a page break upwards to the nearest blank pixel row, so lines of text are not cut in half. */
function findBreak(ctx: CanvasRenderingContext2D, width: number, from: number, limit: number): number {
  const floor = Math.max(from + 1, limit - Math.floor((limit - from) * 0.25));
  const inset = Math.floor(width * 0.08);
  for (let y = limit; y > floor; y--) {
    const row = ctx.getImageData(inset, y, width - inset * 2, 1).data;
    let blank = true;
    for (let i = 4; i < row.length && blank; i += 4) blank = Math.abs(row[i]! - row[0]!) + Math.abs(row[i + 1]! - row[1]!) + Math.abs(row[i + 2]! - row[2]!) < 12;
    if (blank) return y;
  }
  return limit;
}

async function toJpeg(canvas: HTMLCanvasElement) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  if (!blob) throw new UserError('A page was too large for the browser to render.');
  return blob.arrayBuffer();
}

export const docxToPdf: Converter = async ([file], { options, signal, onProgress }) => {
  throwIfAborted(signal);
  const data = await file!.arrayBuffer();
  const zip = await JSZip.loadAsync(data).catch(() => null);
  if (!zip?.file('word/document.xml')) throw new UserError('This is not a valid Word .docx file.');

  const frame = document.createElement('iframe');
  // No scripts may run inside the frame that renders the document.
  frame.setAttribute('sandbox', 'allow-same-origin');
  frame.setAttribute('aria-hidden', 'true');
  frame.tabIndex = -1;
  frame.style.cssText = 'position:fixed;left:-20000px;top:0;width:1600px;height:1200px;border:0;visibility:hidden';
  document.body.append(frame);
  try {
    const inner = frame.contentDocument!;
    const styles = inner.createElement('div');
    const body = inner.createElement('div');
    inner.body.style.cssText = 'margin:0;background:#fff';
    inner.body.append(styles, body);
    onProgress(0.05, 'Laying out document');
    await renderAsync(data, body, styles, { inWrapper: false, useBase64URL: true, renderAltChunks: false, ignoreLastRenderedPageBreak: false });
    await inner.fonts.ready;
    await Promise.all([...inner.images].map((img) => img.decode().catch(() => {})));

    const sections = [...body.querySelectorAll<HTMLElement>('section.docx')];
    if (!sections.length) throw new UserError('The document has no content to convert.');

    const pdf = await PDFDocument.create();
    pdf.registerFontkit(fontkit);
    const fontResponse = await fetch(`${import.meta.env.BASE_URL}vendor/fonts/DejaVuSans.ttf`);
    if (!fontResponse.ok) throw new UserError('The PDF font could not be loaded. Check your connection and retry.');
    const font: PDFFont = await pdf.embedFont(await fontResponse.arrayBuffer(), { subset: true });
    const known = new Set(font.getCharacterSet());
    const scale = options.quality === 'high' ? 2.5 : 1.8;

    for (const [index, section] of sections.entries()) {
      throwIfAborted(signal);
      const style = frame.contentWindow!.getComputedStyle(section);
      const width = section.offsetWidth;
      const pageHeight = parseFloat(style.minHeight) || width * 1.414;
      const padTop = parseFloat(style.paddingTop) || 0;
      const padBottom = parseFloat(style.paddingBottom) || 0;
      if (section.scrollHeight / pageHeight > MAX_PAGES) throw new UserError(`Documents are limited to ${MAX_PAGES} pages.`);
      section.style.boxShadow = 'none';
      section.style.margin = '0';
      const words = findWords(section);
      const full = await html2canvas(section, { scale, backgroundColor: '#ffffff', logging: false, useCORS: false });
      const ctx = full.getContext('2d', { willReadFrequently: true })!;

      const single = full.height <= Math.ceil(pageHeight * scale) + 2;
      const content = Math.floor((pageHeight - padTop - padBottom) * scale);
      const start = single ? 0 : Math.round(padTop * scale);
      const end = single ? full.height : full.height - Math.round(padBottom * scale);
      for (let from = start; from < end;) {
        const to = single || from + content >= end ? end : findBreak(ctx, full.width, from, from + content);
        const page = document.createElement('canvas');
        page.width = full.width;
        page.height = Math.round(pageHeight * scale);
        const pageCtx = page.getContext('2d')!;
        pageCtx.fillStyle = '#ffffff';
        pageCtx.fillRect(0, 0, page.width, page.height);
        const offset = start;
        const footerTop = page.height - (full.height - end);
        // Header and footer bands repeat on every page of a section.
        if (start) pageCtx.drawImage(full, 0, 0, full.width, start, 0, 0, full.width, start);
        if (full.height > end) pageCtx.drawImage(full, 0, end, full.width, full.height - end, 0, footerTop, full.width, full.height - end);
        pageCtx.drawImage(full, 0, from, full.width, to - from, 0, offset, full.width, to - from);
        const image = await pdf.embedJpg(await toJpeg(page));
        const out = pdf.addPage([width * PT, pageHeight * PT]);
        out.drawImage(image, { x: 0, y: 0, width: width * PT, height: pageHeight * PT });
        for (const word of words) {
          const middle = (word.y + word.h / 2) * scale;
          let placed: number;
          if (middle < start) placed = middle;
          else if (middle >= end) placed = footerTop + middle - end;
          else if (middle >= from && middle < to) placed = middle - from + offset;
          else continue;
          const text = [...word.text].filter((c) => known.has(c.codePointAt(0)!)).join('');
          if (!text) continue;
          const y = placed / scale - word.h / 2;
          // Fit the hidden word to the visible one so neighbouring words do not run together.
          const size = Math.min(word.h * PT * 0.82, (word.w * PT) / font.widthOfTextAtSize(text, 1));
          out.drawText(text, { x: word.x * PT, y: (pageHeight - y - word.h * 0.8) * PT, size, font, opacity: 0 });
        }
        page.width = page.height = 0;
        from = to;
        if (pdf.getPageCount() > MAX_PAGES) throw new UserError(`Documents are limited to ${MAX_PAGES} pages.`);
      }
      full.width = full.height = 0;
      onProgress(0.1 + (0.85 * (index + 1)) / sections.length, 'Creating pages');
    }
    const bytes = await pdf.save();
    return [{ name: outputName(file!.name, 'pdf'), blob: new Blob([bytes as BlobPart], { type: 'application/pdf' }) }];
  } finally {
    frame.remove();
  }
};
