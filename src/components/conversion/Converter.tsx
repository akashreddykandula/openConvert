import {
  AlertTriangle,
  Archive,
  Ban,
  FolderOpen,
  Layers,
  Lock,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { defaultOptions } from "../../config/tools";
import { useQueue } from "../../hooks/useQueue";
import { downloadBlob } from "../../services/download";
import { clearHandoff, peekHandoff } from "../../services/handoff";
import { summarize, type Runner } from "../../services/queue";
import type { OutputFile, Tool } from "../../types";
import { uniqueName, fileKey, formatBytes } from "../../utils/files";
import { validateFile } from "../../utils/signature";
import { ProgressBar } from "../common/ui";
import { Dropzone } from "../upload/Dropzone";
import { FileCard, MoveButtons } from "./FileCard";
import { Settings } from "./Settings";
import { TextModal } from "./TextModal";

const MAX_FILES = 200;
const MAX_TOTAL = 1024 * 1024 * 1024;

export function Converter({ tool }: { tool: Tool }) {
  const { queue, jobs } = useQueue();
  const [options, setOptions] = useState(() => defaultOptions(tool));
  const [concurrency, setConcurrency] = useState(() =>
    Math.min(2, tool.maxConcurrency),
  );
  const [messages, setMessages] = useState<string[]>([]);
  const [preview, setPreview] = useState<OutputFile | null>(null);
  const [zipping, setZipping] = useState<number | null>(null);
  // Combine tools keep an ordered file list and create a single job from it.
  const [staged, setStaged] = useState<File[]>([]);
  const stagedRef = useRef<File[]>([]);
  const known = useRef(new Set<string>());

  const stats = summarize(jobs);
  const running = stats.processing > 0;

  const stage = useCallback(
    (next: File[]) => {
      stagedRef.current = next;
      setStaged(next);
      queue.replaceWithCombined([]);
    },
    [queue],
  );

  const addFiles = useCallback(
    async (files: File[]) => {
      const notes: string[] = [];
      const current = tool.combine
        ? stagedRef.current
        : queue.getSnapshot().flatMap((j) => j.files);
      known.current = new Set(current.map(fileKey));
      let total = current.reduce((s, f) => s + f.size, 0);
      const accepted: File[] = [];
      for (const file of files) {
        const reason = await validateFile(
          file,
          tool.accept,
          tool.maxSizeMB,
        ).catch(() => "The file could not be read.");
        const key = fileKey(file);
        if (reason) notes.push(`${file.name}: ${reason}`);
        else if (known.current.has(key))
          notes.push(`${file.name}: already in the list, skipped.`);
        else if (current.length + accepted.length >= MAX_FILES) {
          notes.push(`Only ${MAX_FILES} files can be queued at once.`);
          break;
        } else if (total + file.size > MAX_TOTAL)
          notes.push(`${file.name}: the queue is limited to 1 GB in total.`);
        else {
          known.current.add(key);
          accepted.push(file);
          total += file.size;
        }
      }
      setMessages(notes);
      if (!accepted.length) return;
      if (tool.combine) stage([...stagedRef.current, ...accepted]);
      else queue.add(accepted);
    },
    [queue, stage, tool],
  );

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
      const { createZip } = await import("../../services/zip");
      downloadBlob(
        await createZip(queue.getSnapshot(), setZipping),
        "openconvert-results.zip",
      );
    } catch {
      setMessages([
        "The ZIP could not be created. The files may be too large for memory; download them one at a time.",
      ]);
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
  const canConvert =
    !running &&
    (tool.combine
      ? staged.length >= minimum && !jobs.some((j) => j.status === "completed")
      : jobs.some((j) => j.status === "waiting"));
  const names = new Set<string>();

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-8">
      {/* Main Workspace */}
      <div className="min-w-0 space-y-5">
        <div className="rounded-2xl bg-white/60 p-2 shadow-sm ring-1 ring-black/5 backdrop-blur-xs dark:bg-white/5 dark:ring-white/10">
          <Dropzone
            accept={tool.accept}
            onFiles={(f) => void addFiles(f)}
            hint={`Accepts ${tool.accept.map((e) => e.toUpperCase()).join(", ")}. Up to ${tool.maxSizeMB} MB per file.`}
          />
        </div>

        {/* Validation / Error Alerts */}
        {messages.length > 0 && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-amber-300/80 bg-amber-50/90 p-3.5 text-sm text-amber-900 shadow-xs dark:border-amber-700/70 dark:bg-amber-950/70 dark:text-amber-200"
          >
            <AlertTriangle
              size={18}
              aria-hidden
              className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
            />
            <ul className="max-h-40 min-w-0 flex-1 space-y-1 overflow-y-auto break-words">
              {messages.map((m, i) => (
                <li key={i}>{m}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setMessages([])}
              aria-label="Dismiss warnings"
              className="rounded-md p-1 text-amber-700 transition hover:bg-amber-200/60 dark:text-amber-300 dark:hover:bg-amber-900/60"
            >
              <X size={16} aria-hidden />
            </button>
          </div>
        )}

        {/* Empty State */}
        {fileCount === 0 && (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300/80 bg-slate-50/50 px-6 py-12 text-center dark:border-slate-700/70 dark:bg-white/[0.02]">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
              <FolderOpen size={22} aria-hidden />
            </div>
            <p className="mt-3 text-sm font-medium">No files yet</p>
            <p className="muted mt-1 max-w-xs text-xs">
              Add some above to get started. You can drag and drop multiple
              files at once.
            </p>
          </div>
        )}

        {/* Combine Ordered File List */}
        {tool.combine && staged.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase text-slate-600 dark:text-slate-400">
                <Layers size={14} aria-hidden />
                Output order ({staged.length}{" "}
                {staged.length === 1 ? "file" : "files"})
              </span>
              <span className="muted text-xs">Use arrows to reorder</span>
            </div>
            <ol
              className="card divide-y divide-slate-200/80 overflow-hidden shadow-xs dark:divide-slate-800"
              aria-label="Files in output order"
            >
              {staged.map((file, i) => (
                <li
                  key={fileKey(file)}
                  className="flex items-center gap-2 py-2 pr-2 pl-3 transition-colors hover:bg-slate-50/80 dark:hover:bg-white/[0.03]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700 tabular-nums dark:bg-brand-500/15 dark:text-brand-300">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {file.name}
                    </span>
                    <span className="muted block text-xs tabular-nums">
                      {formatBytes(file.size)}
                    </span>
                  </span>
                  <MoveButtons
                    index={i}
                    count={staged.length}
                    name={file.name}
                    onMove={move}
                  />
                  <button
                    type="button"
                    className="btn-icon text-slate-500 transition hover:text-red-600 dark:hover:text-red-400"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => stage(staged.filter((_, n) => n !== i))}
                  >
                    <Trash2 size={17} />
                  </button>
                </li>
              ))}
            </ol>
          </div>
        )}

        {/* Queue & Results */}
        {jobs.length > 0 && (
          <section aria-label="Queue and results" className="space-y-3.5">
            <div className="card p-4 shadow-xs sm:p-5">
              <div
                className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm"
                aria-live="polite"
              >
                <div className="flex items-center gap-2">
                  <span className="font-semibold">Overall progress</span>
                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 tabular-nums dark:bg-brand-500/15 dark:text-brand-300">
                    {Math.round(stats.overall * 100)}%
                  </span>
                </div>
                <span
                  className="muted text-xs sm:text-sm tabular-nums"
                  data-testid="counts"
                >
                  {stats.completed} completed · {stats.failed} failed ·{" "}
                  {stats.remaining} remaining
                  {stats.cancelled > 0 && ` · ${stats.cancelled} cancelled`}
                </span>
              </div>
              <ProgressBar value={stats.overall} label="Overall progress" />
            </div>

            <ul className="space-y-3">
              {jobs.map((job) => (
                <FileCard
                  key={job.id}
                  // Show the same collision-free names that the ZIP will use.
                  job={{
                    ...job,
                    outputs: job.outputs.map((o) => ({
                      ...o,
                      name: uniqueName(o.name, names),
                    })),
                  }}
                  canRetry={!tool.combine || job.files.length >= minimum}
                  onCancel={() => queue.cancel(job.id)}
                  onRetry={() => {
                    queue.configure(runner, concurrency);
                    queue.retry(job.id);
                  }}
                  onRemove={() => {
                    if (tool.combine) stage([]);
                    else queue.remove(job.id);
                  }}
                  onPreview={setPreview}
                />
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Settings Sidebar */}
      <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
        <div className="card overflow-hidden shadow-sm">
          {/* Header */}
          <div className="border-b border-slate-200/80 bg-slate-50/70 px-5 py-4 dark:border-slate-800 dark:bg-white/[0.02]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal
                  size={16}
                  aria-hidden
                  className="text-brand-600 dark:text-brand-400"
                />
                <h2 className="font-semibold">Settings</h2>
              </div>
              <span className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-brand-500/20 dark:bg-black/30 dark:text-brand-300">
                {tool.outputLabel}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="space-y-4 p-5">
            <Settings
              fields={tool.fields}
              options={options}
              disabled={running}
              onChange={changeOption}
            />

            {tool.maxConcurrency > 1 && !tool.combine && (
              <div>
                <label
                  htmlFor="concurrency"
                  className="mb-1.5 block text-sm font-medium"
                >
                  Files at a time
                </label>
                <select
                  id="concurrency"
                  className="input"
                  value={concurrency}
                  disabled={running}
                  onChange={(e) => setConcurrency(Number(e.target.value))}
                >
                  {Array.from({ length: tool.maxConcurrency }, (_, i) => (
                    <option key={i} value={i + 1}>
                      {i + 1}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Primary & Secondary Actions */}
            <div className="space-y-2.5 border-t border-slate-200/80 pt-4 dark:border-slate-800">
              <button
                type="button"
                className="btn-primary w-full justify-center shadow-xs"
                disabled={!canConvert}
                onClick={convert}
              >
                <Play size={16} aria-hidden />
                Convert
              </button>

              {tool.combine && staged.length > 0 && staged.length < minimum && (
                <p className="text-center text-xs font-medium text-amber-600 dark:text-amber-400">
                  Add at least {minimum} files.
                </p>
              )}

              {running && (
                <button
                  type="button"
                  className="btn-secondary w-full justify-center"
                  onClick={() => queue.cancelAll()}
                >
                  <Ban size={16} aria-hidden />
                  Cancel all
                </button>
              )}

              {stats.failed > 0 && (
                <button
                  type="button"
                  className="btn-secondary w-full justify-center"
                  onClick={() => {
                    queue.configure(runner, concurrency);
                    queue.retryFailed();
                  }}
                >
                  <RotateCcw size={16} aria-hidden />
                  Retry failed
                </button>
              )}

              {stats.completed > 0 && (
                <button
                  type="button"
                  className="btn-primary w-full justify-center shadow-xs"
                  disabled={zipping !== null}
                  onClick={() => void downloadZip()}
                >
                  <Archive size={16} aria-hidden />
                  {zipping === null
                    ? "Download ZIP"
                    : `Zipping ${Math.round(zipping * 100)}%`}
                </button>
              )}

              {stats.completed > 0 && !running && (
                <button
                  type="button"
                  className="btn-secondary w-full justify-center"
                  onClick={clearAll}
                >
                  <Plus size={16} aria-hidden />
                  Convert more
                </button>
              )}

              {fileCount > 0 && (
                <button
                  type="button"
                  className="btn-secondary w-full justify-center"
                  onClick={clearAll}
                >
                  <Trash2 size={16} aria-hidden />
                  Clear all
                </button>
              )}
            </div>

            {tool.notice && (
              <p className="rounded-lg bg-slate-100/80 px-3 py-2 text-xs leading-relaxed text-slate-600 dark:bg-white/5 dark:text-slate-400">
                {tool.notice}
              </p>
            )}

            <p className="muted flex items-start gap-2 pt-1 text-xs leading-relaxed">
              <Lock
                size={14}
                aria-hidden
                className="mt-0.5 shrink-0 text-brand-600 dark:text-brand-400"
              />
              <span>
                Your files are processed on this device and are not uploaded.
              </span>
            </p>
          </div>
        </div>
      </aside>

      {preview && (
        <TextModal output={preview} onClose={() => setPreview(null)} />
      )}
    </div>
  );
}
