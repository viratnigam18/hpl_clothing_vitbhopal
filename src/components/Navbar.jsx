import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useSoundStore } from '@/store/soundStore';
import { useThemeStore } from '@/store/themeStore';
import TeamWardrobe from './TeamWardrobe';

/**
 * Navbar — sticky minimal editorial header that transitions background on scroll,
 * adapts to dark mode on team jersey pages, and includes Sound toggle & mobile drawer.
 */
export default function Navbar({ darkTheme = null }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  const soundEnabled = useSoundStore((s) => s.soundEnabled);
  const toggleSound = useSoundStore((s) => s.toggleSound);
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const isDark = Boolean(darkTheme) || theme === 'dark';

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen]);

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/shop', label: 'Shop' },
    { to: '/track-order', label: 'Track Order' },
    { to: '/about', label: 'About' },
  ];

  const isActive = (path) => location.pathname === path;

  const headerStyle = isDark
    ? scrolled
      ? 'bg-[#09090b]/88 backdrop-blur-md border-b border-white/10 shadow-[0_4px_24px_rgba(0,0,0,0.45)]'
      : 'bg-[#09090b]/55 backdrop-blur-xs border-b border-white/5'
    : scrolled
      ? 'bg-[#faf9f6]/92 backdrop-blur-md border-b border-[#e5e4df] shadow-[0_1px_12px_rgba(0,0,0,0.03)]'
      : 'bg-[#faf9f6]/70 backdrop-blur-xs border-b border-transparent';

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-[100] h-16 transition-all duration-300 ${headerStyle}`}
      >
        <nav
          className="container-hpl h-full flex items-center justify-between gap-4"
          role="navigation"
          aria-label="Main navigation"
        >
          {/* Left: Brand */}
          <Link
            to="/"
            className="flex items-center gap-3 no-underline group"
            id="nav-logo"
          >
            <img
              src="/images/hpl_logo.png"
              alt="HPL Logo"
              className="h-8 w-auto object-contain"
              style={{ maxWidth: 36 }}
            />
            <span
              className={`font-heading text-xs sm:text-sm font-semibold tracking-[0.2em] uppercase transition-colors ${
                isDark ? 'text-white' : 'text-[#111111]'
              }`}
            >
              HPL Clothing
            </span>
          </Link>

          {/* Center: Desktop nav links */}
          <div className="hidden md:flex items-center gap-9">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                id={`nav-${link.label.toLowerCase()}`}
                className={`relative text-[11px] uppercase tracking-[0.18em] font-medium transition-colors duration-200 py-1 ${
                  isDark
                    ? isActive(link.to)
                      ? 'text-white'
                      : 'text-white/70 hover:text-white'
                    : isActive(link.to)
                      ? 'text-[#111111]'
                      : 'text-[#6c6c67] hover:text-[#111111]'
                }`}
              >
                {link.label}
                {isActive(link.to) && (
                  <motion.span
                    className={`absolute bottom-0 left-0 right-0 h-[1.5px] ${
                      isDark ? 'bg-white' : 'bg-[#111111]'
                    }`}
                    layoutId="nav-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
              </Link>
            ))}

            <button
              type="button"
              onClick={() => setWardrobeOpen(true)}
              id="nav-wardrobe"
              className={`text-[11px] uppercase tracking-[0.18em] font-medium transition-colors flex items-center gap-2 ${
                isDark
                  ? 'text-white/70 hover:text-white'
                  : 'text-[#6c6c67] hover:text-[#111111]'
              }`}
            >
              <span>Wardrobe</span>
              <span
                className={`text-[9px] uppercase tracking-[0.12em] px-1.5 py-0.5 border ${
                  isDark
                    ? 'border-white/15 bg-white/10 text-white/85'
                    : 'border-[#e5e4df] bg-white text-[#52524e]'
                }`}
              >
                Soon
              </span>
            </button>

            <a
              href="https://www.hplvitbhopal.site"
              target="_blank"
              rel="noopener noreferrer"
              id="nav-official-site"
              className={`text-[11px] uppercase tracking-[0.18em] font-medium transition-colors flex items-center gap-1 ${
                isDark
                  ? 'text-white/70 hover:text-white'
                  : 'text-[#6c6c67] hover:text-[#111111]'
              }`}
            >
              <span>HPL Site</span>
              <span className="text-[10px]">↗</span>
            </a>
          </div>

          {/* Right: Theme Toggle, Sound Toggle & Mobile Hamburger */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              id="nav-theme-toggle"
              aria-pressed={theme === 'dark'}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border transition-colors ${
                isDark
                  ? 'border-white/25 bg-white/12 hover:border-white/50 text-white'
                  : 'border-[#e5e4df] bg-white hover:border-[#111111] text-[#111111]'
              }`}
            >
              {theme === 'dark' ? (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="4" />
                  <line x1="12" y1="2" x2="12" y2="4" />
                  <line x1="12" y1="20" x2="12" y2="22" />
                  <line x1="4.93" y1="4.93" x2="6.34" y2="6.34" />
                  <line x1="17.66" y1="17.66" x2="19.07" y2="19.07" />
                  <line x1="2" y1="12" x2="4" y2="12" />
                  <line x1="20" y1="12" x2="22" y2="12" />
                  <line x1="4.93" y1="19.07" x2="6.34" y2="17.66" />
                  <line x1="17.66" y1="6.34" x2="19.07" y2="4.93" />
                </svg>
              ) : (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
              <span className="text-[10px] uppercase tracking-[0.14em] font-medium hidden md:inline">
                {theme === 'dark' ? 'Light' : 'Dark'}
              </span>
            </button>
            <button
              type="button"
              onClick={toggleSound}
              id="nav-sound-toggle"
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Mute mascot sound effects' : 'Enable mascot sound effects'}
              title={soundEnabled ? 'Sound On' : 'Sound Off'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 border transition-colors ${
                isDark
                  ? soundEnabled
                    ? 'border-white/25 bg-white/12 hover:border-white/50 text-white'
                    : 'border-white/12 bg-white/5 hover:border-white/35 text-white/55'
                  : soundEnabled
                    ? 'border-[#e5e4df] bg-white hover:border-[#111111] text-[#111111]'
                    : 'border-[#e5e4df] bg-[#f3f2ee] hover:border-[#111111] text-[#7a7a74]'
              }`}
            >
              {soundEnabled ? (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </svg>
              ) : (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </svg>
              )}
              <span className="text-[10px] uppercase tracking-[0.14em] font-medium hidden md:inline">
                {soundEnabled ? 'SFX' : 'Muted'}
              </span>
            </button>

            {/* Mobile hamburger */}
            <button
              type="button"
              className={`md:hidden w-9 h-9 border flex items-center justify-center transition-colors ${
                isDark
                  ? 'border-white/20 bg-white/10 text-white'
                  : 'border-[#e5e4df] bg-white text-[#111111]'
              }`}
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              id="nav-hamburger"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                {mobileOpen ? (
                  <>
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </>
                ) : (
                  <>
                    <line x1="3" y1="7" x2="21" y2="7" />
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="17" x2="21" y2="17" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[199] md:hidden">
            <motion.div
              className="fixed inset-0 bg-black/45 backdrop-blur-xs"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Mobile menu"
              className={`fixed top-0 right-0 bottom-0 w-72 border-l z-[200] flex flex-col justify-between p-6 pt-5 ${
                isDark
                  ? 'bg-[#0b0b0e] border-white/12 text-white'
                  : 'bg-[#faf9f6] border-[#e5e4df] text-[#111111]'
              }`}
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            >
              <div>
                <div
                  className={`flex items-center justify-between pb-4 mb-2 border-b ${
                    isDark ? 'border-white/12' : 'border-[#e5e4df]'
                  }`}
                >
                  <span
                    className={`text-[10px] uppercase tracking-[0.2em] font-medium ${
                      isDark ? 'text-white/50' : 'text-[#8a8a84]'
                    }`}
                  >
                    Menu
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className={`w-9 h-9 border flex items-center justify-center ${
                      isDark
                        ? 'border-white/15 bg-white/10 text-white'
                        : 'border-[#e5e4df] bg-white text-[#111111]'
                    }`}
                    aria-label="Close mobile menu"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>

                <div
                  className={`flex flex-col divide-y ${
                    isDark ? 'divide-white/10' : 'divide-[#e5e4df]'
                  }`}
                >
                  {navLinks.map((link) => (
                    <Link
                      key={link.to}
                      to={link.to}
                      className={`py-4 text-sm uppercase tracking-[0.18em] font-medium flex items-center justify-between ${
                        isDark
                          ? isActive(link.to)
                            ? 'text-white'
                            : 'text-white/65'
                          : isActive(link.to)
                            ? 'text-[#111111]'
                            : 'text-[#6c6c67]'
                      }`}
                      onClick={() => setMobileOpen(false)}
                    >
                      <span>{link.label}</span>
                      {isActive(link.to) && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isDark ? 'bg-white' : 'bg-[#111111]'
                          }`}
                        />
                      )}
                    </Link>
                  ))}

                  <button
                    type="button"
                    className={`py-4 text-sm uppercase tracking-[0.18em] font-medium text-left flex items-center justify-between ${
                      isDark
                        ? 'text-white/65 hover:text-white'
                        : 'text-[#6c6c67] hover:text-[#111111]'
                    }`}
                    onClick={() => {
                      setMobileOpen(false);
                      setWardrobeOpen(true);
                    }}
                  >
                    <span>Wardrobe</span>
                    <span
                      className={`text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 border ${
                        isDark
                          ? 'border-white/15 bg-white/10 text-white/80'
                          : 'border-[#e5e4df] bg-white text-[#52524e]'
                      }`}
                    >
                      Soon
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`py-4 text-sm uppercase tracking-[0.18em] font-medium text-left flex items-center justify-between ${
                      isDark ? 'text-white' : 'text-[#111111]'
                    }`}
                    onClick={toggleSound}
                  >
                    <span>Mascot Sound</span>
                    <span
                      className={`text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 border ${
                        isDark
                          ? soundEnabled
                            ? 'border-white bg-white text-[#0a0a0a]'
                            : 'border-white/20 bg-white/5 text-white/60'
                          : soundEnabled
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-[#e5e4df] bg-white text-[#7a7a74]'
                      }`}
                    >
                      {soundEnabled ? 'On' : 'Off'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`py-4 text-sm uppercase tracking-[0.18em] font-medium text-left flex items-center justify-between ${
                      isDark ? 'text-white' : 'text-[#111111]'
                    }`}
                    onClick={toggleTheme}
                  >
                    <span>Appearance</span>
                    <span
                      className={`text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 border ${
                        isDark
                          ? 'border-white bg-white text-[#0a0a0a]'
                          : 'border-[#111111] bg-[#111111] text-white'
                      }`}
                    >
                      {theme === 'dark' ? 'Dark' : 'Light'}
                    </span>
                  </button>
                </div>
              </div>

              <div
                className={`pt-6 border-t space-y-3 ${
                  isDark ? 'border-white/12' : 'border-[#e5e4df]'
                }`}
              >
                <a
                  href="https://www.hplvitbhopal.site"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full py-3 border text-xs uppercase tracking-[0.16em] font-medium flex items-center justify-center gap-2 transition-colors ${
                    isDark
                      ? 'border-white/40 text-white hover:bg-white hover:text-[#0a0a0a]'
                      : 'border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-white'
                  }`}
                  onClick={() => setMobileOpen(false)}
                >
                  <span>HPL Official Site</span>
                  <span>↗</span>
                </a>
                <p
                  className={`text-[10px] uppercase tracking-[0.16em] text-center ${
                    isDark ? 'text-white/45' : 'text-[#8a8a84]'
                  }`}
                >
                  VIT Bhopal · Official Store
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Spacer for fixed nav */}
      <div className="h-16" />

      {/* Team Wardrobe Modal */}
      <TeamWardrobe isOpen={wardrobeOpen} onClose={() => setWardrobeOpen(false)} />
    </>
  );
}
