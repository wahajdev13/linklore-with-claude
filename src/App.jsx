import { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import ScrollToTop from './components/ScrollToTop';
import CursorAura from './components/fx/CursorAura';
import PageTransition from './components/fx/PageTransition';
import ParticleField from './components/fx/ParticleField';
import Home from './pages/Home';
import TemplatePage from './pages/TemplatePage';
import AboutPage from './pages/AboutPage';
import { CurrencyPricingProvider } from './hooks/useCurrencyPricing';

// The admin area is for one person and never reached from the storefront, so it
// is kept out of the bundle every customer downloads.
const Login = lazy(() => import('./pages/admin/Login'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ProtectedRoute = lazy(() => import('./pages/admin/ProtectedRoute'));

function RouteFallback() {
  return (
    <div className="flex min-h-[100svh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-500 border-t-transparent" />
    </div>
  );
}

/**
 * Global chrome lives above <Routes> so the particle field and the cursor never
 * restart on navigation. Page content sits on its own plane (z-10) above the
 * canvas (z-0); the film grain overlay is painted by body::after at z-90.
 */
export default function App() {
  return (
    <CurrencyPricingProvider>
      <ScrollToTop />
      <ParticleField />
      <CursorAura />

      <div className="relative z-10">
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<PageTransition><Home /></PageTransition>} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="/admin/login" element={<Login />} />
            <Route path="/template/:id" element={<PageTransition><TemplatePage /></PageTransition>} />
            <Route path="/about" element={<PageTransition><AboutPage /></PageTransition>} />
          </Routes>
        </Suspense>
      </div>
    </CurrencyPricingProvider>
  );
}
