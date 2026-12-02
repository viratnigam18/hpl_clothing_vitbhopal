import { motion } from 'framer-motion';

/**
 * SizePicker — crisp minimal size toggle grid supporting light mode and dark-glass team accents.
 */
export default function SizePicker({
  variants = [],
  selected,
  onSelect,
  accentTheme = null,
}) {
  if (!variants.length) return null;
  const isDark = Boolean(accentTheme);

  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Select size">
      {variants.map((v) => {
        const inStock = v.stock_qty > 0;
        const isSelected = selected === v.size;

        const dynamicStyle = isDark
          ? isSelected
            ? {
                backgroundColor: accentTheme.surfaceActive,
                borderColor: accentTheme.accentBright,
                boxShadow: `0 0 18px -2px ${accentTheme.glowPrimary}`,
              }
            : inStock
              ? {
                  backgroundColor: accentTheme.surfaceGlass,
                  borderColor: accentTheme.borderSubtle,
                }
              : undefined
          : undefined;

        return (
          <motion.button
            key={v.size}
            type="button"
            style={dynamicStyle}
            className={`min-w-[46px] h-11 px-3 text-xs font-medium tracking-wider border transition-all duration-200 ${
              isDark
                ? isSelected
                  ? 'text-white backdrop-blur-md'
                  : inStock
                    ? 'text-white/90 hover:text-white hover:border-white/40 backdrop-blur-sm'
                    : 'bg-white/[0.02] text-white/25 border-white/5 cursor-not-allowed line-through'
                : isSelected
                  ? 'bg-[#111111] text-white border-[#111111]'
                  : inStock
                    ? 'bg-white/90 text-[#111111] border-[#e5e4df] hover:border-[#111111]'
                    : 'bg-[#f2f1ec] text-[#8a8a84]/50 border-[#e5e4df] cursor-not-allowed line-through'
            }`}
            disabled={!inStock}
            onClick={() => onSelect(v.size)}
            whileTap={inStock ? { scale: 0.96 } : {}}
            role="radio"
            aria-checked={isSelected}
            aria-label={`Size ${v.size}${!inStock ? ', out of stock' : ''}`}
          >
            {v.size}
          </motion.button>
        );
      })}
    </div>
  );
}
