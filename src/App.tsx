import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { SoundProvider } from './context/SoundContext';
import { ToastProvider } from './context/ToastContext';
import { MarketplaceProvider } from './context/MarketplaceContext';
import { HomePage } from './pages/HomePage';

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const MarketplacePage = lazy(() => import('./pages/MarketplacePage').then((m) => ({ default: m.MarketplacePage })));
const CategoryPage = lazy(() => import('./pages/CategoryPage').then((m) => ({ default: m.CategoryPage })));
const PropertyDetailPage = lazy(() => import('./pages/PropertyDetailPage').then((m) => ({ default: m.PropertyDetailPage })));
const PropertyBookingPage = lazy(() => import('./pages/PropertyBookingPage').then((m) => ({ default: m.PropertyBookingPage })));
const SellPropertyPage = lazy(() => import('./pages/SellPropertyPage').then((m) => ({ default: m.SellPropertyPage })));
const CalculatorsPage = lazy(() => import('./pages/CalculatorsPage').then((m) => ({ default: m.CalculatorsPage })));
const CustomerPortalPage = lazy(() => import('./pages/CustomerPortalPage').then((m) => ({ default: m.CustomerPortalPage })));
const ComparePage = lazy(() => import('./pages/ComparePage').then((m) => ({ default: m.ComparePage })));
const InsightsPage = lazy(() => import('./pages/InsightsPage').then((m) => ({ default: m.InsightsPage })));

const RouteFallback: React.FC = () => (
  <div className="min-h-screen bg-[#070914] flex items-center justify-center">
    <div className="text-center space-y-3">
      <div className="w-8 h-8 border-2 border-[#C9A96E] border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-[11px] uppercase tracking-[0.3em] text-[#E2C792]">Loading AURELIA OS</p>
    </div>
  </div>
);

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        <Suspense fallback={<RouteFallback />}>
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/marketplace" element={<MarketplacePage />} />
            <Route
              path="/buy"
              element={
                <MarketplacePage
                  presetIntent="buy"
                  pageTitle="Buy Luxury Residential & Trophy Estates"
                  pageSubtitle="Explore verified villas, mansions, bungalows, duplexes, triplexes, penthouses, and titled plots."
                />
              }
            />
            <Route
              path="/rent"
              element={
                <MarketplacePage
                  presetIntent="rent"
                  pageTitle="Luxury Rentals, Villa Leases & Serviced Residences"
                  pageSubtitle="Move-in ready furnished residences, coastal villa leases, co-living suites, and executive serviced apartments."
                />
              }
            />
            <Route
              path="/commercial"
              element={
                <MarketplacePage
                  presetIntent="commercial"
                  pageTitle="Grade-A Commercial Offices, Showrooms & Towers"
                  pageSubtitle="Corporate headquarters, architectural flagship showrooms, retail spaces, and commercial investments."
                />
              }
            />
            <Route
              path="/new-projects"
              element={
                <MarketplacePage
                  presetIntent="new_projects"
                  pageTitle="New Launches, Upcoming & Under-Construction Landmarks"
                  pageSubtitle="Early-access architectural developments, RERA-registered towers, and ready-to-move luxury projects."
                />
              }
            />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/property/:id" element={<PropertyDetailPage />} />
            <Route path="/book-property/:id" element={<PropertyBookingPage />} />
            <Route path="/sell" element={<SellPropertyPage />} />
            <Route path="/calculators" element={<CalculatorsPage />} />
            <Route path="/account" element={<CustomerPortalPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
};

export function App() {
  const rawBase = import.meta.env.BASE_URL || '/';
  const routerBase = rawBase === '/' ? '/' : rawBase.replace(/\/+$/, '');
  return (
    <BrowserRouter basename={routerBase}>
      <SoundProvider>
        <ToastProvider>
          <AuthProvider>
            <MarketplaceProvider>
              <AnimatedRoutes />
            </MarketplaceProvider>
          </AuthProvider>
        </ToastProvider>
      </SoundProvider>
    </BrowserRouter>
  );
}

export default App;
