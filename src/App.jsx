import { useState, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import Layout from '@/components/Layout';
import IntroPreloader from '@/components/IntroPreloader';
import TeamTransitionOverlay from '@/components/TeamTransitionOverlay';
import Home from '@/pages/Home';
import Shop from '@/pages/Shop';
import TeamPage from '@/pages/TeamPage';
import ProductPage from '@/pages/ProductPage';
import About from '@/pages/About';
import OrderConfirmation from '@/pages/OrderConfirmation';
import TrackOrder from '@/pages/TrackOrder';

const VaultPortal = lazy(() => import('@/pages/VaultPortal'));

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="shop" element={<Shop />} />
          <Route path="teams/:slug" element={<TeamPage />} />
          <Route path="products/:slug" element={<ProductPage />} />
          <Route path="about" element={<About />} />
          <Route path="track-order" element={<TrackOrder />} />
          <Route path="cart" element={<Navigate to="/shop" replace />} />
          <Route path="order-confirmation/:orderNumber" element={<OrderConfirmation />} />
        </Route>
        <Route
          path="/hpl-ops-94k7"
          element={
            <Suspense
              fallback={
                <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
                  <div className="w-7 h-7 border-2 border-white/20 border-t-amber-400 rounded-full animate-spin" />
                </div>
              }
            >
              <VaultPortal />
            </Suspense>
          }
        />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  const [revealed, setRevealed] = useState(false);

  return (
    <>
      <IntroPreloader onRevealStart={() => setRevealed(true)} />
      <motion.div
        initial={false}
        animate={{ scale: revealed ? 1 : 1.012 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
      >
        <BrowserRouter>
          <TeamTransitionOverlay />
          <AnimatedRoutes />
        </BrowserRouter>
      </motion.div>
    </>
  );
}
