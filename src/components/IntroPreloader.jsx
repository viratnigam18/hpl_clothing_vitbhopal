import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * IntroPreloader — Minimal HPL logo intro on a sleek deep dark backdrop (#0a0a0a).
 * Fades in cleanly, then enlarges while fading out to reveal the website underneath.
 * Plays on every full load/reload without storage caching.
 */
export default function IntroPreloader({ onRevealStart, onComplete }) {
  const prefersReduced = useReducedMotion();
  const [phase, setPhase] = useState('in'); // 'in' | 'out' | 'done'

  const revealStartRef = useRef(onRevealStart);
  const completeRef = useRef(onComplete);
  revealStartRef.current = onRevealStart;
  completeRef.current = onComplete;

  useEffect(() => {
    if (phase === 'done') return;

    const prevOverflow = document.body.style.overflow;
    if (phase === 'in') {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = prevOverflow || '';
    }

    return () => {
      document.body.style.overflow = prevOverflow || '';
    };
  }, [phase]);

  useEffect(() => {
    const outDelay = prefersReduced ? 220 : 920;
    const doneDelay = prefersReduced ? 560 : 1740;

    const outTimer = setTimeout(() => {
      setPhase('out');
      revealStartRef.current?.();
    }, outDelay);

    const doneTimer = setTimeout(() => {
      setPhase('done');
      completeRef.current?.();
    }, doneDelay);

    return () => {
      clearTimeout(outTimer);
      clearTimeout(doneTimer);
    };
  }, [prefersReduced]);

  if (phase === 'done') return null;

  const isExiting = phase === 'out';

  return (
    <motion.div
      role="status"
      aria-label="Loading HPL Clothing"
      className={`fixed inset-0 z-[9000] flex items-center justify-center bg-[#0a0a0a] select-none ${
        isExiting ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
      initial={{ opacity: 1 }}
      animate={{ opacity: isExiting ? 0 : 1 }}
      transition={{
        duration: prefersReduced ? 0.3 : 0.78,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {/* Subtle warm ambient glow behind the HPL logo */}
      <motion.div
        aria-hidden="true"
        className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(212, 175, 55, 0.22) 0%, rgba(212, 175, 55, 0.06) 45%, transparent 72%)',
        }}
        initial={{ opacity: 0, scale: 0.75 }}
        animate={
          isExiting
            ? { opacity: 0, scale: 1.5 }
            : { opacity: 1, scale: 1 }
        }
        transition={{ duration: isExiting ? 0.72 : 0.6, ease: [0.16, 1, 0.3, 1] }}
      />

      <motion.img
        src="/images/hpl_logo.png"
        alt="HPL Logo"
        draggable={false}
        style={{
          filter: 'drop-shadow(0 0 24px rgba(212, 175, 55, 0.28))',
        }}
        className="relative z-10 w-28 h-28 sm:w-36 sm:h-36 object-contain will-change-transform"
        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.84 }}
        animate={
          isExiting
            ? prefersReduced
              ? { opacity: 0 }
              : { opacity: 0, scale: 1.8 }
            : { opacity: 1, scale: 1 }
        }
        transition={{
          duration: isExiting
            ? prefersReduced
              ? 0.28
              : 0.78
            : prefersReduced
              ? 0.2
              : 0.54,
          ease: [0.16, 1, 0.3, 1],
        }}
      />
    </motion.div>
  );
}
