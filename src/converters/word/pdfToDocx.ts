import { AlignmentType, Document, HeadingLevel, ImageRun, Packer, Paragraph, TextRun, type ISectionOptions } from 'docx';
import type { Converter } from '../../types';
import { throwIfAborted, UserError } from '../../utils/errors';
import { outputName } from '../../utils/files';
import { toLines, toParagraphs, type TextItem } from '../../utils/pdfLayout';
import { openPdf, renderPage, type PdfDoc } from '../pdf/pdfjs';

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const twips = (pt: number) => Math.round(pt * 20);
// eslint-disable-next-line no-control-regex
const clean = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

async function readPage(doc: PdfDoc, n: number) {
  const page = await doc.getPage(n);
  await page.getOperatorList(); // loads fonts so their real names are available
  const content = await page.getTextContent();
  const [x0, y0, x1, y1] = page.view as [number, number, number, number];
  const fonts = new Map<string, string>();
  const items: TextItem[] = [];
  for (const item of content.items) {
    if (!('str' in item)) continue;
    let name = fonts.get(item.fontName);
    if (name === undefined) {
      name = page.commonObjs.has(item.fontName) ? String((page.commonObjs.get(item.fontName) as { name?: string }).name ?? '') : '';
      fonts.set(item.fontName, name);
    }
    const size = Math.hypot(item.transform[2], item.transform[3]) || item.height || 11;
    items.push({
      str: item.str, x: item.transform[4] - x0, y: item.transform[5] - y0, width: item.width, size,
      bold: /bold|black|heavy/i.test(name), italic: /italic|oblique/i.test(name),
    });
  }
  return { items, width: x1 - x0, height: y1 - y0 };
}

const ALIGN = { left: AlignmentType.LEFT, center: AlignmentType.CENTER, right: AlignmentType.RIGHT };

export const pdfToDocx: Converter = async ([file], { options, signal, onProgress }) => {
  const asImages = options.mode === 'images';
  const { doc, close } = await openPdf(file!, signal);
  try {
    if (doc.numPages > (asImages ? 100 : 300)) throw new UserError(`This mode is limited to ${asImages ? 100 : 300} pages. Split the PDF first.`);
    const sections: ISectionOptions[] = [];
    let characters = 0;
    for (let n = 1; n <= doc.numPages; n++) {
      throwIfAborted(signal);
      if (asImages) {
        const { blob, width, height } = await renderPage(doc, n, 150, 'image/jpeg', 0.9);
        const margin = 1;
        // The picture is a fraction smaller than the page so Word never spills onto a blank page.
        const scale = ((height - 14) / height) * (96 / 72);
        sections.push({
          properties: { page: { size: { width: twips(width), height: twips(height) }, margin: { top: margin, bottom: margin, left: margin, right: margin } } },
          children: [new Paragraph({ children: [new ImageRun({ type: 'jpg', data: await blob.arrayBuffer(), transformation: { width: width * scale, height: height * scale } })] })],
        });
      } else {
        const { items, width, height } = await readPage(doc, n);
        const lines = toLines(items);
        const paragraphs = toParagraphs(lines, width);
        characters += items.reduce((s, i) => s + i.str.trim().length, 0);
        const sizes = paragraphs.flatMap((p) => p.runs.flatMap((r) => Array<number>(Math.ceil(r.text.length / 10)).fill(r.size))).sort((a, b) => a - b);
        const body = sizes[Math.floor(sizes.length / 2)] ?? 11;
        const left = lines.length ? Math.max(18, Math.min(...lines.map((l) => l.x))) : 72;
        const right = lines.length ? Math.max(18, width - Math.max(...lines.map((l) => l.right)) - 6) : 72;
        const top = lines.length ? Math.max(18, height - lines[0]!.y - lines[0]!.size) : 72;
        sections.push({
          properties: { page: { size: { width: twips(width), height: twips(height) }, margin: { top: twips(top), bottom: twips(24), left: twips(left), right: twips(Math.min(right, left)) } } },
          children: paragraphs.map((p) => new Paragraph({
            alignment: ALIGN[p.align],
            heading: p.size >= body * 1.6 ? HeadingLevel.HEADING_1 : p.size >= body * 1.25 ? HeadingLevel.HEADING_2 : undefined,
            indent: p.indent > 3 ? { left: twips(p.indent) } : undefined,
            spacing: { before: twips(Math.min(p.gap, 48)), after: 0 },
            children: p.runs.map((r) => new TextRun({ text: clean(r.text), size: Math.round(r.size * 2), bold: r.bold, italics: r.italic, color: '000000' })),
          })),
        });
      }
      onProgress((n / doc.numPages) * 0.9, `Page ${n} of ${doc.numPages}`);
    }
    if (!asImages && !characters) {
      throw new UserError('No selectable text found. This looks like a scan: choose "Exact look" here, or use Image to Text (OCR).');
    }
    const buffer = await Packer.toArrayBuffer(new Document({ sections }));
    return [{ name: outputName(file!.name, 'docx'), blob: new Blob([buffer], { type: DOCX }) }];
  } finally {
    await close();
  }
};
