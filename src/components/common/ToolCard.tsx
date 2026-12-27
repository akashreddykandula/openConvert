import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CATEGORY_ICONS } from '../../config/icons';
import type { Tool } from '../../types';

export function ToolCard({ tool, onClick }: { tool: Tool; onClick?: () => void }) {
  const Icon = CATEGORY_ICONS[tool.category];
  return (
    <Link to={`/tools/${tool.id}`} onClick={onClick} className="card group flex items-start gap-3 p-4 transition hover:border-brand-300 hover:shadow-md dark:hover:border-brand-500">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300"><Icon size={20} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{tool.title}</span>
        <span className="muted mt-0.5 block text-sm">{tool.description}</span>
      </span>
      <ArrowRight size={16} aria-hidden className="mt-1 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />
    </Link>
  );
}
