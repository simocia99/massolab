import { Suspense, useEffect, useLayoutEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider } from '@/lib/AuthContext';
import Layout from '@/components/Layout';
import NotFound from '@/pages/NotFound';
import DemoBanner from '@/components/DemoBanner';
import PageTitle from '@/components/PageTitle';
import PageSpinner from '@/components/PageSpinner';
import { MAIN_PAGE, PAGES, preloadPages } from './pages.config';

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1, staleTime: 30_000 } },
});

// New page = start at the top immediately, before the first paint. The CSS
// `scroll-behavior: smooth` is switched off for this jump, otherwise the new
// page would be seen sliding up from where the old one was.
function ScrollToTop() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    if (window.location.hash) return;
    const root = document.documentElement;
    const prev = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    } catch {
      window.scrollTo(0, 0); // browsers that don't know 'instant'
    }
    root.style.scrollBehavior = prev;
  }, [pathname]);
  return null;
}

// Public pages reachable from the menus: download them while the browser is idle,
// so changing page never flashes the loading spinner.
const PUBLIC_PAGES = ['Home', 'Blog', 'BlogPost', 'GuestBooking', 'ClientLogin', 'ClientArea', 'BookingEntry', 'Trattamento'];
function PreloadPages() {
  useEffect(() => {
    const run = () => preloadPages(PUBLIC_PAGES);
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(run, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(run, 2500);
    return () => window.clearTimeout(id);
  }, []);
  return null;
}


const page = (name) => {
  const Page = PAGES[name];
  return (
    <>
      <PageTitle name={name} />
      <Page />
    </>
  );
};

// One Layout for the whole app: the navbar is never re-created when the page
// changes (no flicker, scroll state kept); only the content below it is swapped.
function Shell({ children }) {
  const { pathname } = useLocation();
  const key = pathname.replace(/^\/+|\/+$/g, '');
  const name = key === '' ? MAIN_PAGE : PAGES[key] ? key : 'NotFound';
  return <Layout currentPageName={name}>{children}</Layout>;
}

export default function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClient}>
        {/* v7_startTransition: while the next page loads, the current one stays on screen. */}
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')} future={{ v7_startTransition: true }}>
          <ScrollToTop />
          <PreloadPages />
          {/* Outer boundary: therapist pages (no site chrome). The public pages have
              their own boundary inside Layout, outside the page fade. */}
          <Suspense fallback={<PageSpinner />}>
          <Shell>
            <Routes>
              <Route path="/" element={page(MAIN_PAGE)} />
              {Object.keys(PAGES).map((name) => (
                <Route key={name} path={`/${name}`} element={page(name)} />
              ))}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Shell>
          </Suspense>
          <DemoBanner />
        </BrowserRouter>
        <Toaster position="top-center" richColors />
      </QueryClientProvider>
    </AuthProvider>
  );
}
