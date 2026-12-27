import { UserError } from './errors';

/** Parses "1-3, 5, 8-" into groups of zero-based page indexes, preserving the order written. */
export function parseRanges(input: string, pageCount: number): number[][] {
  const parts = input.split(',').map((p) => p.trim()).filter(Boolean);
  if (!parts.length) throw new UserError('Enter the pages you want, for example 1-3, 5.');
  return parts.map((part) => {
    const match = /^(\d+)(?:\s*(-)\s*(\d*))?$/.exec(part);
    if (!match) throw new UserError(`"${part}" is not a valid page range.`);
    const start = Number(match[1]);
    const end = match[2] ? (match[3] ? Number(match[3]) : pageCount) : start;
    if (start < 1 || end > pageCount || start > end) {
      throw new UserError(`Range "${part}" is outside this document, which has ${pageCount} page(s).`);
    }
    return Array.from({ length: end - start + 1 }, (_, i) => start - 1 + i);
  });
}
