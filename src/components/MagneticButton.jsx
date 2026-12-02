import { useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * MagneticButton — Crisp high-contrast editorial button with magnetic cursor pull
 * and subtle inner content parallax.
 */
export default function MagneticButton({
  children,
  className = '',
  variant = 'primary',
  onClick,
  id,
  disabled = false,
  type = 'button',
  style: externalStyle,
  ...rest
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 280, damping: 20 });
  const springY = useSpring(y, { stiffness: 280, damping: 20 });

  const innerX = useSpring(useMotionValue(0), { stiffness: 280, damping: 20 });
  const innerY = useSpring(useMotionValue(0), { stiffness: 280, damping: 20 });

  const handleMouseMove = (e) => {
    if (prefersReduced || disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    x.set(dx * 0.2);
    y.set(dy * 0.2);
    innerX.set(dx * 0.08);
    innerY.set(dy * 0.08);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
    innerX.set(0);
    innerY.set(0);
  };

  const baseStyles = `
    relative overflow-hidden font-medium tracking-[0.18em] uppercase
    transition-colors duration-200 inline-flex items-center justify-center gap-2
    focus-visible:outline-2 focus-visible:outline-[#111111] focus-visible:outline-offset-2
    disabled:opacity-40 disabled:cursor-not-allowed
  `;

  const variants = {
    primary: 'px-8 py-4 text-xs bg-[#111111] text-white hover:bg-[#2c2c2a]',
    secondary: 'px-8 py-4 text-xs bg-white text-[#111111] border border-[#111111] hover:bg-[#111111] hover:text-white',
    ghost: 'px-4 py-2 text-xs text-[#52524e] hover:text-[#111111]',
  };

  return (
    <motion.button
      ref={ref}
      id={id}
      type={type}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${className}`}
      style={prefersReduced ? externalStyle : { ...externalStyle, x: springX, y: springY }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      disabled={disabled}
      whileTap={prefersReduced || disabled ? {} : { scale: 0.98 }}
      {...rest}
    >
      <motion.span
        className="inline-flex items-center justify-center gap-2.5"
        style={prefersReduced ? {} : { x: innerX, y: innerY }}
      >
        {children}
      </motion.span>
    </motion.button>
  );
}
