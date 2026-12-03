import { motion } from 'framer-motion';

function GarmentSilhouette({ type, className = '' }) {
  if (type === 'cricket') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        <path d="M6 3.5L2 8l3 2 1.5-2v11a1.5 1.5 0 001.5 1.5h8a1.5 1.5 0 001.5-1.5V8l1.5 2 3-2-4-4.5h-3.5L12 6.5 10.5 3.5H6z" />
        <path d="M8.5 3.5L12 8l3.5-4.5" />
        <line x1="12" y1="8" x2="12" y2="12" />
      </svg>
    );
  }

  if (type === 'football') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        <path d="M6 4L2 8.5l3 2 1.5-2v10a1.5 1.5 0 001.5 1.5h8a1.5 1.5 0 001.5-1.5V8.5l1.5 2 3-2L18 4h-4a2.5 2.5 0 01-4 0H6z" />
        <path d="M9.5 4a2.5 2.5 0 005 0" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M7 4h2.5a2.5 2.5 0 005 0H17l1 5.5c-1.5 1-2 2.5-2 4.5v5a1.5 1.5 0 01-1.5 1.5h-5A1.5 1.5 0 018 19v-5c0-2-.5-3.5-2-4.5L7 4z" />
      <path d="M9.5 4a2.5 2.5 0 005 0" />
    </svg>
  );
}

/**
 * JerseyStylePicker — minimal editorial selector for the 3 jersey silhouettes,
 * supporting both light mode and dark-glass team ambient mode.
 */
export default function JerseyStylePicker({
  styles = [],
  selected,
  onSelect,
  accentTheme = null,
}) {
  if (!styles.length) return null;
  const isDark = Boolean(accentTheme);

  return (
    <div
      className="flex flex-col gap-2.5"
      role="radiogroup"
      aria-label="Select jersey style"
    >
      {styles.map((style) => {
        const isAvailable = style.available !== false;
        const isSelected = isAvailable && selected === style.id;
        const numberLabel = style.numberStr || `0${style.number}`;
        const titleText = `${numberLabel} · ${style.name}`;

        const cardStyle = isDark
          ? isSelected
            ? {
                backgroundColor: accentTheme.surfaceActive,
                borderColor: accentTheme.accentBright,
                boxShadow: `0 0 26px -6px ${accentTheme.glowPrimary}`,
              }
            : {
                backgroundColor: accentTheme.surfaceGlass,
                borderColor: accentTheme.borderSubtle,
              }
          : undefined;

        const iconStyle =
          isDark && isSelected
            ? {
                borderColor: accentTheme.accentBright,
                backgroundColor: accentTheme.accent,
                color: '#0a0a0a',
              }
            : undefined;

        return (
          <motion.button
            key={style.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-disabled={!isAvailable}
            disabled={!isAvailable}
            onClick={() => {
              if (isAvailable) onSelect(style.id);
            }}
            whileTap={isAvailable ? { scale: 0.99 } : undefined}
            style={cardStyle}
            className={`relative w-full text-left p-3.5 border transition-all duration-200 ${
              !isAvailable
                ? isDark
                  ? 'opacity-45 cursor-not-allowed backdrop-blur-xs'
                  : 'bg-[#f4f3ef]/70 border-[#e5e4df] opacity-55 cursor-not-allowed'
                : isDark
                  ? 'backdrop-blur-md hover:border-white/35'
                  : isSelected
                    ? 'bg-white/95 border-[#111111] shadow-[0_2px_12px_rgba(0,0,0,0.04)]'
                    : 'bg-white/70 backdrop-blur-xs border-[#e5e4df] hover:border-[#9f9e98]'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                style={iconStyle}
                className={`w-9 h-9 border flex items-center justify-center flex-shrink-0 transition-colors ${
                  isDark
                    ? isSelected
                      ? ''
                      : 'border-white/15 bg-white/[0.06] text-white/75'
                    : isSelected
                      ? 'border-[#111111] bg-[#111111] text-white'
                      : 'border-[#e5e4df] bg-white text-[#52524e]'
                }`}
              >
                <GarmentSilhouette type={style.id} className="w-5 h-5" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h4
                    className={`text-xs sm:text-sm font-semibold ${
                      isDark ? 'text-white' : 'text-[#111111]'
                    }`}
                  >
                    {titleText}
                  </h4>
                  {!isAvailable ? (
                    <span
                      className={`px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] font-medium border flex-shrink-0 ${
                        isDark
                          ? 'border-white/20 bg-white/10 text-white/75'
                          : 'border-[#d4d3ce] bg-[#ecebe6] text-[#52524e]'
                      }`}
                    >
                      Coming Soon
                    </span>
                  ) : style.isPopular ? (
                    <span
                      style={
                        isDark
                          ? {
                              backgroundColor: accentTheme.surfaceActive,
                              borderColor: accentTheme.borderTint,
                              color: accentTheme.accentBright,
                            }
                          : undefined
                      }
                      className={`px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] font-medium flex-shrink-0 ${
                        isDark ? 'border' : 'bg-[#111111] text-white'
                      }`}
                    >
                      Available
                    </span>
                  ) : null}
                </div>
                <p
                  className={`text-[10px] uppercase tracking-[0.14em] mt-0.5 ${
                    isDark ? 'text-white/55' : 'text-[#8a8a84]'
                  }`}
                >
                  {style.subtitle || style.tag}
                </p>
                <p
                  className={`text-xs leading-relaxed mt-1 ${
                    isDark ? 'text-white/75' : 'text-[#52524e]'
                  }`}
                >
                  {style.description}
                </p>
              </div>
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
