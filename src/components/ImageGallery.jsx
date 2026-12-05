import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * ImageGallery — clean editorial product viewer with front/back switch and thumbnails.
 * Adapts to sleek dark glass borders and glow when ambient dark theme is passed.
 */
export default function ImageGallery({
  images = [],
  accentTheme = null,
  playerName = '',
  playerNumber = '',
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const isDark = Boolean(accentTheme);
  const hasCustomBack = Boolean(playerName?.trim() || playerNumber?.trim());
  const isBackView = activeIndex === 1 || (images.length === 1 && hasCustomBack);

  if (!images.length) {
    return (
      <div
        className={`aspect-[3/4] border flex items-center justify-center text-xs uppercase tracking-widest ${
          isDark
            ? 'bg-white/[0.04] border-white/12 text-white/50'
            : 'bg-[#f2f1ec] border-[#e5e4df] text-[#8a8a84]'
        }`}
      >
        No image
      </div>
    );
  }

  const handleDragEnd = (_, info) => {
    if (info.offset.x < -50 && activeIndex < images.length - 1) {
      setActiveIndex((i) => i + 1);
    } else if (info.offset.x > 50 && activeIndex > 0) {
      setActiveIndex((i) => i - 1);
    }
  };

  return (
    <div className="space-y-3">
      {/* Main image */}
      <div
        className={`relative aspect-[3/4] overflow-hidden border transition-all duration-300 ${
          isDark ? 'bg-black/45 backdrop-blur-md' : 'bg-[#f2f1ec]'
        }`}
        style={{
          borderColor: isDark ? accentTheme.borderTint : '#e5e4df',
          boxShadow: isDark
            ? `0 28px 64px -20px ${accentTheme.glowPrimary}, 0 12px 32px rgba(0,0,0,0.6)`
            : undefined,
        }}
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={images[activeIndex]?.url}
            src={images[activeIndex]?.url}
            alt={images[activeIndex]?.label || `Jersey view ${activeIndex + 1}`}
            className="w-full h-full object-cover"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
          />
        </AnimatePresence>

        {/* Live Custom Player Name & Number Overlay on Back View */}
        {isBackView && hasCustomBack && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[21%] sm:top-[22%] flex flex-col items-center justify-center text-center px-6 z-10 select-none"
          >
            {playerName?.trim() && (
              <span
                className="font-heading text-lg sm:text-2xl tracking-[0.22em] uppercase text-white font-bold"
                style={{
                  textShadow: '0 2px 10px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.9)',
                }}
              >
                {playerName.trim().toUpperCase()}
              </span>
            )}
            {playerNumber?.trim() && (
              <span
                className="font-heading text-5xl sm:text-6xl leading-none font-bold text-white mt-0.5"
                style={{
                  textShadow: '0 3px 14px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.9)',
                }}
              >
                {playerNumber.trim()}
              </span>
            )}
          </div>
        )}

        {/* Front / Back Switch */}
        {images.length > 1 && (
          <div
            className={`absolute bottom-3 right-3 flex items-center p-0.5 border z-10 backdrop-blur-md ${
              isDark ? 'bg-black/75' : 'bg-white/95'
            }`}
            style={{
              borderColor: isDark ? accentTheme.borderTint : '#e5e4df',
            }}
          >
            {images.map((img, i) => (
              <button
                key={img.id || i}
                type="button"
                onClick={() => setActiveIndex(i)}
                className={`px-3 py-1 text-[10px] uppercase tracking-[0.14em] font-medium transition-colors ${
                  isDark
                    ? i === activeIndex
                      ? 'bg-white text-[#0a0a0a]'
                      : 'text-white/70 hover:text-white'
                    : i === activeIndex
                      ? 'bg-[#111111] text-white'
                      : 'text-[#52524e] hover:text-[#111111]'
                }`}
              >
                {i === 0 ? 'Front' : i === 1 ? 'Back' : `View ${i + 1}`}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="flex gap-3">
          {images.map((img, i) => {
            const isActive = i === activeIndex;
            return (
              <button
                key={img.id || i}
                type="button"
                style={{
                  borderColor: isActive
                    ? isDark
                      ? accentTheme.accentBright
                      : '#111111'
                    : isDark
                      ? 'rgba(255, 255, 255, 0.14)'
                      : '#e5e4df',
                  boxShadow:
                    isActive && isDark
                      ? `0 0 16px -2px ${accentTheme.glowPrimary}`
                      : undefined,
                }}
                className={`relative w-20 sm:w-24 aspect-[3/4] overflow-hidden border transition-all duration-200 ${
                  isDark ? 'bg-black/40' : 'bg-[#f2f1ec]'
                } ${isActive ? 'opacity-100' : 'opacity-55 hover:opacity-100'}`}
                onClick={() => setActiveIndex(i)}
                aria-label={`View ${i === 0 ? 'Front' : 'Back'} side`}
              >
                <img
                  src={img.url}
                  alt={img.label || `Thumbnail ${i + 1}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
