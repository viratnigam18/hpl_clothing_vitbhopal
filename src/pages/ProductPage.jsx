import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useProduct } from '@/hooks/useProduct';
import { useProducts } from '@/hooks/useProducts';
import {
  DEFAULT_JERSEY_STYLE,
  DEFAULT_JERSEY_STYLE_ID,
  formatPrice,
  JERSEY_STYLES,
} from '@/data/mockData';
import { getTeamAmbientTheme, getTeamAmbientThemeByProductSlug } from '@/lib/teamThemes';
import { getEstimatedDeliveryRange } from '@/lib/orders';
import {
  fetchLiveStockMap,
  getEffectiveVariants,
  getStoredStockMap,
} from '@/lib/inventory';
import { playMascotSound, stopMascotSound } from '@/lib/mascotAudio';
import { useSoundStore } from '@/store/soundStore';
import { useTransitionStore } from '@/store/transitionStore';
import ImageGallery from '@/components/ImageGallery';
import SizePicker from '@/components/SizePicker';
import JerseyStylePicker from '@/components/JerseyStylePicker';
import MagneticButton from '@/components/MagneticButton';
import PaymentModal from '@/components/PaymentModal';
import QuickViewModal from '@/components/QuickViewModal';
import ProductCard from '@/components/ProductCard';
import SectionReveal from '@/components/SectionReveal';

