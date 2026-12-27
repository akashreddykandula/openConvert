import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { Home } from './pages/Home';

const ToolPage = lazy(() => import('./pages/ToolPage'));
const ToolsPage = lazy(() => import('./pages/ToolsPage'));
const About = lazy(() => import('./pages/About'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <Layout>
      <Suspense fallback={<p className="container-page muted py-20" role="status">Loading…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tools" element={<ToolsPage />} />
          <Route path="/image" element={<ToolsPage category="image" />} />
          <Route path="/pdf" element={<ToolsPage category="pdf" />} />
          <Route path="/ocr" element={<ToolPage fixedId="image-to-text" />} />
          <Route path="/tools/:id" element={<ToolPage />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
