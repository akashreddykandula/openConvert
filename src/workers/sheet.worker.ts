// Spreadsheet parsing is isolated here: the worker is discarded after every file,
// which contains any side effects of a malformed or hostile workbook.
import * as XLSX from 'xlsx';
import { UserError } from '../utils/errors';
import { detectDelimiter, parseCsv, toCsv } from '../utils/tabular';
import { serve } from './reply';

export type SheetRequest =
  | { op: 'toCsv'; file: File; delimiter: string; bom: boolean; protect: boolean }
  | { op: 'csvToXlsx'; file: File; numbers: boolean }
  | { op: 'xlsToXlsx'; file: File };

export interface SheetPart { data: ArrayBuffer | string; label: string }

const write = (book: XLSX.WorkBook) => XLSX.write(book, { type: 'array', bookType: 'xlsx', compression: true }) as ArrayBuffer;

async function read(file: File) {
  try {
    return XLSX.read(await file.arrayBuffer(), { type: 'array', cellNF: true });
  } catch (e) {
    if (e instanceof Error && /password|encrypt/i.test(e.message)) throw new UserError('This workbook is password-protected.');
    throw new UserError('This spreadsheet is damaged or not supported.');
  }
}

serve<SheetRequest, SheetPart[]>(async (req) => {
  if (req.op === 'csvToXlsx') {
    const text = await req.file.text();
    const rows: (string | number)[][] = parseCsv(text, detectDelimiter(text));
    if (!rows.length) throw new UserError('The CSV file has no rows.');
    if (rows.length > 1_048_576 || rows.some((r) => r.length > 16_384)) throw new UserError('The CSV exceeds Excel size limits.');
    // Leading zeros and long IDs stay as text so nothing is silently altered.
    const typed = req.numbers
      ? rows.map((r) => r.map((v) => (/^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(String(v)) && String(v).length <= 15 ? Number(v) : v)))
      : rows;
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(typed), 'Sheet1');
    return [{ data: write(book), label: '' }];
  }
  const book = await read(req.file);
  if (req.op === 'xlsToXlsx') return [{ data: write(book), label: '' }];
  const parts: SheetPart[] = [];
  for (const name of book.SheetNames) {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[name]!, { header: 1, raw: false, defval: '', blankrows: true });
    if (!rows.length) continue;
    const csv = (req.bom ? '\uFEFF' : '') + toCsv(rows, req.delimiter, req.protect);
    parts.push({ data: csv, label: book.SheetNames.length > 1 ? `-${name}` : '' });
  }
  if (!parts.length) throw new UserError('The workbook has no data.');
  return parts;
});
