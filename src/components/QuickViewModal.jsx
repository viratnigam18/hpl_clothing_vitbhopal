import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DEFAULT_JERSEY_STYLE, DEFAULT_JERSEY_STYLE_ID, JERSEY_STYLES, formatPrice } from '@/data/mockData';
import { getEstimatedDeliveryRange } from '@/lib/orders';
import {
  fetchLiveStockMap,
  getEffectiveVariants,
  getStoredStockMap,
} from '@/lib/inventory';
import { useTransitionStore } from '@/store/transitionStore';
import JerseyStylePicker from './JerseyStylePicker';
import SizePicker from './SizePicker';
import MagneticButton from './MagneticButton';

/**
 * Minimal Editorial Quick-View Modal for fast cut/size selection and Direct Checkout.
 */
export default function QuickViewModal({ product, isOpen, onClose, onProceedToPayment }) {
  const triggerTransition = useTransitionStore((s) => s.triggerTransition);

  const [selectedStyleId, setSelectedStyleId] = useState(DEFAULT_JERSEY_STYLE_ID);
  const [selectedSize, setSelectedSize] = useState('L');
  const [selectedSide, setSelectedSide] = useState('front');
  const [playerName, setPlayerName] = useState('');
  const [playerNumber, setPlayerNumber] = useState('');
  const [stockMap, setStockMap] = useState(() => getStoredStockMap());

  useEffect(() => {
    fetchLiveStockMap().then(setStockMap).catch(() => {});
    const onStockUpdate = () => setStockMap(getStoredStockMap());
    window.addEventListener('hpl:stock_updated', onStockUpdate);
    return () => window.removeEventListener('hpl:stock_updated', onStockUpdate);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedSide('front');
    setSelectedStyleId(DEFAULT_JERSEY_STYLE_ID);
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, product?.id, onClose]);

  if (!isOpen || !product) return null;

  const team = product.team;
  const teamColor = team?.color_hex || '#111111';
  const frontImage = product.images?.[0]?.url;
  const backImage = product.images?.[1]?.url;
  const currentImage = selectedSide === 'back' && backImage ? backImage : frontImage;
  const selectedStyleObj =
    JERSEY_STYLES.find((s) => s.id === selectedStyleId && s.available !== false) ||
    DEFAULT_JERSEY_STYLE;
  const effectiveVariants = getEffectiveVariants(
    product.slug,
    product.variants || [],
    stockMap
  );
  const selectedVar = effectiveVariants.find((v) => v.size === selectedSize);
  const firstAvailable = effectiveVariants.find((v) => v.stock_qty > 0);
  const activeSize =
    selectedVar && selectedVar.stock_qty > 0
      ? selectedSize
      : firstAvailable?.size || '';
  const activeVar = effectiveVariants.find((v) => v.size === activeSize);
  const canBuy = Boolean(activeVar && activeVar.stock_qty > 0);

  const handleDirectBuy = () => {
    if (!canBuy) return;
    onProceedToPayment?.(
      product,
      selectedStyleObj,
      activeSize,
      playerName.trim().toUpperCase(),
      playerNumber.trim()
    );
    onClose?.();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[210] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
        <motion.div
          className="fixed inset-0 bg-black/45 backdrop-blur-xs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />

        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={product.name}
          initial={{ opacity: 0, scale: 0.97, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, y: 14 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-lg md:max-w-3xl lg:max-w-4xl bg-[#faf9f6] text-[#111111] border border-[#e5e4df] shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 sm:px-7 py-4 border-b border-[#e5e4df] bg-white">
            <div className="flex items-center gap-3 min-w-0">
              {team?.crest_url ? (
                <img
                  src={team.crest_url}
                  alt={team.name}
                  className="w-7 h-7 object-contain flex-shrink-0"
                />
              ) : (
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: teamColor }} />
              )}
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#8a8a84]">
                  {team?.name || 'HPL'} · Official Match Kit
                </p>
                <h3 className="text-base sm:text-lg font-semibold text-[#111111] truncate">
                  {product.name}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 border border-[#e5e4df] text-[#52524e] hover:text-[#111111] hover:border-[#111111] flex items-center justify-center transition-colors flex-shrink-0"
              aria-label="Close quick view"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-7">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-7 items-start">
              {/* Left Image */}
              <div className="md:col-span-5 space-y-3">
                <div className="relative aspect-[3/4] bg-[#f2f1ec] border border-[#e5e4df] overflow-hidden group">
                  <img
                    src={currentImage}
                    alt={`${product.name} ${selectedSide}`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  {selectedSide === 'back' && (playerName.trim() || playerNumber.trim()) && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-[21%] flex flex-col items-center justify-center text-center px-4 z-10 select-none"
                    >
                      {playerName.trim() && (
                        <span
                          className="font-heading text-sm sm:text-base tracking-[0.2em] uppercase text-white font-bold"
                          style={{ textShadow: '0 2px 8px rgba(0,0,0,0.85)' }}
                        >
                          {playerName.trim().toUpperCase()}
                        </span>
                      )}
                      {playerNumber.trim() && (
                        <span
                          className="font-heading text-4xl leading-none font-bold text-white mt-0.5"
                          style={{ textShadow: '0 3px 12px rgba(0,0,0,0.85)' }}
                        >
                          {playerNumber.trim()}
                        </span>
                      )}
                    </div>
                  )}

                  {backImage && (
                    <div className="absolute bottom-3 left-3 flex items-center bg-white/95 backdrop-blur-xs border border-[#e5e4df] p-0.5">
                      <button
                        type="button"
                        onClick={() => setSelectedSide('front')}
                        className={`px-3 py-1 text-[10px] uppercase tracking-[0.14em] font-medium transition-colors ${
                          selectedSide === 'front'
                            ? 'bg-[#111111] text-white'
                            : 'text-[#52524e] hover:text-[#111111]'
                        }`}
                      >
                        Front
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedSide('back')}
                        className={`px-3 py-1 text-[10px] uppercase tracking-[0.14em] font-medium transition-colors ${
                          selectedSide === 'back'
                            ? 'bg-[#111111] text-white'
                            : 'text-[#52524e] hover:text-[#111111]'
                        }`}
                      >
                        Back
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between px-1 text-xs">
                  <span className="text-[#8a8a84] uppercase tracking-[0.14em] text-[10px]">
                    Official Flat Price
                  </span>
                  <span className="text-base font-semibold text-[#111111]">
                    {formatPrice(product.price)}
                  </span>
                </div>
              </div>

              {/* Right Controls */}
              <div className="md:col-span-7 space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <label className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#111111]">
                      01 · Select Cut
                    </label>
                    <span className="text-xs text-[#52524e]">{selectedStyleObj.shortName}</span>
                  </div>
                  <JerseyStylePicker
                    styles={JERSEY_STYLES}
                    selected={selectedStyleId}
                    onSelect={setSelectedStyleId}
                    teamColor={teamColor}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <label className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#111111]">
                      02 · Select Size
                    </label>
                    <span className="text-xs text-[#52524e]">
                      {activeSize
                        ? `Size ${activeSize}${
                            activeVar?.stock_qty > 0 && activeVar.stock_qty <= 5
                              ? ` · Only ${activeVar.stock_qty} left`
                              : ''
                          }`
                        : 'Out of Stock'}
                    </span>
                  </div>
                  <SizePicker
                    variants={effectiveVariants}
                    selected={activeSize}
                    onSelect={setSelectedSize}
                  />
                </div>

                {/* Custom Player Name & Number */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#111111]">
                      03 · Player Name & Number (Optional)
                    </label>
                    <span className="text-[10px] text-[#8a8a84]">Back Print</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      maxLength={14}
                      value={playerName}
                      onChange={(e) => {
                        setPlayerName(e.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, ''));
                        if (backImage) setSelectedSide('back');
                      }}
                      placeholder="NAME (e.g. VIRAT)"
                      className="col-span-2 px-3 py-2 bg-white border border-[#e5e4df] text-xs font-mono uppercase text-[#111111] focus:outline-none focus:border-[#111111]"
                    />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={2}
                      value={playerNumber}
                      onChange={(e) => {
                        setPlayerNumber(e.target.value.replace(/[^0-9]/g, ''));
                        if (backImage) setSelectedSide('back');
                      }}
                      placeholder="NO."
                      className="px-3 py-2 bg-white border border-[#e5e4df] text-xs font-mono text-center text-[#111111] focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-2 space-y-2.5">
                  <MagneticButton
                    type="button"
                    variant="primary"
                    disabled={!canBuy}
                    onClick={handleDirectBuy}
                    className="w-full py-3.5"
                  >
                    {canBuy ? `Buy Now · ${formatPrice(product.price)}` : 'Out of Stock'}
                  </MagneticButton>

                  <button
                    type="button"
                    onClick={() => {
                      onClose?.();
                      triggerTransition(product);
                    }}
                    className="w-full py-2 text-[11px] uppercase tracking-[0.16em] text-[#52524e] hover:text-[#111111] underline underline-offset-4 transition-colors"
                  >
                    View Full Product Details →
                  </button>
                </div>

                <div className="p-3.5 bg-white border border-[#e5e4df] text-[11px] text-[#52524e] space-y-1 leading-relaxed">
                  <p>
                    <strong className="text-[#111111] font-medium">Made to Order:</strong> No returns or cancellations once submitted.
                  </p>
                  <p>
                    <strong className="text-[#111111] font-medium">Estimated Delivery:</strong> {getEstimatedDeliveryRange()} to your VIT Bhopal room.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
