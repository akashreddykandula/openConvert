import { UserError } from './errors';

export function parseCsv(text: string, delimiter = ','): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === delimiter) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (quoted) throw new UserError('The CSV has a quoted value that is never closed.');
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

export function detectDelimiter(text: string): string {
  const firstLine = text.replace(/"(?:[^"]|"")*"/g, '').split(/\r?\n/, 1)[0] ?? '';
  const count = (d: string) => firstLine.split(d).length - 1;
  return [',', ';', '\t', '|'].reduce((best, d) => (count(d) > count(best) ? d : best), ',');
}

/** Spreadsheet apps run cells that start like formulas, so prefix those with an apostrophe. */
const neutralize = (v: string) => (/^[=+@\t\r]/.test(v) || /^-(?![\d.])/.test(v) ? `'${v}` : v);

export function toCsv(rows: unknown[][], delimiter = ',', protect = true): string {
  return rows
    .map((row) => row.map((value) => {
      let s = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
      if (protect && typeof value === 'string') s = neutralize(s);
      return s.includes(delimiter) || /["\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(delimiter))
    .join('\r\n');
}

function flatten(value: unknown, prefix: string, out: Map<string, unknown>) {
  if (value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length) {
    for (const [k, v] of Object.entries(value)) flatten(v, prefix ? `${prefix}.${k}` : k, out);
  } else out.set(prefix || 'value', value);
}

export function jsonToRows(json: string): unknown[][] {
  let data: unknown;
  try { data = JSON.parse(json.replace(/^\uFEFF/, '')); }
  catch { throw new UserError('This is not valid JSON.'); }
  const list = Array.isArray(data) ? data : [data];
  if (!list.length) throw new UserError('The JSON array is empty.');
  if (list.every(Array.isArray)) return list as unknown[][];
  const records = list.map((item) => {
    const map = new Map<string, unknown>();
    flatten(item, '', map);
    return map;
  });
  const headers = [...new Set(records.flatMap((r) => [...r.keys()]))];
  return [headers, ...records.map((r) => headers.map((h) => r.get(h)))];
}

export function rowsToJson(rows: string[][], header: boolean): unknown[] {
  if (!rows.length) throw new UserError('The CSV file has no rows.');
  if (!header) return rows;
  const [first = [], ...rest] = rows;
  const seen = new Set<string>();
  const keys = first.map((h, i) => {
    const base = h || `column_${i + 1}`;
    let key = base;
    for (let n = 2; seen.has(key); n++) key = `${base}_${n}`;
    seen.add(key);
    return key;
  });
  return rest.map((row) => {
    if (row.length > keys.length) throw new UserError('A row has more values than there are headers.');
    return Object.fromEntries(keys.map((k, i) => [k, row[i] ?? '']));
  });
}