export default function ProductPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { product, loading } = useProduct(slug);

  const [selectedStyle, setSelectedStyle] = useState(DEFAULT_JERSEY_STYLE_ID);
  const [selectedSize, setSelectedSize] = useState('L');
  const [playerName, setPlayerName] = useState('');
  const [playerNumber, setPlayerNumber] = useState('');
  const [stockMap, setStockMap] = useState(() => getStoredStockMap());
  const [isBuyHovered, setIsBuyHovered] = useState(false);
  const [paymentModalState, setPaymentModalState] = useState({
    isOpen: false,
    product: null,
    style: null,
    size: 'L',
    playerName: '',
    playerNumber: '',
  });
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  const { products: allProducts } = useProducts();
  const otherProducts = allProducts.filter((p) => p.slug !== slug).slice(0, 4);

  useEffect(() => {
    fetchLiveStockMap().then(setStockMap).catch(() => {});
    const onStockUpdate = () => setStockMap(getStoredStockMap());
    window.addEventListener('hpl:stock_updated', onStockUpdate);
    return () => window.removeEventListener('hpl:stock_updated', onStockUpdate);
  }, []);

  useEffect(() => {
    if (!product?.team?.slug) return undefined;
    // Play on direct entry if user didn't already trigger the transition roar from a card click
    if (!useTransitionStore.getState().activeTransition && useSoundStore.getState().soundEnabled) {
      playMascotSound(product.team.slug, true);
    }
    return () => {
      if (!useTransitionStore.getState().activeTransition) {
        stopMascotSound();
      }
    };
  }, [product?.team?.slug, slug]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-7 h-7 border border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-white">
        <p className="text-sm text-white/70">Product not found</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 bg-white text-[#0a0a0a] text-xs uppercase tracking-[0.16em] font-medium"
        >
          Back to Shop
        </button>
      </div>
    );
  }

  const effectiveVariants = getEffectiveVariants(
    product.slug,
    product.variants || [],
    stockMap
  );
  const selectedVariant = effectiveVariants.find((v) => v.size === selectedSize);
  const firstAvailableVariant = effectiveVariants.find((v) => v.stock_qty > 0);
  const activeSize =
    selectedVariant && selectedVariant.stock_qty > 0
      ? selectedSize
      : firstAvailableVariant?.size || '';
  const activeVariant = effectiveVariants.find((v) => v.size === activeSize);
  const canBuy = Boolean(activeVariant && activeVariant.stock_qty > 0 && selectedStyle);
  const ambientTheme =
    getTeamAmbientTheme(product.team?.slug) || getTeamAmbientThemeByProductSlug(slug);
  const teamGlow = ambientTheme?.accentBright || '#ffffff';
  const selectedStyleObj =
    JERSEY_STYLES.find((s) => s.id === selectedStyle && s.available !== false) ||
    DEFAULT_JERSEY_STYLE;

  const handleBuyNow = () => {
    if (!canBuy) return;
    setPaymentModalState({
      isOpen: true,
      product,
      style: selectedStyleObj,
      size: activeSize,
      playerName: playerName.trim().toUpperCase(),
      playerNumber: playerNumber.trim(),
    });
  };

  return (
    <div className="py-8 sm:py-14 text-white">
      <div className="container-hpl">
        {/* Breadcrumb */}
        <nav
          className="mb-8 text-[11px] uppercase tracking-[0.14em] text-white/55 flex items-center gap-2"
          aria-label="Breadcrumb"
        >
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="hover:text-white transition-colors"
          >
            Shop
          </button>
          <span>/</span>
          {product.team && (
            <>
              <button
                type="button"
                onClick={() => navigate(`/teams/${product.team.slug}`)}
                className="hover:text-white transition-colors"
              >
                {product.team.name}
              </button>
              <span>/</span>
            </>
          )}
          <span className="text-white font-medium truncate">{product.name}</span>
        </nav>

        {/* Product Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Left: Gallery */}
          <motion.div
            className="lg:col-span-6"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <ImageGallery
              key={product.id}
              images={product.images || []}
              accentTheme={ambientTheme}
              playerName={playerName}
              playerNumber={playerNumber}
            />
          </motion.div>

          {/* Right: Info */}
          <motion.div
            className="lg:col-span-6 lg:sticky lg:top-24 flex flex-col"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
          >
            {product.team && (
              <button
                type="button"
                onClick={() => navigate(`/teams/${product.team.slug}`)}
                style={
                  ambientTheme
                    ? {
                        backgroundColor: ambientTheme.surfaceActive,
                        borderColor: ambientTheme.borderTint,
                      }
                    : undefined
                }
                className="inline-flex items-center gap-2 px-3 py-1.5 border mb-4 w-fit backdrop-blur-md transition-colors hover:border-white/50"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: teamGlow,
                    boxShadow: `0 0 10px ${teamGlow}`,
                  }}
                />
                <span className="text-[10px] uppercase tracking-[0.18em] font-medium text-white">
                  {product.team.name}
                </span>
              </button>
            )}

            <div
              className="flex items-baseline justify-between gap-4 pb-5 border-b"
              style={{ borderColor: ambientTheme?.borderSubtle || 'rgba(255,255,255,0.12)' }}
            >
              <h1 className="text-2xl sm:text-4xl font-semibold text-white">
                {product.name}
              </h1>
              <span className="text-xl sm:text-2xl font-semibold text-white whitespace-nowrap">
                {formatPrice(product.price)}
              </span>
            </div>

            <p className="text-sm text-white/75 leading-relaxed py-5">
              {product.description}
            </p>

            {/* Style Picker */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/90">
                  01 · Select Cut
                </p>
                <span className="text-xs font-medium" style={{ color: teamGlow }}>
                  {selectedStyleObj.shortName}
                </span>
              </div>
              <JerseyStylePicker
                styles={JERSEY_STYLES}
                selected={selectedStyle}
                onSelect={setSelectedStyle}
                accentTheme={ambientTheme}
              />
            </div>

            {/* Size Picker */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/90">
                  02 · Select Size
                </p>
                <span className="text-xs font-medium" style={{ color: teamGlow }}>
                  {activeSize
                    ? `Size ${activeSize}${
                        activeVariant?.stock_qty > 0 && activeVariant.stock_qty <= 5
                          ? ` · Only ${activeVariant.stock_qty} left`
                          : ''
                      }`
                    : 'Out of Stock'}
                </span>
              </div>
              <SizePicker
                variants={effectiveVariants}
                selected={activeSize}
                onSelect={setSelectedSize}
                accentTheme={ambientTheme}
              />
            </div>

            {/* Back Customization: Player Name & Number */}
            <div className="mb-7">
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/90">
                  03 · Player Name & Number (Optional)
                </p>
                <span className="text-[10px] uppercase tracking-wider text-white/55">
                  Switch to Back to Preview
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <input
                  type="text"
                  maxLength={14}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, ''))}
                  placeholder="PLAYER NAME (e.g. VIRAT)"
                  aria-label="Custom player name on jersey back"
                  className="col-span-2 px-3.5 py-2.5 bg-white/[0.06] border border-white/15 text-white text-xs font-mono uppercase placeholder:text-white/35 focus:outline-none focus:border-white/50"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  value={playerNumber}
                  onChange={(e) => setPlayerNumber(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="NO. (18)"
                  aria-label="Custom jersey number"
                  className="px-3.5 py-2.5 bg-white/[0.06] border border-white/15 text-white text-xs font-mono text-center placeholder:text-white/35 focus:outline-none focus:border-white/50"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-3">
              <MagneticButton
                type="button"
                variant="primary"
                onClick={handleBuyNow}
                onMouseEnter={() => setIsBuyHovered(true)}
                onMouseLeave={() => setIsBuyHovered(false)}
                disabled={!canBuy}
                id="product-buy-now"
                style={
                  ambientTheme
                    ? {
                        backgroundColor: '#ffffff',
                        color: '#0a0a0a',
                        borderColor: ambientTheme.accentBright,
                        borderWidth: '1px',
                        boxShadow: isBuyHovered
                          ? ambientTheme.hoverGlow
                          : `0 0 22px -6px ${ambientTheme.glowPrimary}`,
                      }
                    : undefined
                }
                className="w-full py-4 font-semibold transition-shadow duration-300"
              >
                {!activeSize
                  ? 'All Sizes Out of Stock'
                  : activeVariant?.stock_qty === 0
                    ? 'Out of Stock'
                    : `Buy Now · ${formatPrice(product.price)}`}
              </MagneticButton>

              <div
                className="p-4 backdrop-blur-md border text-[11px] text-white/75 space-y-1.5 leading-relaxed"
                style={{
                  backgroundColor: ambientTheme?.surfaceGlass || 'rgba(255,255,255,0.04)',
                  borderColor: ambientTheme?.borderSubtle || 'rgba(255,255,255,0.12)',
                }}
              >
                <p className="text-[10px] uppercase tracking-[0.16em] font-semibold text-white flex items-center gap-2">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: teamGlow }}
                  />
                  <span>Terms & Hostel Delivery</span>
                </p>
                <p>
                  • <strong className="text-white font-medium">Made to Order:</strong> No refunds, cancellations, or returns once confirmed.
                </p>
                <p>
                  • <strong className="text-white font-medium">Estimated Delivery:</strong> {getEstimatedDeliveryRange()} to your VIT Bhopal hostel room.
                </p>
              </div>
            </div>

            {/* Meta */}
            <div
              className="mt-7 pt-5 border-t space-y-1.5 text-xs text-white/55"
              style={{ borderColor: ambientTheme?.borderSubtle || 'rgba(255,255,255,0.12)' }}
            >
              <p>Collection: <span className="text-white">Official HPL Collection</span></p>
              <p>Selected Silhouette: <span className="text-white">{selectedStyleObj?.fullName}</span></p>
              <p>Available Sizes: <span className="text-white">S · M · L · XL · XXL · 2XL · 3XL</span></p>
            </div>
          </motion.div>
        </div>

        {/* Explore Other House Kits */}
        {otherProducts.length > 0 && (
          <SectionReveal className="mt-20 pt-14 border-t border-white/12">
            <div className="flex items-end justify-between mb-8">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-white/50 mb-1.5">
                  More From The Archive
                </p>
                <h2 className="text-2xl sm:text-3xl font-semibold text-white">
                  Other House Kits
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="text-xs uppercase tracking-[0.16em] text-white/70 hover:text-white underline underline-offset-4 transition-colors"
              >
                View All →
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
              {otherProducts.map((p, i) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  index={i}
                  dark
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          </SectionReveal>
        )}

        <PaymentModal
          isOpen={paymentModalState.isOpen}
          onClose={() => setPaymentModalState((prev) => ({ ...prev, isOpen: false }))}
          product={paymentModalState.product}
          selectedStyle={paymentModalState.style}
          selectedSize={paymentModalState.size}
          playerName={paymentModalState.playerName}
          playerNumber={paymentModalState.playerNumber}
        />

        <QuickViewModal
          product={quickViewProduct}
          isOpen={!!quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
          onProceedToPayment={(p, s, sz, pName, pNum) =>
            setPaymentModalState({
              isOpen: true,
              product: p,
              style: s,
              size: sz || 'L',
              playerName: pName || '',
              playerNumber: pNum || '',
            })
          }
        />
      </div>
    </div>
  );
}
