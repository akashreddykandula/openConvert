import {
  ArrowLeftRight,
  ArrowUpRight,
  Cpu,
  FileCode2,
  GitBranch,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";

/** Replace with your repository address. */
const REPO_URL = "https://github.com/akashreddykandula/openConvert";

const FORMAT_BADGES = [
  "JPG",
  "PNG",
  "WebP",
  "BMP",
  "TIFF",
  "PDF",
  "XLSX",
  "XLS",
  "CSV",
  "JSON",
  "TXT",
  "DOCX (OCR)",
  "MP3",
  "WAV",
  "OGG",
  "FLAC",
  "M4A",
  "MP4",
  "MOV",
  "WebM",
  "MKV",
  "AVI",
  "GIF",
] as const;

export function Footer() {
  return (
    <footer className="relative mt-20 overflow-hidden border-t border-slate-200/90 bg-white text-sm dark:border-slate-800/90 dark:bg-slate-950">
      {/* Subtle ambient top glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-brand-500/40 to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 h-44 w-full max-w-3xl -translate-x-1/2 rounded-full bg-brand-500/8 blur-3xl dark:bg-brand-500/10"
      />

      <div className="container-page relative py-12 sm:py-14">
        {/* Top brand & trust strip */}
        <div className="flex flex-col justify-between gap-6 border-b border-slate-200/80 pb-8 sm:flex-row sm:items-center dark:border-slate-800/80">
          <div className="space-y-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight"
            >
              <span className="grid size-8 place-items-center rounded-xl bg-brand-600 text-white shadow-xs">
                <ArrowLeftRight size={17} aria-hidden />
              </span>
              <span>OpenConvert</span>
            </Link>
            <p className="muted max-w-xl text-sm leading-relaxed">
              Browser-native bulk file conversion powered by Web Workers and
              WebAssembly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <span
                className="size-1.5 rounded-full bg-emerald-500"
                aria-hidden
              />
              Runs locally in browser
            </span>
            <Link
              to="/tools"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-medium text-slate-700 transition hover:border-brand-300 hover:text-brand-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-brand-500/40 dark:hover:text-brand-300"
            >
              Explore all tools
              <ArrowUpRight size={13} aria-hidden />
            </Link>
          </div>
        </div>

        {/* Main 4-column production grid */}
        <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                <GitBranch size={15} aria-hidden />
              </span>
              <h2 className="font-semibold tracking-tight">Open source</h2>
            </div>
            <p className="muted leading-relaxed">
              OpenConvert is free software. Read it, fork it, host it yourself.
            </p>
            <a
              className="group inline-flex items-center gap-1.5 py-1 font-medium text-brand-600 transition hover:text-brand-700 dark:text-brand-300 dark:hover:text-brand-200"
              href={REPO_URL}
              rel="noreferrer"
              target="_blank"
            >
              <span className="underline underline-offset-4">
                GitHub repository
              </span>
              <ArrowUpRight
                size={15}
                aria-hidden
                className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </a>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                <Cpu size={15} aria-hidden />
              </span>
              <h2 className="font-semibold tracking-tight">
                Supported formats
              </h2>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FORMAT_BADGES.map((fmt) => (
                <span
                  key={fmt}
                  className="rounded-md border border-slate-200/80 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                >
                  {fmt}
                </span>
              ))}
            </div>
            <p className="muted text-xs leading-relaxed">
              See{" "}
              <Link
                to="/about"
                className="font-medium text-brand-600 underline underline-offset-4 hover:text-brand-700 dark:text-brand-300"
              >
                what converts to what
              </Link>
              .
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                <ShieldCheck size={15} aria-hidden />
              </span>
              <h2 className="font-semibold tracking-tight">Privacy</h2>
            </div>
            <p className="muted leading-relaxed">
              Conversions run in your browser. There are no accounts, uploads or
              analytics.
            </p>
            <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3 py-2 text-xs text-slate-600 dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-400">
              Memory stays local until you close the tab.
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
                <FileCode2 size={15} aria-hidden />
              </span>
              <h2 className="font-semibold tracking-tight">License</h2>
            </div>
            <p className="muted leading-relaxed">
              App code is MIT licensed. The FFmpeg engine used for audio and
              video is GPL licensed.{" "}
              <Link
                to="/about"
                className="font-medium text-brand-600 underline underline-offset-4 hover:text-brand-700 dark:text-brand-300"
              >
                Details
              </Link>
              .
            </p>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-slate-800/80 dark:text-slate-400">
          <p>© {new Date().getFullYear()} OpenConvert · MIT App / GPL FFmpeg</p>
          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
          >
            <Link
              to="/tools"
              className="transition hover:text-slate-900 dark:hover:text-white"
            >
              All Tools
            </Link>
            <Link
              to="/image"
              className="transition hover:text-slate-900 dark:hover:text-white"
            >
              Image
            </Link>
            <Link
              to="/pdf"
              className="transition hover:text-slate-900 dark:hover:text-white"
            >
              PDF
            </Link>
            <Link
              to="/ocr"
              className="transition hover:text-slate-900 dark:hover:text-white"
            >
              OCR
            </Link>
            <Link
              to="/about"
              className="transition hover:text-slate-900 dark:hover:text-white"
            >
              About
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
