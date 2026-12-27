import {
  ArrowRight,
  ChevronDown,
  Download,
  ListChecks,
  Lock,
  Play,
  Upload,
  X,
} from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Link } from "react-router-dom";
import { ToolCard } from "../components/common/ToolCard";
import { CATEGORY_ICONS } from "../config/icons";
import { Dropzone } from "../components/upload/Dropzone";
import { CATEGORIES, TOOLS } from "../config/tools";
import { setHandoff } from "../services/handoff";
import type { Category, Tool } from "../types";
import { getExtension } from "../utils/files";

const ALL_EXT = [...new Set(TOOLS.flatMap((t) => t.accept))];
const STEPS = [
  [Upload, "Upload files", "Drag in one file or a few hundred."],
  [ListChecks, "Choose a format", "Pick the tool and any settings."],
  [
    Play,
    "Convert in bulk",
    "Watch each file’s progress and retry any that fail.",
  ],
  [Download, "Download results", "Take files one at a time or as a ZIP."],
] as const;
const FAQ = [
  [
    "Are my files uploaded anywhere?",
    "No. Every tool listed here runs inside your browser. The app only downloads its own engine files, plus language data if you choose an OCR language other than English.",
  ],
  [
    "Do I need an account?",
    "No. There is no sign-up, login, payment or usage quota.",
  ],
  [
    "Can it convert Word or PowerPoint files?",
    "Not yet. Faithful DOCX and PPTX conversion needs a full office engine, which this browser-only version does not include.",
  ],
  [
    "Why did a large file fail?",
    "Browsers limit memory, especially on phones. Try a smaller file, convert fewer at a time, or use a desktop computer.",
  ],
  [
    "Does it work offline?",
    "Not as an installable offline app. After a tool has loaded, its conversions do not need a server.",
  ],
] as const;

