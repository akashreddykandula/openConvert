import type { OutputFile, Status } from '../types';
import { friendlyMessage } from '../utils/errors';

export interface Job {
  id: string;
  files: File[];
  status: Status;
  progress: number;
  note?: string;
  error?: string;
  outputs: OutputFile[];
}

export type Runner = (files: File[], signal: AbortSignal, onProgress: (p: number, note?: string) => void) => Promise<OutputFile[]>;

/** Framework-free bulk queue with bounded concurrency, cancel and retry. */
export class ConversionQueue {
  private jobs: Job[] = [];
  private controllers = new Map<string, AbortController>();
  private listeners = new Set<() => void>();
  private runner: Runner | null = null;
  private concurrency = 1;
  private pending = new Set<string>();
  private nextId = 0;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  getSnapshot = () => this.jobs;

  add(files: File[]) {
    this.set([...this.jobs, ...files.map((file) => this.create([file]))]);
  }

  private create(files: File[]): Job {
    return { id: `job-${++this.nextId}`, files, status: 'waiting', progress: 0, outputs: [] };
  }

  /** Sets how later runs and retries behave, without starting anything. */
  configure(runner: Runner, concurrency: number) {
    this.runner = runner;
    this.concurrency = Math.max(1, concurrency);
  }

  /** Starts every waiting job. */
  start(runner: Runner, concurrency: number) {
    this.configure(runner, concurrency);
    for (const job of this.jobs) if (job.status === 'waiting') this.pending.add(job.id);
    this.pump();
  }

  retry(id: string) {
    const job = this.jobs.find((j) => j.id === id);
    if (!job || (job.status !== 'failed' && job.status !== 'cancelled')) return;
    this.update(id, { status: 'waiting', progress: 0, error: undefined, note: undefined, outputs: [] });
    if (this.runner) { this.pending.add(id); this.pump(); }
  }

  retryFailed() {
    for (const job of this.jobs) if (job.status === 'failed') this.retry(job.id);
  }

  cancel(id: string) {
    const job = this.jobs.find((j) => j.id === id);
    if (!job || (job.status !== 'waiting' && job.status !== 'processing')) return;
    this.pending.delete(id);
    this.update(id, { status: 'cancelled', progress: 0, note: undefined });
    this.controllers.get(id)?.abort();
    this.controllers.delete(id);
    this.pump();
  }

  cancelAll() {
    this.pending.clear();
    for (const job of this.jobs) this.cancel(job.id);
  }

  remove(id: string) {
    this.cancel(id);
    this.set(this.jobs.filter((j) => j.id !== id));
  }

  clear() {
    this.cancelAll();
    this.set([]);
  }

  /** Puts finished jobs back to waiting, for example after settings change. */
  reset() {
    this.cancelAll();
    this.set(this.jobs.map((j) => ({ ...j, status: 'waiting', progress: 0, error: undefined, note: undefined, outputs: [] })));
  }

  /** Runs all files as one job (merge-style tools). */
  replaceWithCombined(files: File[]) {
    this.cancelAll();
    this.set(files.length ? [this.create(files)] : []);
  }

  private pump() {
    for (const job of this.jobs) {
      if (this.controllers.size >= this.concurrency) return;
      if (job.status === 'waiting' && this.pending.has(job.id)) void this.run(job.id);
    }
  }

  private async run(id: string) {
    const job = this.jobs.find((j) => j.id === id);
    const runner = this.runner;
    if (!job || !runner) return;
    const controller = new AbortController();
    this.controllers.set(id, controller);
    this.pending.delete(id);
    this.update(id, { status: 'processing', progress: 0 });
    // A cancelled run must never write over a newer state of the same job.
    const current = () => this.controllers.get(id) === controller;
    try {
      const outputs = await runner(job.files, controller.signal, (progress, note) => {
        if (current()) this.update(id, { progress: Math.min(1, Math.max(0, progress)), note });
      });
      if (current()) this.update(id, { status: 'completed', progress: 1, note: undefined, outputs });
    } catch (error) {
      if (current()) this.update(id, { status: 'failed', progress: 0, note: undefined, error: friendlyMessage(error) });
    } finally {
      if (current()) {
        this.controllers.delete(id);
        this.pump();
      }
    }
  }

  private update(id: string, patch: Partial<Job>) {
    this.set(this.jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)));
  }

  private set(jobs: Job[]) {
    this.jobs = jobs;
    for (const listener of this.listeners) listener();
  }
}

export function summarize(jobs: Job[]) {
  const count = (s: Status) => jobs.filter((j) => j.status === s).length;
  const completed = count('completed');
  const failed = count('failed');
  const cancelled = count('cancelled');
  const processing = count('processing');
  const total = jobs.length;
  const settled = completed + failed + cancelled;
  const overall = total ? (settled + jobs.reduce((s, j) => s + (j.status === 'processing' ? j.progress : 0), 0)) / total : 0;
  return { total, completed, failed, cancelled, processing, remaining: total - settled, overall };
}
