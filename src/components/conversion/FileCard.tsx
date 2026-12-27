import { ArrowDown, ArrowUp, Ban, Download, Eye, File as FileIcon, FileSpreadsheet, FileText, Film, Music, RotateCcw, Trash2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { downloadBlob } from '../../services/download';
import type { Job } from '../../services/queue';
import type { OutputFile } from '../../types';
import { formatBytes, getExtension } from '../../utils/files';
import { ProgressBar, StatusBadge } from '../common/ui';

function Thumb({ file }: { file: File }) {
  const ext = getExtension(file.name);
  const previewable = ['jpg', 'jpeg', 'png', 'webp', 'bmp'].includes(ext) && file.size < 15 * 1024 * 1024;
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const element = image.current;
    if (!element) return;
    const url = URL.createObjectURL(file);
    element.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const Icon = ['pdf', 'txt'].includes(ext) ? FileText : ['csv', 'xls', 'xlsx', 'json'].includes(ext) ? FileSpreadsheet
    : ['mp3', 'wav', 'ogg', 'flac', 'm4a'].includes(ext) ? Music : ['mp4', 'mov', 'webm', 'mkv', 'avi'].includes(ext) ? Film : FileIcon;
  return (
    <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800">
      {previewable ? <img ref={image} alt="" className="size-full object-cover" /> : <Icon size={22} aria-hidden />}
    </span>
  );
}

interface Props {
  job: Job;
  canRetry: boolean;
  onCancel: () => void;
  onRetry: () => void;
  onRemove: () => void;
  onPreview: (output: OutputFile) => void;
}

export function FileCard({ job, canRetry, onCancel, onRetry, onRemove, onPreview }: Props) {
  const file = job.files[0]!;
  const combined = job.files.length > 1;
  const name = combined ? `${job.files.length} files combined` : file.name;
  const size = job.files.reduce((s, f) => s + f.size, 0);
  const busy = job.status === 'processing';
  return (
    <li className="card min-w-0 p-3 sm:p-4" data-testid="file-card" data-status={job.status}>
      <div className="flex items-start gap-3">
        <Thumb file={file} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium" title={name}>{name}</p>
          <p className="muted text-xs">{formatBytes(size)}{!combined && ` · ${getExtension(file.name).toUpperCase()}`}</p>
          <div className="mt-1.5"><StatusBadge status={job.status} /></div>
        </div>
        <div className="flex shrink-0">
          {(busy || job.status === 'waiting') && <button type="button" className="btn-icon" onClick={onCancel} aria-label={`Cancel ${name}`} title="Cancel"><Ban size={18} /></button>}
          {canRetry && (job.status === 'failed' || job.status === 'cancelled') && <button type="button" className="btn-icon" onClick={onRetry} aria-label={`Retry ${name}`} title="Retry"><RotateCcw size={18} /></button>}
          <button type="button" className="btn-icon" onClick={onRemove} aria-label={`Remove ${name}`} title="Remove"><Trash2 size={18} /></button>
        </div>
      </div>
      {busy && (
        <div className="mt-3">
          <ProgressBar value={job.progress} label={`Progress for ${name}`} />
          <p className="muted mt-1 text-xs">{job.note ?? 'Converting'}{job.progress > 0 && ` · ${Math.round(job.progress * 100)}%`}</p>
        </div>
      )}
      {job.error && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{job.error}</p>}
      {job.outputs.length > 0 && (
        <ul className="mt-3 max-h-64 overflow-y-auto border-t border-slate-200 pt-1 dark:border-slate-800">
          {job.outputs.map((output, i) => (
            <li key={`${output.name}-${i}`} className="flex items-center gap-2 py-1">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm" title={output.name}>{output.name}</span>
                <span className="muted block text-xs">{formatBytes(output.blob.size)}</span>
              </span>
              {output.text !== undefined && <button type="button" className="btn-icon" onClick={() => onPreview(output)} aria-label={`View text of ${output.name}`} title="View text"><Eye size={18} /></button>}
              <button type="button" className="btn-secondary" onClick={() => downloadBlob(output.blob, output.name)} aria-label={`Download ${output.name}`}><Download size={16} aria-hidden /><span className="hidden sm:inline">Download</span></button>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function MoveButtons({ index, count, name, onMove }: { index: number; count: number; name: string; onMove: (from: number, to: number) => void }) {
  return (
    <>
      <button type="button" className="btn-icon" disabled={index === 0} onClick={() => onMove(index, index - 1)} aria-label={`Move ${name} up`}><ArrowUp size={18} /></button>
      <button type="button" className="btn-icon" disabled={index === count - 1} onClick={() => onMove(index, index + 1)} aria-label={`Move ${name} down`}><ArrowDown size={18} /></button>
    </>
  );
}
