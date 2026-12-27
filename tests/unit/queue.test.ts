import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { ConversionQueue, summarize, type Runner } from '../../src/services/queue';
import { createZip } from '../../src/services/zip';

const files = (...names: string[]) => names.map((n) => new File([n], n));
const tick = () => new Promise((r) => setTimeout(r, 5));
const ok: Runner = async ([f]) => { await tick(); return [{ name: 'out.txt', blob: new Blob([f!.name]) }]; };
const idle = async (q: ConversionQueue) => {
  while (q.getSnapshot().some((j) => j.status === 'processing' || j.status === 'waiting')) await tick();
};

describe('ConversionQueue', () => {
  it('limits concurrency', async () => {
    const q = new ConversionQueue();
    let active = 0;
    let peak = 0;
    q.add(files('a', 'b', 'c', 'd', 'e'));
    q.start(async (f, s, p) => { peak = Math.max(peak, ++active); const r = await ok(f, s, p); active--; return r; }, 2);
    await idle(q);
    expect(peak).toBe(2);
    expect(summarize(q.getSnapshot())).toMatchObject({ completed: 5, remaining: 0, overall: 1 });
  });

  it('keeps successes when one fails, then retries only the failure', async () => {
    const q = new ConversionQueue();
    let fail = true;
    q.add(files('a', 'b'));
    q.start(async (f, s, p) => { if (f[0]!.name === 'b' && fail) throw new Error('boom'); return ok(f, s, p); }, 1);
    await idle(q);
    expect(q.getSnapshot().map((j) => j.status)).toEqual(['completed', 'failed']);
    expect(q.getSnapshot()[1]!.error).not.toContain('boom');
    fail = false;
    q.retryFailed();
    await idle(q);
    expect(summarize(q.getSnapshot()).completed).toBe(2);
  });

  it('cancels one job and then the batch, ignoring late results', async () => {
    const q = new ConversionQueue();
    q.add(files('a', 'b', 'c'));
    q.start(ok, 1);
    q.cancel(q.getSnapshot()[0]!.id);
    expect(q.getSnapshot().map((j) => j.status)).toEqual(['cancelled', 'processing', 'waiting']);
    q.cancelAll();
    await tick();
    await tick();
    expect(q.getSnapshot().every((j) => j.status === 'cancelled' && !j.outputs.length)).toBe(true);
  });

  it('retrying one job does not start other waiting jobs', async () => {
    const q = new ConversionQueue();
    q.add(files('a'));
    q.start(async () => { throw new Error('x'); }, 1);
    await idle(q);
    q.add(files('b'));
    q.configure(ok, 1);
    q.retry(q.getSnapshot()[0]!.id);
    await tick();
    await tick();
    expect(q.getSnapshot().map((j) => j.status)).toEqual(['completed', 'waiting']);
  });

  it('zips successful results with unique names and a summary', async () => {
    const q = new ConversionQueue();
    q.add(files('a', 'b', 'bad'));
    q.start(async (f, s, p) => { if (f[0]!.name === 'bad') throw new Error('x'); return ok(f, s, p); }, 3);
    await idle(q);
    const zip = await JSZip.loadAsync(await (await createZip(q.getSnapshot())).arrayBuffer());
    expect(Object.keys(zip.files).sort()).toEqual(['conversion-summary.txt', 'out (2).txt', 'out.txt']);
    expect(await zip.file('conversion-summary.txt')!.async('string')).toContain('FAILED: bad');
  });
});
