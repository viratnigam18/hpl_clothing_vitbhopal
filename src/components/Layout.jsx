import { useEffect, lazy, Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Navbar from './Navbar';
import Footer from './Footer';
import { ScrollProgressBar } from './MotionPrimitives';
import { getTeamAmbientThemeByProductSlug } from '@/lib/teamThemes';
import { useThemeStore } from '@/store/themeStore';

const ScrollScene3D = lazy(() => import('./ScrollScene3D'));

/**
 * Layout — wraps all pages with fixed scroll-synced 3D scene, dark ambient product-page
 * team atmosphere, scroll progress bar, sticky minimal Navbar, and Footer.
 */
export default function Layout() {
  const location = useLocation();
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  const activeProductSlug = location.pathname.startsWith('/products/')
    ? location.pathname.slice('/products/'.length)
    : null;
  const ambientTheme = getTeamAmbientThemeByProductSlug(activeProductSlug);
  const isGlobalDark = theme === 'dark';
  const effectiveDarkTheme = ambientTheme || (isGlobalDark ? { isGlobalDark: true } : null);

  return (
    <div
      style={{
        backgroundColor: ambientTheme
          ? ambientTheme.darkBase
          : isGlobalDark
            ? '#09090b'
            : '#faf9f6',
        color: effectiveDarkTheme ? '#fafafa' : '#111111',
      }}
      className="relative min-h-screen flex flex-col transition-colors duration-500"
    >
      {/* Rich Dark Ambient Atmospheric Background (on jersey detail pages) */}
      <AnimatePresence>
        {ambientTheme && (
          <motion.div
            key={ambientTheme.teamSlug}
            aria-hidden="true"
            className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            style={{ background: ambientTheme.darkGradient }}
          >
            {/* Primary Top-Left Moody Glow */}
            <div
              className="absolute -top-36 -left-36 w-[65vw] h-[65vw] max-w-[780px] max-h-[780px] rounded-full blur-[110px]"
              style={{ background: ambientTheme.glowPrimary }}
            />
            {/* Secondary Bottom-Right Ambient Glow */}
            <div
              className="absolute -bottom-36 -right-28 w-[60vw] h-[60vw] max-w-[740px] max-h-[740px] rounded-full blur-[120px]"
              style={{ background: ambientTheme.glowSecondary }}
            />
            {/* Subtle vignette fade into deep charcoal/black */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, transparent 35%, rgba(0, 0, 0, 0.45) 100%)',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <Suspense fallback={null}>
        <ScrollScene3D accentColor={ambientTheme?.scene3d || (isGlobalDark ? '#d4af37' : null)} />
      </Suspense>

      <ScrollProgressBar accentColor={ambientTheme?.accentBright || null} />
      <Navbar darkTheme={effectiveDarkTheme} />

      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          className="relative z-10 flex-1"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        >
          <Outlet />
        </motion.main>
      </AnimatePresence>

      <Footer darkTheme={effectiveDarkTheme} />
    </div>
  );
}
