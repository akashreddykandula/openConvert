import JSZip from 'jszip';
import { uniqueName, sanitizeFilename } from '../utils/files';
import type { Job } from './queue';

export function buildSummary(jobs: Job[], names: Map<Job, string[]>): string {
  const lines = ['OpenConvert conversion summary', `Created: ${new Date().toISOString()}`, ''];
  for (const job of jobs) {
    const source = job.files.map((f) => f.name).join(', ');
    lines.push(`${job.status.toUpperCase()}: ${source}`);
    for (const n of names.get(job) ?? []) lines.push(`  -> ${n}`);
    if (job.error) lines.push(`  ${job.error}`);
  }
  return lines.join('\n');
}

export async function createZip(jobs: Job[], onProgress?: (fraction: number) => void): Promise<Blob> {
  const zip = new JSZip();
  const used = new Set<string>(['conversion-summary.txt']);
  const names = new Map<Job, string[]>();
  for (const job of jobs) {
    if (job.status !== 'completed') continue;
    names.set(job, job.outputs.map((output) => {
      const name = uniqueName(sanitizeFilename(output.name), used);
      // Media and image outputs are already compressed, so only deflate text-like files.
      const compress = /\.(txt|csv|json|bmp|wav|tiff)$/i.test(name);
      zip.file(name, output.blob.arrayBuffer(), { compression: compress ? 'DEFLATE' : 'STORE' });
      return name;
    }));
  }
  zip.file('conversion-summary.txt', buildSummary(jobs, names));
  return zip.generateAsync({ type: 'blob' }, (meta) => onProgress?.(meta.percent / 100));
}
