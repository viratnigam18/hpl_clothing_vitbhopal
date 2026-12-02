import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * IntroPreloader — Minimal HPL logo intro that fades in, then smoothly scales up
 * while fading out to reveal the website underneath. Plays on every load/reload.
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
      className={`fixed inset-0 z-[9000] flex items-center justify-center bg-[#faf9f6] select-none ${
        isExiting ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
      initial={{ opacity: 1 }}
      animate={{ opacity: isExiting ? 0 : 1 }}
      transition={{
        duration: prefersReduced ? 0.3 : 0.78,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      <motion.img
        src="/images/hpl_logo.png"
        alt="HPL Logo"
        draggable={false}
        className="w-28 h-28 sm:w-36 sm:h-36 object-contain will-change-transform"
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
