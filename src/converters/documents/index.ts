import { runWorker } from '../../services/runWorker';
import type { Converter } from '../../types';
import { outputName } from '../../utils/files';
import { detectDelimiter, jsonToRows, parseCsv, rowsToJson, toCsv } from '../../utils/tabular';
import type { SheetPart, SheetRequest } from '../../workers/sheet.worker';

const worker = () => new Worker(new URL('../../workers/sheet.worker.ts', import.meta.url), { type: 'module' });
const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const sheet = (build: (file: File, options: Record<string, unknown>) => SheetRequest, ext: 'csv' | 'xlsx'): Converter =>
  async ([file], { options, signal }) => {
    const parts = await runWorker<SheetPart[]>(worker, build(file!, options), signal);
    return parts.map((p) => ({
      name: outputName(file!.name, ext, p.label),
      blob: new Blob([p.data], { type: ext === 'csv' ? 'text/csv;charset=utf-8' : XLSX_TYPE }),
    }));
  };

export const excelToCsv = sheet((file, o) => ({
  op: 'toCsv', file, delimiter: o.delimiter === 'tab' ? '\t' : String(o.delimiter), bom: Boolean(o.bom), protect: Boolean(o.protect),
}), 'csv');
export const csvToExcel = sheet((file, o) => ({ op: 'csvToXlsx', file, numbers: Boolean(o.numbers) }), 'xlsx');
export const xlsToXlsx = sheet((file) => ({ op: 'xlsToXlsx', file }), 'xlsx');

export const jsonToCsv: Converter = async ([file], { options }) => {
  const csv = toCsv(jsonToRows(await file!.text()), ',', Boolean(options.protect));
  return [{ name: outputName(file!.name, 'csv'), blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }) }];
};

export const csvToJson: Converter = async ([file], { options }) => {
  const text = await file!.text();
  const data = rowsToJson(parseCsv(text, detectDelimiter(text)), Boolean(options.header));
  const json = JSON.stringify(data, null, 2);
  return [{ name: outputName(file!.name, 'json'), blob: new Blob([json], { type: 'application/json' }) }];
};
