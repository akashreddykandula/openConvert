import { TOOLS } from "../config/tools";

export default function About() {
  return (
    <div className="container-page max-w-4xl py-8 sm:py-14">
      {/* Header */}
      <header className="border-b border-slate-200 pb-8 dark:border-slate-800">
        <p className="font-mono text-xs font-medium tracking-wider text-slate-400 uppercase dark:text-slate-500">
          Documentation
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-slate-50">
          About OpenConvert
        </h1>
        <p className="muted mt-3 max-w-2xl text-base leading-relaxed">
          A free, open-source bulk converter that runs in your browser. No
          login, no payments, no AI services.
        </p>
      </header>

      {/* Format Matrix */}
      <section className="py-10 sm:py-12">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            What converts to what
          </h2>
          <span className="font-mono text-xs text-slate-400 tabular-nums dark:text-slate-500">
            {TOOLS.length} tools
          </span>
        </div>

        <div className="overflow-hidden border-y border-slate-200 dark:border-slate-800">
          {/* Column headers (desktop) */}
          <div
            aria-hidden
            className="hidden grid-cols-[14rem_1fr_auto] gap-4 border-b border-slate-200/80 bg-slate-50/70 px-3 py-2.5 font-mono text-[11px] font-medium tracking-wider text-slate-500 uppercase sm:grid dark:border-slate-800/80 dark:bg-white/[0.02] dark:text-slate-400"
          >
            <span>Tool</span>
            <span>Input</span>
            <span className="text-right">Output</span>
          </div>

          <dl className="divide-y divide-slate-200/80 text-sm dark:divide-slate-800/80">
            {TOOLS.map((t) => (
              <div
                key={t.id}
                className="grid gap-1.5 px-3 py-3.5 transition-colors hover:bg-slate-50/80 sm:grid-cols-[14rem_1fr_auto] sm:items-baseline sm:gap-4 dark:hover:bg-white/[0.02]"
              >
                <dt className="font-medium text-slate-900 dark:text-slate-100">
                  {t.title}
                </dt>
                <dd className="muted break-words font-mono text-xs sm:text-[13px]">
                  {t.accept.map((e) => e.toUpperCase()).join(", ")}
                </dd>
                <dd className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 sm:justify-end sm:text-right sm:text-sm dark:text-slate-200">
                  <span className="text-slate-400 sm:hidden" aria-hidden>
                    →
                  </span>
                  <span>{t.outputLabel}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Limitations & Licenses */}
      <div className="grid gap-10 border-t border-slate-200 pt-10 sm:grid-cols-2 sm:gap-12 dark:border-slate-800">
        <section>
          <h2 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
            Not supported
          </h2>
          <p className="muted mt-3 text-sm leading-relaxed">
            DOCX, PPTX and HTML to PDF conversion are not offered. Extracting
            text would not preserve layout, so it is not presented as
            conversion.
          </p>
        </section>

        <section>
          <h2 className="text-xs font-semibold tracking-wider text-slate-500 uppercase dark:text-slate-400">
            Licenses
          </h2>
          <p className="muted mt-3 text-sm leading-relaxed">
            OpenConvert’s own code is MIT licensed. Audio and video tools load
            FFmpeg.wasm (GPL-2.0-or-later, including x264). If you redistribute
            a hosted build you must meet those terms, and some codecs may be
            covered by patents in your country. PDF.js, Tesseract.js, SheetJS
            and docx keep their own licenses; see the README.
          </p>
        </section>
      </div>
    </div>
  );
}
