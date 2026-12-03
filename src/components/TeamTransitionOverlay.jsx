import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTransitionStore, TEAM_TRANSITION_THEMES } from '@/store/transitionStore';
import { useSoundStore } from '@/store/soundStore';
import { playMascotSound } from '@/lib/mascotAudio';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import TeamMascotEmblem from './TeamMascotEmblem';

/**
 * Team-specific background motion effects (shockwave, slash, streak, sweep, claws, pounce, flash).
 */
function TeamSignatureEffect({ theme }) {
  const { effect, primary, bright } = theme;

  if (effect === 'shockwave') {
    // Arkavati Lions: bold shockwave / concentric gold pulse rings
    return (
      <>
        {[0, 0.14, 0.28].map((delay, idx) => (
          <motion.div
            key={idx}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 pointer-events-none"
            style={{ borderColor: idx === 0 ? bright : primary, width: 140, height: 140 }}
            initial={{ scale: 0.4, opacity: 0.9 }}
            animate={{ scale: 5.5, opacity: 0 }}
            transition={{ duration: 0.85, delay, ease: [0.16, 1, 0.3, 1] }}
          />
        ))}
      </>
    );
  }

  if (effect === 'slash') {
    // Kabini Lynx: sharp diagonal slash + purple glow reveal
    return (
      <>
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle at center, ${primary}40 0%, transparent 60%)`,
          }}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: [0, 1, 0.4], scale: 1.3 }}
          transition={{ duration: 0.7 }}
        />
        <motion.div
          className="absolute left-[-20%] top-1/2 w-[140%] h-[3px] -rotate-18 pointer-events-none"
          style={{
            background: `linear-gradient(90deg, transparent, ${bright}, #ffffff, ${primary}, transparent)`,
            boxShadow: `0 0 28px ${bright}`,
          }}
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: [0, 1.05, 1], opacity: [0, 1, 0] }}
          transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.div
          className="absolute left-[-20%] top-[46%] w-[140%] h-[2px] rotate-12 pointer-events-none"
          style={{
            background: `linear-gradient(90deg, transparent, ${primary}, ${bright}, transparent)`,
            boxShadow: `0 0 20px ${primary}`,
          }}
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: [0, 1.05, 1], opacity: [0, 0.95, 0] }}
          transition={{ duration: 0.62, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        />
      </>
    );
  }

  if (effect === 'streak') {
    // Ken Cheetahs: high-speed red streak / blur lines
    return (
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[18, 34, 50, 66, 82].map((top, idx) => (
          <motion.div
            key={top}
            className="absolute h-[2px] w-2/3"
            style={{
              top: `${top}%`,
              background: `linear-gradient(90deg, transparent, ${idx % 2 === 0 ? bright : primary}, transparent)`,
              boxShadow: `0 0 18px ${primary}`,
            }}
            initial={{ x: '-110%', opacity: 0 }}
            animate={{ x: '220%', opacity: [0, 1, 0] }}
            transition={{ duration: 0.55, delay: idx * 0.055, ease: [0.22, 1, 0.36, 1] }}
          />
        ))}
      </div>
    );
  }

  if (effect === 'sweep') {
    // Shimsha Panthers: stealth shadow sweep with glowing cyan edge
    return (
      <motion.div
        className="absolute inset-y-0 w-full pointer-events-none"
        style={{
          background: `linear-gradient(90deg, transparent 0%, rgba(6,182,212,0.16) 82%, ${bright} 99%, transparent 100%)`,
          borderRight: `2px solid ${bright}`,
        }}
        initial={{ x: '-100%' }}
        animate={{ x: ['-100%', '0%', '100%'] }}
        transition={{ duration: 0.88, ease: [0.76, 0, 0.24, 1] }}
      />
    );
  }

  if (effect === 'claws') {
    // Tons Tigers: fierce triple claw-mark wipe
    return (
      <svg
        viewBox="0 0 1000 600"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none"
        aria-hidden="true"
      >
        {[
          'M140 520 Q480 280 860 80',
          'M200 560 Q520 310 900 120',
          'M260 580 Q560 340 940 160',
        ].map((d, idx) => (
          <motion.path
            key={d}
            d={d}
            fill="none"
            stroke={idx === 1 ? bright : primary}
            strokeWidth={idx === 1 ? 7 : 5}
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: [0, 1, 0.25] }}
            transition={{ duration: 0.55, delay: idx * 0.07, ease: [0.16, 1, 0.3, 1] }}
          />
        ))}
      </svg>
    );
  }

  if (effect === 'pounce') {
    // Orsang Leopards: dynamic pounce / zoom burst
    return (
      <>
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle at center, ${primary}38 0%, transparent 65%)`,
          }}
          initial={{ scale: 0.3, opacity: 0 }}
          animate={{ scale: 1.6, opacity: [0, 1, 0.3] }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
        />
        <motion.div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 border pointer-events-none"
          style={{ borderColor: bright }}
          initial={{ scale: 0.4, rotate: -18, opacity: 0.9 }}
          animate={{ scale: 3.2, rotate: 0, opacity: 0 }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        />
      </>
    );
  }

  // Harangi Jaguars: crisp emerald flash + geometric split reveal
  return (
    <>
      <motion.div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at center, ${bright}45 0%, ${primary}12 45%, transparent 72%)`,
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0.2] }}
        transition={{ duration: 0.68, ease: 'easeOut' }}
      />
      <motion.div
        className="absolute inset-y-0 left-1/2 w-px pointer-events-none"
        style={{ backgroundColor: bright, boxShadow: `0 0 24px ${bright}` }}
        initial={{ scaleY: 0, opacity: 0 }}
        animate={{ scaleY: [0, 1, 1], opacity: [0, 1, 0] }}
        transition={{ duration: 0.65 }}
      />
    </>
  );
}

