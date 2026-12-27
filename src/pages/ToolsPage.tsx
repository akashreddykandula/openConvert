import { ToolCard } from '../components/common/ToolCard';
import { CATEGORIES, TOOLS } from '../config/tools';
import type { Category } from '../types';

export default function ToolsPage({ category }: { category?: Category }) {
  const shown = category ? [category] : (Object.keys(CATEGORIES) as Category[]);
  return (
    <div className="container-page py-8 sm:py-12">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{category === 'image' ? 'Image Converter' : category === 'pdf' ? 'PDF Converter' : 'All Tools'}</h1>
      <p className="muted mt-2">Pick a tool, add your files, convert in bulk.</p>
      {shown.map((key) => (
        <section key={key} id={key} className="mt-8 scroll-mt-20">
          <h2 className="mb-3 text-lg font-semibold">{CATEGORIES[key].title}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.filter((t) => t.category === key).map((t) => <ToolCard key={t.id} tool={t} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
