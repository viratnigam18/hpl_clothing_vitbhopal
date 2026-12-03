import { useState } from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { DEFAULT_JERSEY_STYLE, formatPrice } from '@/data/mockData';
import { useCartStore } from '@/store/cartStore';
import { useTransitionStore } from '@/store/transitionStore';

/**
 * ProductCard — Minimal editorial garment card with staggered scroll reveal,
 * smooth image zoom, front/back crossfade, elevation lift, and tactile quick-add.
 */
export default function ProductCard({
  product,
  index = 0,
  onQuickView,
  className = '',
  dark = false,
}) {
  const prefersReduced = useReducedMotion();
  const addItem = useCartStore((s) => s.addItem);
  const triggerTransition = useTransitionStore((s) => s.triggerTransition);

  const [addedFeedback, setAddedFeedback] = useState(false);
  const [showBackOnMobile, setShowBackOnMobile] = useState(false);

  const teamColor = product.team?.color_hex || '#111111';
  const frontImage =
    product.images?.[0]?.url ||
    `https://placehold.co/600x800/f2f1ec/111111?text=${encodeURIComponent(product.name)}`;
  const backImage = product.images?.[1]?.url;

  const handleQuickAdd = (e, size = 'L') => {
    e.stopPropagation();
    addItem(product, DEFAULT_JERSEY_STYLE, size, 1, false);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1400);
  };

  const handleQuickView = (e) => {
    e.stopPropagation();
    if (onQuickView) {
      onQuickView(product);
    } else {
      triggerTransition(product);
    }
  };

  return (
    <motion.article
      layout="position"
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{
        duration: 0.55,
        delay: Math.min((index % 4) * 0.06, 0.18),
        ease: [0.16, 1, 0.3, 1],
      }}
      whileHover={prefersReduced ? {} : { y: -5 }}
      className={`group flex flex-col cursor-pointer will-change-transform ${className}`}
      onClick={() => triggerTransition(product)}
    >
      {/* Image Frame */}
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden border transition-all duration-300 ${
          dark
            ? 'bg-black/45 border-white/12 group-hover:border-white/35 group-hover:shadow-[0_22px_44px_-18px_rgba(0,0,0,0.75)]'
            : 'bg-[#f2f1ec] border-[#e5e4df] group-hover:border-[#cfcec7] group-hover:shadow-[0_22px_44px_-18px_rgba(17,17,17,0.16)]'
        }`}
      >
        {/* Front */}
        <img
          src={frontImage}
          alt={`${product.name} Front`}
          loading="lazy"
          className={`w-full h-full object-cover transition-all duration-700 ease-out ${
            showBackOnMobile
              ? 'opacity-0 scale-105'
              : backImage
                ? 'group-hover:opacity-0 group-hover:scale-105'
                : 'group-hover:scale-105'
          }`}
        />

        {/* Back on hover or toggle */}
        {backImage && (
          <img
            src={backImage}
            alt={`${product.name} Back`}
            loading="lazy"
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${
              showBackOnMobile
                ? 'opacity-100 scale-105'
                : 'opacity-0 group-hover:opacity-100 group-hover:scale-105'
            }`}
          />
        )}

        {/* Top Row: Team Accent Dot */}
        <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none z-10">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/92 backdrop-blur-xs border border-[#e5e4df] text-[10px] uppercase tracking-[0.14em] font-medium text-[#111111]">
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: teamColor }}
            />
            {product.team?.name || 'HPL'}
          </span>

          {backImage && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowBackOnMobile((v) => !v);
              }}
              className="pointer-events-auto sm:hidden px-2 py-1 bg-white/92 border border-[#e5e4df] text-[9px] uppercase tracking-[0.14em] font-medium text-[#111111]"
            >
              {showBackOnMobile ? 'Front' : 'Back'}
            </button>
          )}
        </div>

        {/* Desktop Hover Overlay: Quick Add & Quick View */}
        <div
          className="hidden sm:flex absolute inset-x-3 bottom-3 z-20 flex-col gap-1.5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 ease-out"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="grid grid-cols-2 gap-1.5 bg-white/95 backdrop-blur-md p-1.5 border border-[#e5e4df] shadow-lg">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={(e) => handleQuickAdd(e, 'L')}
              className="py-2 px-2 bg-[#111111] text-white text-[10px] uppercase tracking-[0.14em] font-medium hover:bg-[#2c2c2a] transition-colors"
            >
              {addedFeedback ? 'Added ✓' : '+ Quick Add'}
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleQuickView}
              className="py-2 px-2 bg-white text-[#111111] border border-[#e5e4df] text-[10px] uppercase tracking-[0.14em] font-medium hover:border-[#111111] transition-colors"
            >
              Quick View
            </motion.button>
          </div>
        </div>
      </div>

      {/* Product Metadata */}
      <div className="pt-3.5 pb-1 space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <h3
            className={`text-sm font-medium group-hover:underline underline-offset-4 truncate ${
              dark ? 'text-white' : 'text-[#111111]'
            }`}
          >
            {product.name}
          </h3>
          <span
            className={`text-sm font-medium whitespace-nowrap ${
              dark ? 'text-white' : 'text-[#111111]'
            }`}
          >
            {formatPrice(product.price)}
          </span>
        </div>

        <div
          className={`flex items-center justify-between text-[11px] ${
            dark ? 'text-white/55' : 'text-[#8a8a84]'
          }`}
        >
          <span>Round Neck · S–3XL</span>
          <div className="flex sm:hidden items-center gap-3">
            <button
              type="button"
              onClick={(e) => handleQuickAdd(e, 'L')}
              className={`text-[10px] uppercase tracking-[0.14em] font-medium underline underline-offset-4 ${
                dark ? 'text-white' : 'text-[#111111]'
              }`}
            >
              {addedFeedback ? 'Added ✓' : '+ Add'}
            </button>
            {onQuickView && (
              <button
                type="button"
                onClick={handleQuickView}
                className={`text-[10px] uppercase tracking-[0.14em] font-medium ${
                  dark ? 'text-white/75' : 'text-[#52524e]'
                }`}
              >
                View
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
