import { ChevronRight } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Converter } from '../components/conversion/Converter';
import { artUrl } from '../config/art';
import { getTool } from '../config/tools';
import NotFound from './NotFound';

export default function ToolPage({ fixedId }: { fixedId?: string }) {
  const params = useParams();
  const tool = getTool(fixedId ?? params.id);
  if (!tool) return <NotFound />;
  return (
    <div className="container-page py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="muted mb-4 text-sm">
        <ol className="flex flex-wrap items-center gap-1">
          <li><Link className="hover:underline" to="/">Home</Link></li>
          <ChevronRight size={14} aria-hidden />
          <li><Link className="hover:underline" to="/tools">All Tools</Link></li>
          <ChevronRight size={14} aria-hidden />
          <li aria-current="page" className="text-ink dark:text-slate-100">{tool.title}</li>
        </ol>
      </nav>
      <header className="night mb-6 flex items-center gap-6 overflow-hidden rounded-3xl p-6 text-white sm:p-8">
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{tool.title}</h1>
          <p className="mt-2 text-indigo-100">{tool.description}</p>
        </div>
        <img src={artUrl(tool.id)} alt="" width={288} height={173} className="hidden w-72 shrink-0 rotate-2 rounded-2xl shadow-2xl md:block" />
      </header>
      <Converter key={tool.id} tool={tool} />
    </div>
  );
}
