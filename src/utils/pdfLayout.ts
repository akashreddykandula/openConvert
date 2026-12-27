/** Rebuilds lines and paragraphs from positioned PDF text. Coordinates are PDF points, origin bottom-left. */
export interface TextItem { str: string; x: number; y: number; width: number; size: number; bold: boolean; italic: boolean }
export interface Run { text: string; size: number; bold: boolean; italic: boolean }
export interface Line { runs: Run[]; x: number; right: number; y: number; size: number }
export interface Paragraph { runs: Run[]; align: 'left' | 'center' | 'right'; indent: number; gap: number; size: number }

export function toLines(items: TextItem[]): Line[] {
  const rows: TextItem[][] = [];
  for (const item of [...items].filter((i) => i.str).sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.at(-1);
    if (row && Math.abs(row[0]!.y - item.y) <= Math.max(2, item.size * 0.4)) row.push(item);
    else rows.push([item]);
  }
  const lines: Line[] = [];
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    const runs: Run[] = [];
    let end: number | null = null;
    for (const item of row) {
      let text = item.str;
      if (end !== null) {
        const gap = item.x - end;
        const prev = runs.at(-1)!.text;
        if (gap > item.size * 1.8) text = `\t${text.trimStart()}`;
        else if (gap > item.size * 0.18 && !/\s$/.test(prev) && !/^\s/.test(text)) text = ` ${text}`;
      }
      const last = runs.at(-1);
      if (last && last.bold === item.bold && last.italic === item.italic && Math.abs(last.size - item.size) < 0.5) last.text += text;
      else runs.push({ text, size: item.size, bold: item.bold, italic: item.italic });
      end = item.x + item.width;
    }
    if (!runs.some((r) => r.text.trim())) continue;
    const solid = row.filter((i) => i.str.trim());
    lines.push({
      runs, x: solid[0]!.x, right: Math.max(...solid.map((i) => i.x + i.width)),
      y: row[0]!.y, size: Math.max(...solid.map((i) => i.size)),
    });
  }
  return lines;
}

export function toParagraphs(lines: Line[], pageWidth: number): Paragraph[] {
  if (!lines.length) return [];
  const left = Math.min(...lines.map((l) => l.x));
  const right = Math.max(...lines.map((l) => l.right));
  const alignOf = (l: Line): Paragraph['align'] => {
    const before = l.x - left;
    const after = right - l.right;
    if (before > 20 && Math.abs(l.x - (pageWidth - l.right)) < 12) return 'center';
    if (before > 40 && after < 4) return 'right';
    return 'left';
  };
  const out: Paragraph[] = [];
  let previous: Line | undefined;
  for (const line of lines) {
    const align = alignOf(line);
    const current = out.at(-1);
    const distance = previous ? previous.y - line.y : 0;
    // A line continues a paragraph only if the one above it was full width and closely spaced.
    const continues = current && previous && current.align === align && align === 'left' &&
      Math.abs(previous.size - line.size) < 0.6 && distance < line.size * 1.7 &&
      previous.right > right - (right - left) * 0.15 && Math.abs(line.x - left - current.indent) < 3 &&
      !previous.runs.some((r) => r.text.includes('\t')) && !/^\s*([•▪‣*-]|\d+[.)])\s/.test(line.runs[0]!.text);
    if (continues) {
      const tail = current.runs.at(-1)!;
      if (!/[\s-]$/.test(tail.text)) tail.text += ' ';
      current.runs.push(...line.runs.map((r) => ({ ...r })));
    } else {
      out.push({
        runs: line.runs.map((r) => ({ ...r })), align, size: line.size,
        indent: align === 'left' ? line.x - left : 0,
        gap: previous ? Math.max(0, distance - line.size * 1.2) : 0,
      });
    }
    previous = line;
  }
  return out;
}