function useScrollParallax() {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced) return;

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        setScrollY(window.scrollY);
        raf = 0;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return scrollY;
}

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const style = { "--reveal-delay": `${delay}ms` } as CSSProperties;

  return (
    <div
      ref={ref}
      style={style}
      className={`transition-[opacity,transform] duration-700 ease-out motion-reduce:transform-none motion-reduce:opacity-100 ${
        visible
          ? "translate-y-0 opacity-100 [transition-delay:var(--reveal-delay)]"
          : "translate-y-7 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function Home() {
  const [dropped, setDropped] = useState<File[]>([]);
  const scrollY = useScrollParallax();
  const extensions = [...new Set(dropped.map((f) => getExtension(f.name)))];
  const matches: Tool[] = dropped.length
    ? TOOLS.filter((t) =>
        dropped.some((f) => t.accept.includes(getExtension(f.name))),
      )
    : [];
  const h2 = "text-2xl font-bold tracking-tight sm:text-3xl";

  const heroCopyStyle = {
    transform: `translate3d(0, ${Math.min(scrollY * 0.08, 36)}px, 0)`,
    opacity: Math.max(0.6, 1 - scrollY / 900),
  } as CSSProperties;

  return (
    <div className="space-y-4 pb-16 sm:space-y-8 sm:pb-24">
      {/* Hero Section */}
      <section className="relative isolate overflow-hidden border-b border-slate-200/80 dark:border-slate-800/80">
        {/* Background Video */}
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          className="absolute inset-0 z-0 h-full w-full object-cover"
        >
          <source
            src={`${import.meta.env.BASE_URL}videos/hero-bg.mp4`}
            type="video/mp4"
          />
        </video>

        {/* Dark overlay */}
        <div className="absolute inset-0 z-0 bg-black/55" />

        {/* Hero Content */}
        <div className="container-page relative z-10 max-w-3xl py-20 text-center sm:py-28">
          <div style={heroCopyStyle} className="will-change-transform">
            <p className="font-mono text-xs font-medium tracking-wider text-white/70 uppercase">
              100% browser-based · Zero uploads
            </p>

            <h1 className="mt-4 text-4xl font-bold tracking-tight text-white text-balance sm:text-6xl">
              Convert Anything. In Bulk.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
              Free, fast and private file conversion. Upload multiple files,
              convert them instantly, and download everything in one ZIP. No
              account required.
            </p>
          </div>

          <div className="mt-9 rounded-2xl border border-white/20 bg-white/10 p-2 shadow-xl backdrop-blur-md">
            <Dropzone
              accept={ALL_EXT}
              onFiles={setDropped}
              hint="Images, PDF, spreadsheets, CSV, JSON, text, audio and video."
            />
          </div>

          <p className="mt-4 flex items-center justify-center gap-2 text-xs text-white/70 sm:text-sm">
            <Lock size={14} aria-hidden />
            Your files stay on your device whenever browser-based processing is
            supported.
          </p>
        </div>
      </section>

      {/* Dropped Files Action Panel */}
      {dropped.length > 0 && (
        <section className="container-page pt-4" aria-live="polite">
          <div className="card border-brand-200 bg-brand-50/40 p-5 shadow-sm sm:p-7 dark:border-brand-500/30 dark:bg-brand-500/10">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className={h2}>
                  {matches.length
                    ? "Choose what to do"
                    : "No tool can read these files"}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="muted text-sm font-medium">
                    {dropped.length} file(s) selected:
                  </span>
                  {extensions.map((e) => (
                    <span
                      key={e || "none"}
                      className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-semibold tracking-wide text-brand-700 ring-1 ring-brand-500/20 dark:bg-black/30 dark:text-brand-300"
                    >
                      {e.toUpperCase() || "NO EXTENSION"}
                    </span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDropped([])}
                className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 bg-white px-3 py-1.5 text-xs font-medium transition hover:bg-black/5 active:scale-95 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10"
              >
                <X size={14} aria-hidden />
                Clear
              </button>
            </div>

            {matches.length > 0 && (
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {matches.map((t) => (
                  <ToolCard
                    key={t.id}
                    tool={t}
                    onClick={() => setHandoff(dropped)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Popular Tools */}
      <section className="container-page py-10">
        <Reveal>
          <div className="mb-6 flex flex-col justify-between gap-2 border-b border-slate-200/80 pb-4 sm:flex-row sm:items-end dark:border-slate-800/80">
            <div>
              <h2 className={h2}>Popular tools</h2>
              <p className="muted mt-1 text-sm sm:text-base">
                Most-used converters ready for bulk jobs.
              </p>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="font-mono text-xs text-slate-400 tabular-nums dark:text-slate-500">
                {TOOLS.filter((t) => t.popular).length} ready
              </span>
              <Link
                to="/tools"
                className="inline-flex items-center gap-1.5 font-medium text-brand-600 underline-offset-4 hover:underline dark:text-brand-400"
              >
                All tools
                <ArrowRight size={15} aria-hidden />
              </Link>
            </div>
          </div>
        </Reveal>

        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-2.5 sm:p-3 dark:border-slate-800/80 dark:bg-white/[0.02]">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TOOLS.filter((t) => t.popular).map((t, idx) => (
              <Reveal
                key={t.id}
                delay={Math.min(idx * 45, 240)}
                className="h-full"
              >
                <div className="h-full rounded-xl transition-transform duration-200 hover:-translate-y-0.5">
                  <ToolCard tool={t} />
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-10">
        <Reveal>
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className={h2}>Categories</h2>
              <p className="muted mt-1 text-sm sm:text-base">
                Browse tools by file type and workflow.
              </p>
            </div>
            <Link
              to="/tools"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 underline-offset-4 hover:underline dark:text-brand-400"
            >
              View all tools
              <ArrowRight size={15} aria-hidden />
            </Link>
          </div>
        </Reveal>

        <div className="divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {(Object.keys(CATEGORIES) as Category[]).map((key, idx) => {
            const Icon = CATEGORY_ICONS[key];
            const categoryTools = TOOLS.filter((t) => t.category === key);
            const first = categoryTools[0]!;
            const to =
              key === "image"
                ? "/image"
                : key === "pdf"
                  ? "/pdf"
                  : key === "ocr"
                    ? "/ocr"
                    : `/tools/${first.id}`;

            return (
              <Reveal key={key} delay={Math.min(idx * 45, 220)}>
                <Link
                  to={to}
                  className="group grid grid-cols-[auto_1fr_auto] items-center gap-4 px-2 py-5 transition-colors duration-200 hover:bg-slate-50/90 sm:grid-cols-[2.5rem_14rem_1fr_auto_auto] sm:gap-6 sm:px-4 dark:hover:bg-white/[0.03]"
                >
                  <Icon
                    size={20}
                    aria-hidden
                    className="text-slate-400 transition-colors duration-200 group-hover:text-brand-600 dark:text-slate-500 dark:group-hover:text-brand-400"
                  />

                  <div className="min-w-0">
                    <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                      {CATEGORIES[key].title}
                    </h3>
                    <p className="muted mt-0.5 text-sm sm:hidden">
                      {CATEGORIES[key].blurb}
                    </p>
                  </div>

                  <p className="muted hidden truncate text-sm sm:block">
                    {CATEGORIES[key].blurb}
                  </p>

                  <span className="hidden font-mono text-xs text-slate-400 tabular-nums sm:inline dark:text-slate-500">
                    {categoryTools.length}{" "}
                    {categoryTools.length === 1 ? "tool" : "tools"}
                  </span>

                  <ArrowRight
                    size={17}
                    aria-hidden
                    className="text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-slate-900 dark:text-slate-500 dark:group-hover:text-slate-100"
                  />
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section className="container-page py-10">
        <Reveal>
          <div className="flex flex-col justify-between gap-2 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end dark:border-slate-800/80">
            <div>
              <h2 className={h2}>How it works</h2>
              <p className="muted mt-1 text-sm sm:text-base">
                Four simple steps from upload to ZIP download.
              </p>
            </div>
            <span className="text-xs font-medium tracking-wider text-slate-400 uppercase dark:text-slate-500">
              Local pipeline
            </span>
          </div>
        </Reveal>

        <ol className="relative mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
          {/* Connecting track on desktop */}
          <div
            aria-hidden
            className="pointer-events-none absolute top-5 right-[12.5%] left-[12.5%] hidden h-px bg-linear-to-r from-slate-200 via-brand-500/35 to-slate-200 lg:block dark:from-slate-800 dark:via-brand-400/30 dark:to-slate-800"
          />

          {STEPS.map(([Icon, title, body], i) => (
            <Reveal key={title} delay={i * 75} className="relative h-full">
              <li className="group relative flex h-full flex-col lg:px-6 first:lg:pl-0 last:lg:pr-0">
                {/* Step node */}
                <div className="relative z-10 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 shadow-xs transition-colors duration-200 group-hover:border-brand-500/50 group-hover:text-brand-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:group-hover:border-brand-400/50 dark:group-hover:text-brand-300">
                    <Icon size={17} aria-hidden />
                  </div>
                  <span className="font-mono text-xs font-medium tracking-widest text-slate-400 tabular-nums dark:text-slate-500">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>

                {/* Copy */}
                <div className="mt-4 flex-1 border-l border-slate-200/80 pl-4 lg:border-l-0 lg:pl-0 dark:border-slate-800/80">
                  <h3 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                    {title}
                  </h3>
                  <p className="muted mt-1.5 text-sm leading-relaxed">{body}</p>
                </div>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* Private by Design */}
      <section className="container-page py-10">
        <Reveal>
          <div className="grid gap-8 border-y border-slate-200 py-10 lg:grid-cols-[1.2fr_1fr] lg:items-start lg:gap-12 lg:py-12 dark:border-slate-800">
            <div>
              <p className="font-mono text-xs font-medium tracking-wider text-slate-400 uppercase dark:text-slate-500">
                Security &amp; Privacy
              </p>
              <h2 className={`${h2} mt-2`}>Private by design</h2>
              <p className="muted mt-3 max-w-xl text-sm leading-relaxed sm:text-base">
                Your browser does the work, using Web Workers and WebAssembly.
                Files are read into memory on your device, converted there and
                handed back as downloads. There is no upload server, no account
                and no tracking. Closing the tab discards everything.
              </p>
            </div>

            <dl className="divide-y divide-slate-200/80 border-t border-slate-200/80 lg:border-t-0 dark:divide-slate-800/80 dark:border-slate-800/80">
              <div className="flex items-baseline justify-between gap-4 py-3.5 first:lg:pt-0">
                <dt className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Processing
                </dt>
                <dd className="muted text-right text-sm">
                  Web Workers &amp; WebAssembly
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3.5">
                <dt className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Network
                </dt>
                <dd className="muted text-right text-sm">No upload server</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-3.5 last:pb-0">
                <dt className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Retention
                </dt>
                <dd className="muted text-right text-sm">
                  Cleared on tab close
                </dd>
              </div>
            </dl>
          </div>
        </Reveal>
      </section>

      {/* FAQ */}
      <section className="container-page max-w-3xl py-8">
        <Reveal>
          <div className="mb-5 text-center">
            <h2 className={h2}>Frequently asked questions</h2>
            <p className="muted mt-1 text-sm sm:text-base">
              Everything you need to know about local conversion.
            </p>
          </div>
        </Reveal>
        <div className="divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {FAQ.map(([q, a], idx) => (
            <Reveal key={q} delay={idx * 45}>
              <details className="group overflow-hidden">
                <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium select-none [&::-webkit-details-marker]:hidden">
                  <span className="text-slate-900 dark:text-slate-100">
                    {q}
                  </span>
                  <ChevronDown
                    size={18}
                    aria-hidden
                    className="muted shrink-0 transition-transform duration-300 group-open:rotate-180 group-open:text-brand-500"
                  />
                </summary>
                <div className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 ease-out group-open:grid-rows-[1fr]">
                  <div className="overflow-hidden">
                    <p className="muted pb-4 text-sm leading-relaxed">{a}</p>
                  </div>
                </div>
              </details>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
