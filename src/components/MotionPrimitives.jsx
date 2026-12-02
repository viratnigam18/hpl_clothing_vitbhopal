import { useRef } from 'react';
import { motion, useInView, useScroll, useSpring, useTransform } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Top hairline scroll progress bar synced smoothly to page scroll.
 */
export function ScrollProgressBar({ accentColor = null }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] origin-left z-[120] pointer-events-none transition-colors duration-300"
      style={{
        scaleX,
        backgroundColor: accentColor || '#111111',
      }}
    />
  );
}

/**
 * Apple/Linear-inspired scroll-scrubbed parallax & scale reveal container.
 */
export function ParallaxBlock({
  children,
  className = '',
  offsetY = 28,
  scaleRange = [0.97, 1],
}) {
  const ref = useRef(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 0.5, 1], [offsetY, 0, -offsetY]);
  const scale = useTransform(scrollYProgress, [0, 0.3, 1], [scaleRange[0], scaleRange[1], 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.12, 1], [0.7, 1, 1]);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      style={{ y, scale, opacity }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * Masked editorial headline reveal triggered by the non-transformed wrapper.
 */
export function EditorialHeading({ children, className = '', delay = 0 }) {
  const ref = useRef(null);
  const prefersReduced = useReducedMotion();
  const isInView = useInView(ref, { once: true, amount: 'some' });

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref} className="overflow-hidden">
      <motion.div
        className={className}
        initial={{ y: 32, opacity: 0 }}
        animate={isInView ? { y: 0, opacity: 1 } : { y: 32, opacity: 0 }}
        transition={{
          duration: 0.65,
          delay,
          ease: [0.16, 1, 0.3, 1],
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}
