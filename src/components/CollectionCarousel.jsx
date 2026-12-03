import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { DEFAULT_JERSEY_STYLE, formatPrice } from '@/data/mockData';
import { useCartStore } from '@/store/cartStore';
import { useTransitionStore } from '@/store/transitionStore';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * CollectionCarousel — Infinite left-to-right horizontal slideshow with smooth
 * center-focus scale/shadow pop-out, pause on hover, arrow navigation, and pointer drag/swipe.
 */
export default function CollectionCarousel({ products = [], onQuickView }) {
  const navigate = useNavigate();
  const addItem = useCartStore((s) => s.addItem);
  const triggerTransition = useTransitionStore((s) => s.triggerTransition);
  const prefersReduced = useReducedMotion();

  const viewportRef = useRef(null);
  const itemRefs = useRef([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [addedSlug, setAddedSlug] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  // Double the products array (14 slots) so wrap-around occurs well outside the viewport
  const slots = useMemo(() => {
    if (!products.length) return [];
    return [...products, ...products];
  }, [products]);

  const stateRef = useRef({
    currentOffset: 0,
    targetOffset: 0,
    step: 318,
    cardWidth: 290,
    isHovering: false,
    isDragging: false,
    inView: true,
    manualPauseUntil: 0,
    dragStartX: 0,
    dragStartOffset: 0,
    dragDistance: 0,
    suppressClickUntil: 0,
    lastActiveIdx: 0,
  });

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !slots.length) return;

    const updateMetrics = () => {
      const vw = viewport.clientWidth || window.innerWidth;
      const cardW = vw < 640 ? 240 : vw < 1024 ? 268 : 292;
      const gap = vw < 640 ? 18 : 28;
      stateRef.current.cardWidth = cardW;
      stateRef.current.step = cardW + gap;
      itemRefs.current.forEach((el) => {
        if (el) el.style.width = `${cardW}px`;
      });
    };

    updateMetrics();

    const resizeObserver = new ResizeObserver(updateMetrics);
    resizeObserver.observe(viewport);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        stateRef.current.inView = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.05 }
    );
    intersectionObserver.observe(viewport);

    let frameId = null;
    let lastTime = performance.now();

    const applyLayout = (now) => {
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      const s = stateRef.current;
      const count = slots.length;
      const totalWidth = count * s.step;

      // Auto-advance left-to-right when idle and visible
      if (
        !prefersReduced &&
        s.inView &&
        !s.isHovering &&
        !s.isDragging &&
        now > s.manualPauseUntil &&
        document.visibilityState === 'visible'
      ) {
        s.targetOffset += 54 * dt;
      }

      // Smooth spring-like damping toward targetOffset
      const ease = s.isDragging ? 0.35 : 0.11;
      s.currentOffset += (s.targetOffset - s.currentOffset) * ease;

      let closestSlot = 0;
      let closestDist = Infinity;

      for (let i = 0; i < count; i++) {
        const el = itemRefs.current[i];
        if (!el) continue;

        const rawX = -i * s.step + s.currentOffset;
        let x = ((rawX % totalWidth) + totalWidth) % totalWidth;
        if (x >= totalWidth / 2) x -= totalWidth;

        const absDist = Math.abs(x);
        if (absDist < closestDist) {
          closestDist = absDist;
          closestSlot = i;
        }

        const norm = Math.min(1, absDist / (s.step * 1.4));
        const focus = 0.5 * (1 + Math.cos(norm * Math.PI)); // 1 at center, 0 at sides

        const scale = 0.86 + focus * 0.2;
        const opacity = 0.52 + focus * 0.48;
        const yLift = (1 - focus) * 16;
        const zIndex = Math.round(10 + focus * 20);

        el.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), ${yLift.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(zIndex);

        if (focus > 0.78) {
          el.dataset.centered = 'true';
        } else {
          delete el.dataset.centered;
        }
      }

      const logicalIndex = closestSlot % products.length;
      if (logicalIndex !== s.lastActiveIdx) {
        s.lastActiveIdx = logicalIndex;
        setActiveIndex(logicalIndex);
      }

      frameId = window.requestAnimationFrame(applyLayout);
    };

    frameId = window.requestAnimationFrame(applyLayout);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
    };
  }, [slots, products.length, prefersReduced]);

  if (!products.length) return null;

  const stepCarousel = (dir) => {
    const s = stateRef.current;
    // dir = +1 advances forward (01 -> 02 -> 03) left-to-right; -1 steps back (03 -> 02 -> 01)
    s.targetOffset = Math.round((s.targetOffset + dir * s.step) / s.step) * s.step;
    s.manualPauseUntil = performance.now() + 2800;
  };

  const jumpToProduct = (index) => {
    const s = stateRef.current;
    const n = products.length;
    const currentLogical =
      ((Math.round(s.targetOffset / s.step) % n) + n) % n;
    let delta = index - currentLogical;
    if (delta > n / 2) delta -= n;
    if (delta < -n / 2) delta += n;
    s.targetOffset = Math.round((s.targetOffset + delta * s.step) / s.step) * s.step;
    s.manualPauseUntil = performance.now() + 2800;
  };

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    const s = stateRef.current;
    s.isDragging = true;
    s.dragStartX = e.clientX;
    s.dragStartOffset = s.targetOffset;
    s.dragDistance = 0;
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    const s = stateRef.current;
    if (!s.isDragging) return;
    const dx = e.clientX - s.dragStartX;
    s.dragDistance = Math.max(s.dragDistance, Math.abs(dx));
    s.targetOffset = s.dragStartOffset + dx;
  };

  const handlePointerEnd = () => {
    const s = stateRef.current;
    if (!s.isDragging) return;
    s.isDragging = false;
    setIsDragging(false);

    if (s.dragDistance > 6) {
      s.suppressClickUntil = performance.now() + 120;
      s.targetOffset = Math.round(s.targetOffset / s.step) * s.step;
      s.manualPauseUntil = performance.now() + 2400;
    }
  };

  const handleCardClick = (product) => {
    if (performance.now() < stateRef.current.suppressClickUntil) return;
    triggerTransition(product);
  };

  const handleQuickAdd = (e, product) => {
    e.stopPropagation();
    addItem(product, DEFAULT_JERSEY_STYLE, 'L', 1, false);
    setAddedSlug(product.slug);
    setTimeout(() => setAddedSlug(null), 1400);
  };

  const activeProduct = products[activeIndex] || products[0];

  return (
    <div className="space-y-8">
      {/* Carousel Stage */}
      <div
        ref={viewportRef}
        onMouseEnter={() => {
          stateRef.current.isHovering = true;
        }}
        onMouseLeave={() => {
          stateRef.current.isHovering = false;
          handlePointerEnd();
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={`relative w-full h-[460px] sm:h-[510px] lg:h-[540px] overflow-hidden select-none touch-pan-y ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        aria-roledescription="carousel"
        aria-label="Official Collection Showcase"
      >
        {/* Subtle edge fade masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-24 z-40 bg-gradient-to-r from-[#faf9f6] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-24 z-40 bg-gradient-to-l from-[#faf9f6] to-transparent"
        />

        {/* Track */}
        <div className="relative w-full h-full flex items-center">
          {slots.map((product, idx) => {
            const teamColor = product.team?.color_hex || '#111111';
            const frontImage =
              product.images?.[0]?.url ||
              `https://placehold.co/600x800/f2f1ec/111111?text=${encodeURIComponent(product.name)}`;
            const backImage = product.images?.[1]?.url;
            const isAdded = addedSlug === product.slug;

            return (
              <article
                key={`${product.id}-slot-${idx}`}
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                onClick={() => handleCardClick(product)}
                style={{ left: '50%', top: '36px' }}
                className="group absolute origin-center cursor-pointer will-change-transform [&[data-centered='true']_.carousel-frame]:shadow-[0_28px_56px_-18px_rgba(17,17,17,0.28)] [&[data-centered='true']_.carousel-frame]:border-[#111111]/35"
              >
                {/* Image Frame */}
                <div className="carousel-frame relative aspect-[3/4] w-full overflow-hidden bg-[#f2f1ec] border border-[#e5e4df] transition-shadow duration-300">
                  <img
                    src={frontImage}
                    alt={`${product.name} Front`}
                    draggable={false}
                    className={`w-full h-full object-cover transition-all duration-700 ease-out ${
                      backImage
                        ? 'group-hover:opacity-0 group-hover:scale-105'
                        : 'group-hover:scale-105'
                    }`}
                  />
                  {backImage && (
                    <img
                      src={backImage}
                      alt={`${product.name} Back`}
                      draggable={false}
                      className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700 ease-out"
                    />
                  )}

                  {/* Top Team Tag */}
                  <div className="absolute top-3 left-3 pointer-events-none z-10">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white/92 backdrop-blur-xs border border-[#e5e4df] text-[10px] uppercase tracking-[0.14em] font-medium text-[#111111]">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: teamColor }}
                      />
                      {product.team?.name || 'HPL'}
                    </span>
                  </div>

                  {/* Hover Action Bar */}
                  <div
                    className="hidden sm:flex absolute inset-x-3 bottom-3 z-20 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300 ease-out"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="w-full grid grid-cols-2 gap-1.5 bg-white/95 backdrop-blur-md p-1.5 border border-[#e5e4df] shadow-lg">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={(e) => handleQuickAdd(e, product)}
                        className="py-2 px-2 bg-[#111111] text-white text-[10px] uppercase tracking-[0.14em] font-medium hover:bg-[#2c2c2a] transition-colors"
                      >
                        {isAdded ? 'Added ✓' : '+ Quick Add'}
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onQuickView) {
                            onQuickView(product);
                          } else {
                            navigate(`/products/${product.slug}`);
                          }
                        }}
                        className="py-2 px-2 bg-white text-[#111111] border border-[#e5e4df] text-[10px] uppercase tracking-[0.14em] font-medium hover:border-[#111111] transition-colors"
                      >
                        Quick View
                      </motion.button>
                    </div>
                  </div>
                </div>

                {/* Metadata */}
                <div className="pt-3.5 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-medium text-[#111111] group-hover:underline underline-offset-4 truncate">
                      {product.name}
                    </h3>
                    <span className="text-sm font-medium text-[#111111] whitespace-nowrap">
                      {formatPrice(product.price)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8a8a84]">
                    Round Neck · S–3XL
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Left / Right Controls */}
        <button
          type="button"
          onClick={() => stepCarousel(-1)}
          aria-label="Previous jersey"
          className="absolute left-3 sm:left-6 top-[44%] -translate-y-1/2 z-50 w-10 h-10 sm:w-11 sm:h-11 bg-white/95 border border-[#e5e4df] hover:border-[#111111] text-[#111111] flex items-center justify-center shadow-sm transition-colors active:scale-95"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => stepCarousel(1)}
          aria-label="Next jersey"
          className="absolute right-3 sm:right-6 top-[44%] -translate-y-1/2 z-50 w-10 h-10 sm:w-11 sm:h-11 bg-white/95 border border-[#e5e4df] hover:border-[#111111] text-[#111111] flex items-center justify-center shadow-sm transition-colors active:scale-95"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      {/* Carousel Footer: Active House Caption + Dots */}
      <div className="container-hpl flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-3 text-xs">
          <span className="font-mono text-[11px] text-[#8a8a84]">
            0{activeIndex + 1} / 0{products.length}
          </span>
          <span className="w-4 h-px bg-[#cfcec7]" />
          <span className="font-medium text-[#111111]">
            {activeProduct?.name}
          </span>
          <span className="text-[#8a8a84] hidden sm:inline">
            · {formatPrice(activeProduct?.price || 45000)}
          </span>
        </div>

        <div className="flex items-center gap-2" role="tablist" aria-label="Select jersey slide">
          {products.map((p, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show ${p.name}`}
                onClick={() => jumpToProduct(idx)}
                className={`h-1.5 transition-all duration-300 ${
                  isActive
                    ? 'w-7 bg-[#111111]'
                    : 'w-2 bg-[#d4d3ce] hover:bg-[#8a8a84]'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
