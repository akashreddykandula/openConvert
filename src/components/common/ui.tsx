import { AlertCircle, Ban, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import type { Status } from '../../types';

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const pct = Math.round(value * 100);
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
      <div className="h-full rounded-full bg-brand-500 transition-[width]" style={{ width: `${pct}%` }} />
    </div>
  );
}

const BADGES: Record<Status, { label: string; icon: typeof Clock; style: string }> = {
  waiting: { label: 'Waiting', icon: Clock, style: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
  processing: { label: 'Processing', icon: Loader2, style: 'bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300' },
  completed: { label: 'Completed', icon: CheckCircle2, style: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300' },
  failed: { label: 'Failed', icon: AlertCircle, style: 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-300' },
  cancelled: { label: 'Cancelled', icon: Ban, style: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300' },
};

export function StatusBadge({ status }: { status: Status }) {
  const { label, icon: Icon, style } = BADGES[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${style}`}>
      <Icon size={13} aria-hidden className={status === 'processing' ? 'animate-spin' : ''} />{label}
    </span>
  );
}
