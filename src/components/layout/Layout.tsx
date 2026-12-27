import { ArrowLeftRight, Menu, Moon, Sun, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useTheme } from "../../hooks/useTheme";
import { Footer } from "./Footer";

const LINKS = [
  ["/", "Home"],
  ["/tools", "All Tools"],
  ["/image", "Image Converter"],
  ["/pdf", "PDF Converter"],
  ["/ocr", "OCR"],
  ["/about", "About"],
] as const;

export function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const { dark, toggle } = useTheme();
  const { pathname } = useLocation();

  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const syncIndicator = useCallback(() => {
    const navEl = navRef.current;
    const activeEl = linkRefs.current[pathname];
    if (!navEl || !activeEl) {
      setIndicator((prev) => ({ ...prev, ready: false }));
      return;
    }
    const navRect = navEl.getBoundingClientRect();
    const activeRect = activeEl.getBoundingClientRect();
    setIndicator({
      left: activeRect.left - navRect.left,
      width: activeRect.width,
      ready: true,
    });
  }, [pathname]);

  useLayoutEffect(() => {
    syncIndicator();
  }, [syncIndicator, scrolled]);

  useEffect(() => {
    const onResize = () => syncIndicator();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [syncIndicator]);

  useEffect(() => {
    let raf = 0;
    const updateScroll = () => {
      raf = 0;
      const y = window.scrollY;
      setScrolled(y > 16);
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(updateScroll);
    };
    updateScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `relative z-10 rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-200 ${
      isActive
        ? "text-brand-700 dark:text-brand-300"
        : "muted hover:text-slate-900 dark:hover:text-white"
    }`;

  const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
        : "muted hover:bg-slate-100 dark:hover:bg-slate-800/80"
    }`;

  const desktopNav = (
    <nav
      ref={navRef}
      aria-label="Main"
      className="relative hidden items-center gap-0.5 lg:flex"
    >
      {indicator.ready && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0.5 rounded-full bg-brand-50 ring-1 ring-brand-500/15 transition-all duration-300 ease-out dark:bg-brand-500/15 dark:ring-brand-400/20"
          style={{
            width: indicator.width,
            transform: `translateX(${indicator.left}px)`,
          }}
        />
      )}
      {LINKS.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          ref={(el) => {
            linkRefs.current[to] = el;
          }}
          className={linkClass}
          onClick={() => setOpen(false)}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );

  const mobileNav = (
    <nav
      aria-label="Mobile"
      className="container-page flex flex-col gap-1 border-t border-slate-200/70 py-3 lg:hidden dark:border-slate-800/70"
    >
      {LINKS.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          end={to === "/"}
          className={mobileLinkClass}
          onClick={() => setOpen(false)}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="btn-primary sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        Skip to content
      </a>

      <header
        className={`sticky z-40 transition-all duration-300 ${
          scrolled ? "top-2.5 px-3 sm:px-6" : "top-0 px-0"
        }`}
      >
        <div
          className={`mx-auto transition-all duration-300 ${
            scrolled
              ? "max-w-6xl rounded-2xl border border-slate-200/90 bg-white/85 shadow-lg shadow-slate-950/5 backdrop-blur-xl dark:border-slate-800/90 dark:bg-slate-950/85 dark:shadow-black/30"
              : "w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90"
          }`}
        >
          {/* Scroll progress hairline */}
          <div
            aria-hidden
            className={`h-[2px] overflow-hidden ${scrolled ? "rounded-t-2xl" : ""}`}
          >
            <div
              className="h-full bg-linear-to-r from-brand-500 via-brand-400 to-brand-600 transition-[width] duration-150"
              style={{ width: `${progress * 100}%` }}
            />
          </div>

          <div
            className={`container-page flex items-center justify-between gap-2 transition-all duration-300 ${scrolled ? "h-14" : "h-16"}`}
          >
            <Link
              to="/"
              className="group flex min-h-11 items-center gap-2.5 text-lg font-bold tracking-tight"
              onClick={() => setOpen(false)}
            >
              <span className="grid size-8 place-items-center rounded-xl bg-brand-600 text-white shadow-xs transition-transform duration-200 group-hover:scale-105">
                <ArrowLeftRight size={17} aria-hidden />
              </span>
              <span>OpenConvert</span>
            </Link>

            {desktopNav}

            <div className="flex items-center gap-1">
              <button
                type="button"
                className="btn-icon rounded-xl transition-transform duration-200 active:scale-95"
                onClick={toggle}
                aria-label={
                  dark ? "Switch to light theme" : "Switch to dark theme"
                }
              >
                {dark ? <Sun size={19} /> : <Moon size={19} />}
              </button>
              <button
                type="button"
                className="btn-icon rounded-xl lg:hidden"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                aria-label="Menu"
              >
                {open ? <X size={21} /> : <Menu size={21} />}
              </button>
            </div>
          </div>

          {open && mobileNav}
        </div>
      </header>

      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
