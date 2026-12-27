import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildArgs } from '../../src/converters/media/args';
import { TOOLS } from '../../src/config/tools';
import { encodeBmp, targetSize } from '../../src/utils/bmp';
import { sanitizeFilename, uniqueName } from '../../src/utils/files';
import { toLines, toParagraphs } from '../../src/utils/pdfLayout';
import { parseRanges } from '../../src/utils/ranges';
import { matchesSignature, validateFile } from '../../src/utils/signature';
import { jsonToRows, parseCsv, rowsToJson, toCsv } from '../../src/utils/tabular';

describe('file names', () => {
  it('removes path and control characters', () => {
    // eslint-disable-next-line no-control-regex
    expect(sanitizeFilename('../../etc/pass?wd\u0000.txt')).not.toMatch(/[/\\?\u0000]/);
    expect(sanitizeFilename('...')).toBe('file');
  });
  it('avoids collisions, ignoring case', () => {
    const used = new Set<string>();
    expect([uniqueName('a.png', used), uniqueName('A.png', used), uniqueName('a.png', used)]).toEqual(['a.png', 'A (2).png', 'a (3).png']);
  });
});

describe('validation', () => {
  it('checks content, not only the extension', async () => {
    expect(matchesSignature('png', new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(true);
    expect(await validateFile(new File(['nope'], 'a.png'), ['png'], 1)).toMatch(/do not match/);
    expect(await validateFile(new File(['x'], 'a.exe'), ['png'], 1)).toMatch(/Unsupported/);
    expect(await validateFile(new File([], 'a.txt'), ['txt'], 1)).toMatch(/empty/);
    expect(await validateFile(new File([new Uint8Array(2 * 1024 * 1024).fill(65)], 'a.txt'), ['txt'], 1)).toMatch(/limit/);
  });
});

describe('page ranges', () => {
  it('parses lists and open ranges in order', () => expect(parseRanges('3, 1-2, 4-', 5)).toEqual([[2], [0, 1], [3, 4]]));
  it.each(['', '0', '6', '3-1', 'a'])('rejects %j', (v) => expect(() => parseRanges(v, 5)).toThrow());
});

describe('tabular data', () => {
  it('round-trips quoted CSV', () => {
    const rows = [['a', 'b'], ['x,y', 'line\n"q"']];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
  it('neutralises formulas but keeps negative numbers', () => {
    expect(toCsv([['=1+1', '-5', '-cmd']])).toBe("'=1+1,-5,'-cmd");
  });
  it('flattens JSON', () => expect(jsonToRows('[{"a":{"b":1}},{"c":2}]')[0]).toEqual(['a.b', 'c']));
  it('keeps duplicate headers apart', () => expect(rowsToJson([['a', 'a'], ['1', '2']], true)).toEqual([{ a: '1', a_2: '2' }]));
  it('rejects bad input', () => {
    expect(() => jsonToRows('{')).toThrow(/valid JSON/);
    expect(() => parseCsv('"open')).toThrow();
  });
});

describe('images and media', () => {
  it('fits inside bounds', () => {
    expect(targetSize(400, 200, 100, 100, true)).toEqual({ width: 100, height: 50 });
    expect(targetSize(400, 200, 100, 0, false)).toEqual({ width: 100, height: 200 });
  });
  it('writes a BMP header', () => {
    const b = new Uint8Array(encodeBmp(new Uint8ClampedArray(2 * 2 * 4), 2, 2));
    expect([b[0], b[1], b.length]).toEqual([0x42, 0x4d, 70]);
  });
  it('builds ffmpeg arguments', () => expect(buildArgs('audio', 'i.wav', { format: 'mp3', bitrate: '128' }).args).toContain('128k'));
});

describe('tool registry', () => {
  it('has unique ids and accepted types', () => {
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(TOOLS.length);
    expect(TOOLS.every((t) => t.accept.length > 0)).toBe(true);
  });
});

describe('PDF layout rebuilding', () => {
  const item = (str: string, x: number, y: number, width: number, extra = {}) => ({ str, x, y, width, size: 10, bold: false, italic: false, ...extra });
  it('joins wrapped lines and separates paragraphs', () => {
    const lines = toLines([item('This line is full', 50, 700, 400), item('and continues.', 50, 688, 90), item('New paragraph', 50, 650, 90, { bold: true })]);
    const out = toParagraphs(lines, 600);
    expect(out.map((p) => p.runs.map((r) => r.text).join(''))).toEqual(['This line is full and continues.', 'New paragraph']);
    expect(out[1]!.runs[0]!.bold).toBe(true);
  });
  it('detects centred lines and column gaps', () => {
    const lines = toLines([item('Title', 275, 700, 50), item('Name', 50, 660, 40), item('Price', 300, 660, 40)]);
    expect(toParagraphs(lines, 600)[0]!.align).toBe('center');
    expect(lines[1]!.runs[0]!.text).toBe('Name\tPrice');
  });
});

describe('artwork', () => {
  it('exists for every tool', () => expect(TOOLS.filter((t) => !existsSync(`public/art/${t.id}.svg`)).map((t) => t.id)).toEqual([]));
});