/**
 * Full-screen team-themed mascot transition overlay when clicking any jersey card.
 * Navigates at peak coverage (~680ms) so browser Back history stays clean and native.
 */
export default function TeamTransitionOverlay() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const activeTransition = useTransitionStore((s) => s.activeTransition);
  const clearTransition = useTransitionStore((s) => s.clearTransition);

  const [exiting, setExiting] = useState(false);
  const navigateRef = useRef(navigate);
  const clearRef = useRef(clearTransition);
  const navigatedIdRef = useRef(null);

  navigateRef.current = navigate;
  clearRef.current = clearTransition;

  useEffect(() => {
    if (!activeTransition) {
      setExiting(false);
      return;
    }

    const { id, slug, teamSlug } = activeTransition;
    setExiting(false);

    if (useSoundStore.getState().soundEnabled) {
      playMascotSound(teamSlug, true);
    }

    const navDelay = prefersReduced ? 160 : 680;
    const exitDelay = prefersReduced ? 220 : 740;
    const clearDelay = prefersReduced ? 380 : 1060;

    const navTimer = setTimeout(() => {
      if (navigatedIdRef.current !== id) {
        navigatedIdRef.current = id;
        navigateRef.current(`/products/${slug}`);
      }
    }, navDelay);

    const exitTimer = setTimeout(() => {
      setExiting(true);
    }, exitDelay);

    const clearTimer = setTimeout(() => {
      clearRef.current();
    }, clearDelay);

    return () => {
      clearTimeout(navTimer);
      clearTimeout(exitTimer);
      clearTimeout(clearTimer);
    };
  }, [activeTransition, prefersReduced]);

  const theme = activeTransition
    ? TEAM_TRANSITION_THEMES[activeTransition.teamSlug] || TEAM_TRANSITION_THEMES['arkavati-lions']
    : null;

  const isPounce = theme?.effect === 'pounce';

  return (
    <AnimatePresence>
      {activeTransition && theme && (
        <motion.div
          key={activeTransition.id}
          aria-hidden="true"
          className="fixed inset-0 z-[8500] flex items-center justify-center overflow-hidden select-none pointer-events-auto"
          style={{ backgroundColor: theme.bg }}
          initial={{ opacity: 0 }}
          animate={{ opacity: exiting ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: exiting ? 0.3 : 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Ambient radial glow */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background: `radial-gradient(circle at center, ${theme.glow} 0%, transparent 62%)`,
            }}
          />

          {/* Team-specific signature motion effect */}
          {!prefersReduced && <TeamSignatureEffect theme={theme} />}

          {/* Center Mascot & Team Title */}
          <motion.div
            className="relative z-10 flex flex-col items-center text-center px-6"
            initial={
              prefersReduced
                ? { opacity: 0 }
                : isPounce
                  ? { scale: 0.55, opacity: 0, y: 24 }
                  : { scale: 0.84, opacity: 0, y: 14 }
            }
            animate={
              exiting
                ? { scale: 1.06, opacity: 0 }
                : { scale: 1, opacity: 1, y: 0 }
            }
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          >
            <div
              className="p-5 mb-5 border flex items-center justify-center"
              style={{
                borderColor: `${theme.primary}55`,
                backgroundColor: `${theme.primary}12`,
                boxShadow: `0 0 42px ${theme.glow}`,
              }}
            >
              <TeamMascotEmblem
                teamSlug={activeTransition.teamSlug}
                color={theme.bright}
                className="w-24 h-24 sm:w-28 sm:h-28"
              />
            </div>

            <p
              className="text-[10px] uppercase tracking-[0.28em] font-medium mb-2"
              style={{ color: theme.bright }}
            >
              {theme.tagline}
            </p>

            <h2 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white">
              {activeTransition.teamName}
            </h2>

            <div
              className="mt-4 h-[1.5px] w-16"
              style={{ backgroundColor: theme.primary }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
