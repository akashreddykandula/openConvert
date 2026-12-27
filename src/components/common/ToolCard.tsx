import { Link } from 'react-router-dom';
import { artUrl } from '../../config/art';
import type { Tool } from '../../types';

export function ToolCard({ tool, onClick, wide }: { tool: Tool; onClick?: () => void; wide?: boolean }) {
  return (
    <Link
      to={`/tools/${tool.id}`}
      onClick={onClick}
      className={`group relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-brand-100 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-500/20 dark:border-white/10 dark:bg-[#171334] ${wide ? 'col-span-2 row-span-2' : ''}`}
    >
      <span className={`block overflow-hidden ${wide ? 'flex-1' : ''}`}>
        <img src={artUrl(tool.id)} alt="" width={400} height={240} loading="lazy" className={`aspect-[5/3] w-full object-cover transition duration-500 group-hover:scale-105 ${wide ? 'h-full' : ''}`} />
      </span>
      <span className={`block p-3 sm:p-4 ${wide ? '' : 'flex-1'}`}>
        <span className={`block font-display font-bold ${wide ? 'text-xl sm:text-2xl' : 'text-base'}`}>{tool.title}</span>
        <span className="muted mt-1 block text-sm">{tool.description}</span>
      </span>
    </Link>
  );
}

