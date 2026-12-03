import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTeams } from '@/hooks/useTeams';
import { useProducts } from '@/hooks/useProducts';
import {
  DEFAULT_JERSEY_STYLE,
  DEFAULT_JERSEY_STYLE_ID,
  formatPrice,
  JERSEY_STYLES,
} from '@/data/mockData';
import { getEstimatedDeliveryRange } from '@/lib/orders';
import { useCartStore } from '@/store/cartStore';
import { useTransitionStore } from '@/store/transitionStore';
import ProductCard from '@/components/ProductCard';
import SectionReveal from '@/components/SectionReveal';
import JerseyStylePicker from '@/components/JerseyStylePicker';
import SizePicker from '@/components/SizePicker';
import MagneticButton from '@/components/MagneticButton';
import { EditorialHeading, ParallaxBlock } from '@/components/MotionPrimitives';
import QuickViewModal from '@/components/QuickViewModal';
import PaymentModal from '@/components/PaymentModal';

/**
 * Editorial Spotlight View when a specific team is selected or Spotlight mode is active.
 */
function TeamSpotlightHero({ product, onBuyNow, onBackToAll }) {
  const addItem = useCartStore((s) => s.addItem);
  const triggerTransition = useTransitionStore((s) => s.triggerTransition);

  const [selectedSide, setSelectedSide] = useState('front');
  const [selectedStyleId, setSelectedStyleId] = useState(DEFAULT_JERSEY_STYLE_ID);
  const [selectedSize, setSelectedSize] = useState('L');

  if (!product) return null;

  const team = product.team;
  const teamColor = team?.color_hex || '#111111';
  const frontImage =
    product.images?.[0]?.url ||
    `https://placehold.co/600x800/f2f1ec/111111?text=${encodeURIComponent(product.name)}`;
  const backImage = product.images?.[1]?.url;
  const currentImage = selectedSide === 'back' && backImage ? backImage : frontImage;

  const selectedStyleObj =
    JERSEY_STYLES.find((s) => s.id === selectedStyleId && s.available !== false) ||
    DEFAULT_JERSEY_STYLE;

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="bg-white border border-[#e5e4df] p-6 sm:p-10 mb-14"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#e5e4df]">
        <div className="flex items-center gap-3">
          {team?.crest_url && (
            <img
              src={team.crest_url}
              alt={team.name}
              className="w-10 h-10 object-contain"
            />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: teamColor }}
              />
              <span className="text-[10px] uppercase tracking-[0.2em] text-[#8a8a84]">
                Matchday Spotlight
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#111111] mt-0.5">
              {team?.name || product.name}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToAll}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#e5e4df] hover:border-[#111111] text-xs uppercase tracking-[0.14em] font-medium text-[#52524e] hover:text-[#111111] transition-colors"
        >
          <span>← All 7 Teams</span>
        </button>
      </div>

      {/* Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Image Showcase */}
        <div className="lg:col-span-5 space-y-3">
          <div className="relative aspect-[3/4] bg-[#f2f1ec] border border-[#e5e4df] overflow-hidden group">
            <img
              src={currentImage}
              alt={`${product.name} ${selectedSide}`}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />

            {backImage && (
              <div className="absolute bottom-3 right-3 flex items-center bg-white/95 backdrop-blur-xs p-0.5 border border-[#e5e4df] z-10">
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
        </div>

        {/* Config & Actions */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <div className="flex items-baseline gap-3 mb-2">
              <span className="text-3xl font-semibold text-[#111111]">
                {formatPrice(product.price)}
              </span>
              <span className="text-[11px] uppercase tracking-[0.16em] text-[#8a8a84]">
                Flat Price · Round Neck Live
              </span>
            </div>
            <p className="text-sm text-[#52524e] leading-relaxed max-w-xl">
              Official {team?.name} matchday kit crafted with breathable athletic fabric. Choose your silhouette and size below.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#111111]">
                01 · Sport Silhouette
              </label>
              <span className="text-xs text-[#52524e]">{selectedStyleObj.shortName}</span>
            </div>
            <JerseyStylePicker
              styles={JERSEY_STYLES}
              selected={selectedStyleId}
              onSelect={setSelectedStyleId}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#111111]">
                02 · Garment Size
              </label>
              <span className="text-xs text-[#52524e]">Size {selectedSize}</span>
            </div>
            <SizePicker
              variants={product.variants || []}
              selected={selectedSize}
              onSelect={setSelectedSize}
            />
          </div>

          <div className="pt-4 border-t border-[#e5e4df] flex flex-col sm:flex-row gap-3">
            <MagneticButton
              type="button"
              variant="primary"
              onClick={() => addItem(product, selectedStyleObj, selectedSize, 1, true)}
              className="flex-1 py-4"
            >
              Add to Bag · {formatPrice(product.price)}
            </MagneticButton>
            <button
              type="button"
              onClick={() => onBuyNow(product, selectedStyleObj, selectedSize)}
              className="flex-1 py-4 bg-white text-[#111111] border border-[#111111] text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#111111] hover:text-white transition-colors"
            >
              Direct UPI Checkout
            </button>
            <button
              type="button"
              onClick={() => triggerTransition(product)}
              className="px-5 py-4 border border-[#e5e4df] text-xs uppercase tracking-[0.14em] text-[#52524e] hover:border-[#111111] hover:text-[#111111] transition-colors"
            >
              Details
            </button>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

/**
 * Main Shop Page
 */
export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();
  const teamFilter = searchParams.get('team') || '';
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'spotlight'

  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [paymentModalState, setPaymentModalState] = useState({
    isOpen: false,
    product: null,
    style: null,
    size: 'L',
  });

  const { teams } = useTeams();
  const { products: allProducts, loading } = useProducts();

  const setFilter = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    setSearchParams(params);
  };

  const filteredProducts = useMemo(() => {
    return allProducts.filter((p) => {
      const matchesTeam = !teamFilter || p.team?.slug === teamFilter;
      const matchesQuery =
        !searchQuery ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.team?.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesTeam && matchesQuery;
    });
  }, [allProducts, teamFilter, searchQuery]);

  const spotlightProduct = useMemo(() => {
    if (teamFilter) {
      return allProducts.find((p) => p.team?.slug === teamFilter) || filteredProducts[0] || null;
    }
    return filteredProducts[0] || allProducts[0] || null;
  }, [allProducts, filteredProducts, teamFilter]);

  const handleOpenPayment = (product, styleObj, size) => {
    setPaymentModalState({
      isOpen: true,
      product,
      style: styleObj,
      size: size || 'L',
    });
  };

  return (
    <div className="py-10 sm:py-16">
      <div className="container-hpl">
        {/* Editorial Header */}
        <SectionReveal>
          <div className="max-w-2xl mb-10">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#8a8a84] mb-2">
              Official Archive · VIT Bhopal
            </p>
            <EditorialHeading>
              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#111111] mb-3">
                Official League Kits
              </h1>
            </EditorialHeading>
            <p className="text-sm text-[#52524e] leading-relaxed">
              Seven houses, flat ₹450. Round-Neck cut available now (Collared & Sleeveless coming soon) · Estimated Delivery: {getEstimatedDeliveryRange()} to your VIT Bhopal hostel room.
            </p>
          </div>
        </SectionReveal>

        {/* Interactive Filter Pills */}
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('team', '')}
              className={`relative px-4 py-2 text-[11px] uppercase tracking-[0.14em] font-medium border transition-colors ${
                !teamFilter
                  ? 'text-white border-[#111111]'
                  : 'bg-white text-[#52524e] border-[#e5e4df] hover:border-[#111111] hover:text-[#111111]'
              }`}
            >
              {!teamFilter && (
                <motion.span
                  layoutId="shop-team-pill"
                  className="absolute inset-0 bg-[#111111]"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                />
              )}
              <span className="relative z-10">All Teams (7)</span>
            </button>

            {teams.map((team) => {
              const isActive = teamFilter === team.slug;
              return (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => setFilter('team', isActive ? '' : team.slug)}
                  className={`relative px-3.5 py-2 text-[11px] uppercase tracking-[0.12em] font-medium border transition-colors inline-flex items-center gap-2 ${
                    isActive
                      ? 'text-white border-[#111111]'
                      : 'bg-white text-[#52524e] border-[#e5e4df] hover:border-[#111111] hover:text-[#111111]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="shop-team-pill"
                      className="absolute inset-0 bg-[#111111]"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span
                    className="relative z-10 w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: team.color_hex || '#111111' }}
                  />
                  <span className="relative z-10">{team.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & View Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 mb-10 border-y border-[#e5e4df]">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search team or jersey..."
              className="w-full bg-white border border-[#e5e4df] px-3.5 py-2 pl-9 text-xs text-[#111111] placeholder:text-[#8a8a84] focus:outline-none focus:border-[#111111] transition-colors"
            />
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8a8a84]"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a8a84] hover:text-[#111111] text-xs"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span className="text-[11px] uppercase tracking-[0.14em] text-[#8a8a84]">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'Kit' : 'Kits'}
            </span>

            <div className="inline-flex border border-[#e5e4df] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1 text-[10px] uppercase tracking-[0.14em] font-medium transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#111111] text-white'
                    : 'text-[#52524e] hover:text-[#111111]'
                }`}
              >
                Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('spotlight')}
                className={`px-3 py-1 text-[10px] uppercase tracking-[0.14em] font-medium transition-colors ${
                  viewMode === 'spotlight'
                    ? 'bg-[#111111] text-white'
                    : 'text-[#52524e] hover:text-[#111111]'
                }`}
              >
                Spotlight
              </button>
            </div>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-24">
            <div className="w-7 h-7 border border-[#e5e4df] border-t-[#111111] rounded-full animate-spin" />
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredProducts.length === 0 && (
          <div className="py-20 text-center border border-[#e5e4df] bg-white px-6">
            <p className="text-base font-medium text-[#111111] mb-2">
              No kits matched "{searchQuery}"
            </p>
            <p className="text-xs text-[#8a8a84] mb-6">
              Try clearing your search or selecting all teams.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilter('team', '');
              }}
              className="px-6 py-3 bg-[#111111] text-white text-xs uppercase tracking-[0.16em] font-medium"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Spotlight View */}
        <AnimatePresence mode="wait">
          {!loading && (teamFilter || viewMode === 'spotlight') && spotlightProduct && (
            <TeamSpotlightHero
              key={spotlightProduct.id}
              product={spotlightProduct}
              onBuyNow={handleOpenPayment}
              onBackToAll={() => {
                setFilter('team', '');
                setViewMode('grid');
              }}
            />
          )}
        </AnimatePresence>

        {/* Product Grid — 4-column desktop layout with centered bottom row */}
        {!loading && filteredProducts.length > 0 && (!teamFilter || viewMode === 'grid') && (
          <motion.div
            layout
            className="flex flex-wrap justify-center gap-x-6 gap-y-10"
          >
            <AnimatePresence mode="popLayout">
              {filteredProducts.map((product, i) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={i}
                  onQuickView={setQuickViewProduct}
                  className="w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)] xl:w-[calc(25%-1.125rem)]"
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Style Guide */}
        <ParallaxBlock offsetY={22} scaleRange={[0.98, 1]} className="mt-20 pt-14 border-t border-[#e5e4df]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#8a8a84] mb-2">
                Silhouettes
              </p>
              <EditorialHeading>
                <h2 className="text-2xl sm:text-3xl font-semibold text-[#111111]">
                  Three Ways to Wear Your Team
                </h2>
              </EditorialHeading>
            </div>
            <span className="text-xs text-[#52524e]">
              Round-Neck cut available now (S–3XL) · Collared & Sleeveless coming soon
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {JERSEY_STYLES.map((style) => {
              const isAvailable = style.available !== false;
              return (
                <div
                  key={style.id}
                  className={`p-6 border flex flex-col justify-between ${
                    isAvailable
                      ? 'bg-white/90 backdrop-blur-xs border-[#e5e4df]'
                      : 'bg-[#f4f3ef]/75 border-[#e5e4df] opacity-65'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-mono text-[#8a8a84]">{style.numberStr}</span>
                      <span
                        className={`text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 border ${
                          isAvailable
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-[#d4d3ce] bg-[#ecebe6] text-[#6c6c67]'
                        }`}
                      >
                        {style.tag}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-[#111111] mb-1.5">
                      {style.name}
                    </h3>
                    <p className="text-xs text-[#52524e] leading-relaxed mb-5">
                      {style.description}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#e5e4df] flex items-center justify-between text-[11px] text-[#8a8a84]">
                    <span>{style.collar}</span>
                    <span>{style.sleeves}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </ParallaxBlock>

        {/* Quick View Modal */}
        <QuickViewModal
          product={quickViewProduct}
          isOpen={!!quickViewProduct}
          onClose={() => setQuickViewProduct(null)}
          onProceedToPayment={handleOpenPayment}
        />

        {/* Payment Modal */}
        <PaymentModal
          isOpen={paymentModalState.isOpen}
          onClose={() => setPaymentModalState((prev) => ({ ...prev, isOpen: false }))}
          product={paymentModalState.product}
          selectedStyle={paymentModalState.style}
          selectedSize={paymentModalState.size}
        />
      </div>
    </div>
  );
}
