import { Archive, Ban, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { defaultOptions } from '../../config/tools';
import { useQueue } from '../../hooks/useQueue';
import { downloadBlob } from '../../services/download';
import { clearHandoff, peekHandoff } from '../../services/handoff';
import { summarize, type Runner } from '../../services/queue';
import type { OutputFile, Tool } from '../../types';
import { uniqueName, fileKey, formatBytes } from '../../utils/files';
import { validateFile } from '../../utils/signature';
import { ProgressBar } from '../common/ui';
import { Dropzone } from '../upload/Dropzone';
import { FileCard, MoveButtons } from './FileCard';
import { Settings } from './Settings';
import { TextModal } from './TextModal';

const MAX_FILES = 200;
const MAX_TOTAL = 1024 * 1024 * 1024;

export function Converter({ tool }: { tool: Tool }) {
  const { queue, jobs } = useQueue();
  const [options, setOptions] = useState(() => defaultOptions(tool));
  const [concurrency, setConcurrency] = useState(() => Math.min(2, tool.maxConcurrency));
  const [messages, setMessages] = useState<string[]>([]);
  const [preview, setPreview] = useState<OutputFile | null>(null);
  const [zipping, setZipping] = useState<number | null>(null);
  // Combine tools keep an ordered file list and create a single job from it.
  const [staged, setStaged] = useState<File[]>([]);
  const stagedRef = useRef<File[]>([]);
  const known = useRef(new Set<string>());

  const stats = summarize(jobs);
  const running = stats.processing > 0;

  const stage = useCallback((next: File[]) => {
    stagedRef.current = next;
    setStaged(next);
    queue.replaceWithCombined([]);
  }, [queue]);

  const addFiles = useCallback(async (files: File[]) => {
    const notes: string[] = [];
    const current = tool.combine ? stagedRef.current : queue.getSnapshot().flatMap((j) => j.files);
    known.current = new Set(current.map(fileKey));
    let total = current.reduce((s, f) => s + f.size, 0);
    const accepted: File[] = [];
    for (const file of files) {
      const reason = await validateFile(file, tool.accept, tool.maxSizeMB).catch(() => 'The file could not be read.');
      const key = fileKey(file);
      if (reason) notes.push(`${file.name}: ${reason}`);
      else if (known.current.has(key)) notes.push(`${file.name}: already in the list, skipped.`);
      else if (current.length + accepted.length >= MAX_FILES) { notes.push(`Only ${MAX_FILES} files can be queued at once.`); break; }
      else if (total + file.size > MAX_TOTAL) notes.push(`${file.name}: the queue is limited to 1 GB in total.`);
      else { known.current.add(key); accepted.push(file); total += file.size; }
    }
    setMessages(notes);
    if (!accepted.length) return;
    if (tool.combine) stage([...stagedRef.current, ...accepted]);
    else queue.add(accepted);
  }, [queue, stage, tool]);

  useEffect(() => {
    const files = peekHandoff();
    if (!files.length) return;
    clearHandoff();
    queueMicrotask(() => void addFiles(files));
  }, [addFiles]);

  const runner: Runner = async (files, signal, onProgress) => {
    const convert = await tool.load();
    return convert(files, { options, signal, onProgress });
  };

  const convert = () => {
    setMessages([]);
    if (tool.combine) queue.replaceWithCombined(stagedRef.current);
    queue.start(runner, concurrency);
  };

  const clearAll = () => {
    queue.clear();
    stage([]);
    setMessages([]);
  };

  const changeOption = (key: string, value: string | number | boolean) => {
    setOptions((o) => ({ ...o, [key]: value }));
    queue.reset(); // Old results no longer match the settings.
  };

  const downloadZip = async () => {
    setZipping(0);
    try {
      const { createZip } = await import('../../services/zip');
      downloadBlob(await createZip(queue.getSnapshot(), setZipping), 'openconvert-results.zip');
    } catch {
      setMessages(['The ZIP could not be created. The files may be too large for memory; download them one at a time.']);
    } finally {
      setZipping(null);
    }
  };

  const move = (from: number, to: number) => {
    const next = [...stagedRef.current];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item!);
    stage(next);
  };

  const fileCount = tool.combine ? staged.length : jobs.length;
  const minimum = tool.minFiles ?? 1;
  const canConvert = !running && (tool.combine ? staged.length >= minimum && !jobs.some((j) => j.status === 'completed') : jobs.some((j) => j.status === 'waiting'));
  const names = new Set<string>();

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-4">
        <Dropzone accept={tool.accept} onFiles={(f) => void addFiles(f)} hint={`Accepts ${tool.accept.map((e) => e.toUpperCase()).join(', ')}. Up to ${tool.maxSizeMB} MB per file.`} />
        {messages.length > 0 && (
          <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
            <ul className="max-h-40 space-y-1 overflow-y-auto break-words">{messages.map((m, i) => <li key={i}>{m}</li>)}</ul>
          </div>
        )}
        {fileCount === 0 && <p className="muted card p-6 text-center text-sm">No files yet. Add some above to get started.</p>}

        {tool.combine && staged.length > 0 && (
          <ol className="card divide-y divide-slate-200 dark:divide-slate-800" aria-label="Files in output order">
            {staged.map((file, i) => (
              <li key={fileKey(file)} className="flex items-center gap-1 py-1 pr-1 pl-3">
                <span className="muted w-6 shrink-0 text-sm tabular-nums">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{file.name}</span>
                  <span className="muted block text-xs">{formatBytes(file.size)}</span>
                </span>
                <MoveButtons index={i} count={staged.length} name={file.name} onMove={move} />
                <button type="button" className="btn-icon" aria-label={`Remove ${file.name}`} onClick={() => stage(staged.filter((_, n) => n !== i))}><Trash2 size={18} /></button>
              </li>
            ))}
          </ol>
        )}

        {jobs.length > 0 && (
          <section aria-label="Queue and results" className="space-y-3">
            <div className="card p-4">
              <div className="mb-2 flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm" aria-live="polite">
                <span className="font-semibold">Overall progress {Math.round(stats.overall * 100)}%</span>
                <span className="muted" data-testid="counts">{stats.completed} completed · {stats.failed} failed · {stats.remaining} remaining{stats.cancelled > 0 && ` · ${stats.cancelled} cancelled`}</span>
              </div>
              <ProgressBar value={stats.overall} label="Overall progress" />
            </div>
            <ul className="space-y-3">
              {jobs.map((job) => (
                <FileCard
                  key={job.id}
                  // Show the same collision-free names that the ZIP will use.
                  job={{ ...job, outputs: job.outputs.map((o) => ({ ...o, name: uniqueName(o.name, names) })) }}
                  canRetry={!tool.combine || job.files.length >= minimum}
                  onCancel={() => queue.cancel(job.id)}
                  onRetry={() => { queue.configure(runner, concurrency); queue.retry(job.id); }}
                  onRemove={() => { if (tool.combine) stage([]); else queue.remove(job.id); }}
                  onPreview={setPreview}
                />
              ))}
            </ul>
          </section>
        )}
      </div>

      <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
        <div className="card space-y-4 p-4">
          <h2 className="font-semibold">Settings</h2>
          <p className="muted text-sm">Output: <strong className="text-ink dark:text-slate-100">{tool.outputLabel}</strong></p>
          <Settings fields={tool.fields} options={options} disabled={running} onChange={changeOption} />
          {tool.maxConcurrency > 1 && !tool.combine && (
            <div>
              <label htmlFor="concurrency" className="mb-1 block text-sm font-medium">Files at a time</label>
              <select id="concurrency" className="input" value={concurrency} disabled={running} onChange={(e) => setConcurrency(Number(e.target.value))}>
                {Array.from({ length: tool.maxConcurrency }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </select>
            </div>
          )}
          <button type="button" className="btn-primary w-full" disabled={!canConvert} onClick={convert}><Play size={16} aria-hidden />Convert</button>
          {tool.combine && staged.length > 0 && staged.length < minimum && <p className="muted text-xs">Add at least {minimum} files.</p>}
          {running && <button type="button" className="btn-secondary w-full" onClick={() => queue.cancelAll()}><Ban size={16} aria-hidden />Cancel all</button>}
          {stats.failed > 0 && <button type="button" className="btn-secondary w-full" onClick={() => { queue.configure(runner, concurrency); queue.retryFailed(); }}><RotateCcw size={16} aria-hidden />Retry failed</button>}
          {stats.completed > 0 && (
            <button type="button" className="btn-primary w-full" disabled={zipping !== null} onClick={() => void downloadZip()}>
              <Archive size={16} aria-hidden />{zipping === null ? 'Download ZIP' : `Zipping ${Math.round(zipping * 100)}%`}
            </button>
          )}
          {stats.completed > 0 && !running && <button type="button" className="btn-secondary w-full" onClick={clearAll}><Plus size={16} aria-hidden />Convert more</button>}
          {fileCount > 0 && <button type="button" className="btn-secondary w-full" onClick={clearAll}><Trash2 size={16} aria-hidden />Clear all</button>}
          {tool.notice && <p className="muted text-xs">{tool.notice}</p>}
          <p className="muted text-xs">Your files are processed on this device and are not uploaded.</p>
        </div>
      </aside>
      {preview && <TextModal output={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
