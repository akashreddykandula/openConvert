import { ToolCard } from '../components/common/ToolCard';
import { GALLERY } from '../config/art';
import { CATEGORIES, TOOLS } from '../config/tools';
import type { Category } from '../types';

export default function ToolsPage({ category }: { category?: Category }) {
  const shown = category ? [category] : (Object.keys(CATEGORIES) as Category[]);
  return (
    <div className="container-page py-6 sm:py-10">
      <header className="night rounded-3xl p-6 text-white sm:p-10">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{category === 'image' ? 'Image Converter' : category === 'pdf' ? 'PDF Converter' : 'All Tools'}</h1>
        <p className="mt-2 text-indigo-100">Pick a tool, add your files, convert in bulk.</p>
      </header>
      {shown.map((key) => (
        <section key={key} id={key} className="mt-10 scroll-mt-20">
          <h2 className="mb-4 text-2xl font-bold">{CATEGORIES[key].title}</h2>
          <div className={GALLERY}>
            {TOOLS.filter((t) => t.category === key).map((t) => <ToolCard key={t.id} tool={t} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
