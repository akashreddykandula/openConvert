import { ArrowLeftRight, Menu, Moon, Sun, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTheme } from '../../hooks/useTheme';
import { Footer } from './Footer';

const LINKS = [
  ['/', 'Home'], ['/tools', 'All Tools'], ['/image', 'Image Converter'],
  ['/pdf', 'PDF Converter'], ['/ocr', 'OCR'], ['/about', 'About'],
] as const;

export function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { dark, toggle } = useTheme();
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300' : 'muted hover:bg-slate-100 dark:hover:bg-slate-800'}`;
  const nav = LINKS.map(([to, label]) => (
    <NavLink key={to} to={to} end={to === '/'} className={linkClass} onClick={() => setOpen(false)}>{label}</NavLink>
  ));
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="btn-primary sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">Skip to content</a>
      <header className="sticky top-0 z-40 border-b border-brand-100 bg-white/85 backdrop-blur-lg dark:border-white/10 dark:bg-[#0d0a22]/85">
        <div className="container-page flex h-16 items-center justify-between gap-2">
          <Link to="/" className="flex min-h-11 items-center gap-2 text-lg font-bold tracking-tight" onClick={() => setOpen(false)}>
            <span className="grid size-8 place-items-center rounded-xl bg-linear-to-br from-brand-500 to-coral text-white"><ArrowLeftRight size={18} aria-hidden /></span>
            OpenConvert
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">{nav}</nav>
          <div className="flex items-center">
            <button type="button" className="btn-icon" onClick={toggle} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>
              {dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button type="button" className="btn-icon lg:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Menu">
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {open && <nav aria-label="Mobile" className="container-page flex flex-col gap-1 pb-3 lg:hidden">{nav}</nav>}
      </header>
      <main id="main" className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
