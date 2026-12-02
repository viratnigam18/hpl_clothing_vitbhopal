import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { TEAMS } from '@/data/mockData';

/**
 * TeamWardrobe — Minimal editorial Coming Soon modal for Virtual Locker Room.
 */
export default function TeamWardrobe({ isOpen = false, onClose }) {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const handleBrowseShop = () => {
    onClose?.();
    navigate('/shop');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[230] flex items-center justify-center p-4 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={onClose}
          />

          <motion.div
            className="relative w-full max-w-xl bg-[#faf9f6] border border-[#e5e4df] p-7 sm:p-10 text-center shadow-2xl z-10 my-auto"
            initial={{ scale: 0.96, opacity: 0, y: 14 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 14 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 w-9 h-9 border border-[#e5e4df] bg-white text-[#52524e] hover:text-[#111111] hover:border-[#111111] flex items-center justify-center transition-colors"
              aria-label="Close wardrobe modal"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>

            <span className="inline-block px-3 py-1 border border-[#e5e4df] bg-white text-[10px] uppercase tracking-[0.2em] font-medium text-[#52524e] mb-5">
              Coming Soon
            </span>

            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111] mb-2">
              HPL Wardrobe
            </h2>

            <p className="text-xs uppercase tracking-[0.16em] text-[#8a8a84] mb-4">
              Virtual Outfit Combinator
            </p>

            <p className="text-xs sm:text-sm text-[#52524e] leading-relaxed max-w-md mx-auto mb-7">
              Style complete matchday looks by pairing official jerseys with training bottoms, hoodies, and caps across all 3 garment silhouettes.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-7 text-left">
              {[
                { title: 'Mix & Match', desc: 'Pair jerseys with bottoms & headwear.' },
                { title: '360° Preview', desc: 'Inspect front & back kit details.' },
                { title: 'Team Palettes', desc: 'Styled for all 7 VIT Bhopal houses.' },
              ].map((item) => (
                <div key={item.title} className="p-3.5 bg-white border border-[#e5e4df]">
                  <p className="text-xs font-semibold text-[#111111] mb-1">{item.title}</p>
                  <p className="text-[11px] text-[#8a8a84] leading-snug">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="p-3.5 bg-white border border-[#e5e4df] flex items-center justify-between gap-2 mb-7">
              <span className="text-[10px] uppercase tracking-[0.16em] text-[#8a8a84]">
                7 Houses
              </span>
              <div className="flex items-center gap-2">
                {TEAMS.map((t) => (
                  <span
                    key={t.id}
                    title={t.name}
                    className="w-3 h-3 rounded-full border border-black/10"
                    style={{ backgroundColor: t.color_hex }}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleBrowseShop}
                className="w-full sm:w-auto px-7 py-3 bg-[#111111] text-white text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#2c2c2a] transition-colors"
              >
                Explore Collection →
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-7 py-3 border border-[#e5e4df] bg-white text-[#52524e] hover:text-[#111111] hover:border-[#111111] text-xs uppercase tracking-[0.16em] font-medium transition-colors"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
