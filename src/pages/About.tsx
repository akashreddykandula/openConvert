import { TOOLS } from '../config/tools';

export default function About() {
  return (
    <div className="container-page max-w-3xl space-y-8 py-8 sm:py-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">About OpenConvert</h1>
        <p className="muted mt-3">A free, open-source bulk converter that runs in your browser. No login, no payments, no AI services.</p>
      </div>
      <section>
        <h2 className="mb-3 text-lg font-semibold">What converts to what</h2>
        <dl className="card divide-y divide-slate-200 text-sm dark:divide-slate-800">
          {TOOLS.map((t) => (
            <div key={t.id} className="grid gap-1 p-3 sm:grid-cols-3">
              <dt className="font-medium">{t.title}</dt>
              <dd className="muted break-words sm:col-span-2">{t.accept.map((e) => e.toUpperCase()).join(', ')} → {t.outputLabel}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section>
        <h2 className="mb-2 text-lg font-semibold">Not supported</h2>
        <p className="muted">PowerPoint (PPTX), legacy .doc and HTML to PDF conversion are not offered. Word conversions work in the browser and do not match Microsoft Word exactly; each tool page says what is kept.</p>
      </section>
      <section>
        <h2 className="mb-2 text-lg font-semibold">Licenses</h2>
        <p className="muted">OpenConvert’s own code is MIT licensed. Audio and video tools load FFmpeg.wasm (GPL-2.0-or-later, including x264). If you redistribute a hosted build you must meet those terms, and some codecs may be covered by patents in your country. PDF.js, Tesseract.js, SheetJS and docx keep their own licenses; see the README.</p>
      </section>
    </div>
  );
}
