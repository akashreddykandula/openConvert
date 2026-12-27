import { Download, ListChecks, Lock, Play, Star, Upload } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ToolCard } from '../components/common/ToolCard';
import { artUrl, GALLERY } from '../config/art';
import { CATEGORY_ICONS } from '../config/icons';
import { Dropzone } from '../components/upload/Dropzone';
import { CATEGORIES, TOOLS } from '../config/tools';
import { setHandoff } from '../services/handoff';
import type { Category, Tool } from '../types';
import { getExtension } from '../utils/files';

const ALL_EXT = [...new Set(TOOLS.flatMap((t) => t.accept))];
const STEPS = [
  [Upload, 'Upload files', 'Drag in one file or a few hundred.'],
  [ListChecks, 'Choose a format', 'Pick the tool and any settings.'],
  [Play, 'Convert in bulk', 'Watch each file’s progress and retry any that fail.'],
  [Download, 'Download results', 'Take files one at a time or as a ZIP.'],
] as const;
const FAQ = [
  ['Are my files uploaded anywhere?', 'No. Every tool listed here runs inside your browser. The app only downloads its own engine files, plus language data if you choose an OCR language other than English.'],
  ['Do I need an account?', 'No. There is no sign-up, login, payment or usage quota.'],
  ['Can it convert Word or PowerPoint files?', 'Word, yes: DOCX to PDF and PDF to DOCX. Layout can differ from Microsoft Word, and each tool page says what is kept. PowerPoint is not supported.'],
  ['Why did a large file fail?', 'Browsers limit memory, especially on phones. Try a smaller file, convert fewer at a time, or use a desktop computer.'],
  ['Does it work offline?', 'Not as an installable offline app. After a tool has loaded, its conversions do not need a server.'],
] as const;

const HERO_ART = [['docx-to-pdf', '-5deg'], ['png-to-jpg', '4deg'], ['video-to-gif', '-2deg']] as const;
const FEATURED = ['pdf-to-docx', 'docx-to-pdf'];
type Filter = Category | 'popular';

export function Home() {
  const [dropped, setDropped] = useState<File[]>([]);
  const [filter, setFilter] = useState<Filter>('popular');
  const extensions = [...new Set(dropped.map((f) => getExtension(f.name)))];
  const matches: Tool[] = dropped.length ? TOOLS.filter((t) => dropped.some((f) => t.accept.includes(getExtension(f.name)))) : [];
  const h2 = 'text-2xl font-extrabold tracking-tight sm:text-4xl';
  const popular = TOOLS.filter((t) => t.popular).sort((a, b) => Number(FEATURED.includes(b.id)) - Number(FEATURED.includes(a.id)));
  const gallery = filter === 'popular' ? popular : TOOLS.filter((t) => t.category === filter);

  return (
    <>
      <section className="night overflow-hidden text-white">
        <div className="container-page grid items-center gap-8 py-10 sm:py-16 lg:grid-cols-[1.1fr_1fr]">
          <div className="min-w-0">
            <h1 className="text-5xl font-extrabold tracking-tight text-balance sm:text-7xl">Convert Anything. In Bulk.</h1>
            <p className="mt-5 max-w-xl text-indigo-100 sm:text-lg">Free, fast and private file conversion. Upload multiple files, convert them instantly, and download everything in one ZIP. No account required.</p>
            <div className="mt-7 text-ink dark:text-slate-100">
              <Dropzone accept={ALL_EXT} onFiles={setDropped} hint="Images, PDF, Word, spreadsheets, CSV, JSON, text, audio and video." />
            </div>
            <p className="mt-3 flex items-start gap-2 text-sm text-indigo-100"><Lock size={16} aria-hidden className="mt-0.5 shrink-0" />Your files stay on your device whenever browser-based processing is supported.</p>
          </div>
          <div className="relative hidden h-[30rem] lg:block" aria-hidden>
            {HERO_ART.map(([id, tilt], i) => (
              <img key={id} src={artUrl(id)} alt="" width={400} height={240} className="drift absolute w-[21rem] rounded-3xl shadow-2xl shadow-black/40 ring-4 ring-white/15"
                style={{ '--tilt': tilt, top: `${i * 9}rem`, left: i === 1 ? '32%' : '4%', animationDelay: `${i * -2.3}s`, zIndex: i } as CSSProperties} />
            ))}
          </div>
        </div>
      </section>

      {dropped.length > 0 && (
        <section className="container-page mt-10" aria-live="polite">
          <h2 className={h2}>{matches.length ? 'Choose what to do' : 'No tool can read these files'}</h2>
          <p className="muted mt-2 mb-5">{dropped.length} file(s) selected: {extensions.map((e) => e.toUpperCase() || 'no extension').join(', ')}</p>
          <div className={GALLERY}>
            {matches.map((t) => <ToolCard key={t.id} tool={t} onClick={() => setHandoff(dropped)} />)}
          </div>
        </section>
      )}

      <section className="container-page py-12">
        <h2 className={h2}>What are you converting?</h2>
        <div className="mt-5 mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter tools">
          {(['popular', ...Object.keys(CATEGORIES)] as Filter[]).map((key) => {
            const Icon = key === 'popular' ? Star : CATEGORY_ICONS[key];
            return (
              <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}
                className={`btn rounded-full ${filter === key ? 'bg-night text-white dark:bg-white dark:text-night' : 'border border-brand-100 bg-white hover:border-brand-300 dark:border-white/10 dark:bg-white/5'}`}>
                <Icon size={16} aria-hidden />{key === 'popular' ? 'Popular' : CATEGORIES[key].title.replace(' tools', '')}
              </button>
            );
          })}
        </div>
        <div className={`${GALLERY} grid-flow-row-dense`}>
          {gallery.map((t) => <ToolCard key={t.id} tool={t} wide={filter === 'popular' && FEATURED.includes(t.id)} />)}
        </div>
        <Link to="/tools" className="btn-secondary mt-8">See all {TOOLS.length} tools</Link>
      </section>

      <section className="container-page py-8">
        <h2 className={h2}>How it works</h2>
        <ol className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([Icon, title, body], i) => (
            <li key={title} className={`rounded-3xl p-6 text-night ${['bg-[#ffd9de]', 'bg-[#ffe8b8]', 'bg-[#c3f3e7]', 'bg-[#ddd6ff]'][i]}`}>
              <div className="flex items-center justify-between"><Icon size={30} aria-hidden /><span className="font-display text-4xl font-extrabold opacity-40">{i + 1}</span></div>
              <h3 className="mt-8 font-display text-lg font-bold">{title}</h3>
              <p className="mt-1 text-sm">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page py-8">
        <div className="night rounded-[2rem] p-8 text-white sm:p-14">
          <Lock size={36} aria-hidden className="text-mango" />
          <h2 className={`${h2} mt-4`}>Private by design</h2>
          <p className="mt-4 max-w-2xl text-indigo-100 sm:text-lg">Your browser does the work, using Web Workers and WebAssembly. Files are read into memory on your device, converted there and handed back as downloads. There is no upload server, no account and no tracking. Closing the tab discards everything.</p>
        </div>
      </section>

      <section className="container-page max-w-3xl py-8">
        <h2 className={h2}>Frequently asked questions</h2>
        <div className="mt-4 space-y-2">
          {FAQ.map(([q, a]) => (
            <details key={q} className="card px-4">
              <summary className="min-h-11 cursor-pointer py-3 font-medium">{q}</summary>
              <p className="muted pb-4 text-sm">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
