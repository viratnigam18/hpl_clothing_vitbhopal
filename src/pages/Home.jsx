import { useState, useRef, useMemo } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { useProducts } from '@/hooks/useProducts';
import { useTeams } from '@/hooks/useTeams';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { JERSEY_STYLES, getProductsWithDetails } from '@/data/mockData';
import { useTransitionStore } from '@/store/transitionStore';
import { useThemeStore } from '@/store/themeStore';
import CollectionCarousel from '@/components/CollectionCarousel';
import SectionReveal from '@/components/SectionReveal';
import MagneticButton from '@/components/MagneticButton';
import { ParallaxBlock, EditorialHeading } from '@/components/MotionPrimitives';
import QuickViewModal from '@/components/QuickViewModal';
import PaymentModal from '@/components/PaymentModal';

function pickRandomJerseys(list, count = 3) {
  const pool = [...list];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

export default function Home() {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { products } = useProducts();
  const { teams } = useTeams();
  const triggerTransition = useTransitionStore((s) => s.triggerTransition);
  const isDarkTheme = useThemeStore((s) => s.theme === 'dark');

  // Pick 3 unique random jerseys once per page load/mount
  const [initialHeroSlugs] = useState(() =>
    pickRandomJerseys(getProductsWithDetails(), 3).map((p) => p.slug)
  );

  const heroJerseys = useMemo(() => {
    const source = products.length ? products : getProductsWithDetails();
    return initialHeroSlugs
      .map((slug) => source.find((p) => p.slug === slug))
      .filter(Boolean);
  }, [products, initialHeroSlugs]);

  const handleHeroCardClick = (e, product) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    triggerTransition(product);
  };

  const heroRef = useRef(null);
  const statementRef = useRef(null);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const heroCopyY = useTransform(heroScroll, [0, 1], [0, -48]);
  const heroCopyOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.25]);
  const heroMainImgY = useTransform(heroScroll, [0, 1], [0, -34]);
  const heroSideColY = useTransform(heroScroll, [0, 1], [0, 34]);

  const { scrollYProgress: statementScroll } = useScroll({
    target: statementRef,
    offset: ['start end', 'end start'],
  });
  const statementScale = useTransform(statementScroll, [0, 0.5, 1], [0.93, 1, 0.96]);
  const statementX = useTransform(statementScroll, [0, 1], [28, -28]);

  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [paymentModalState, setPaymentModalState] = useState({
    isOpen: false,
    product: null,
    style: null,
    size: 'L',
  });

  const featuredProducts = products.filter((p) => p.is_bestseller);

  const handleDirectPayment = (product, styleObj, size) => {
    setPaymentModalState({
      isOpen: true,
      product,
      style: styleObj,
      size: size || 'L',
    });
  };

  return (
    <div>
      {/* ====== FULL-BLEED EDITORIAL HERO ====== */}
      <section
        ref={heroRef}
        className="relative border-b border-[#e5e4df] overflow-hidden"
      >
        {/* Subtle readability wash over fixed 3D canvas */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDarkTheme
              ? 'radial-gradient(ellipse 68% 85% at 24% 48%, rgba(9, 9, 11, 0.88) 24%, rgba(9, 9, 11, 0.52) 68%, rgba(9, 9, 11, 0.08) 100%)'
              : 'radial-gradient(ellipse 68% 85% at 24% 48%, rgba(250, 249, 246, 0.9) 22%, rgba(250, 249, 246, 0.42) 68%, rgba(250, 249, 246, 0.05) 100%)',
          }}
        />

        <div className="container-hpl relative z-10 py-10 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center min-h-[72vh]">
            {/* Left: Editorial Copy + Single High-Contrast CTA */}
            <motion.div
              style={prefersReduced ? {} : { y: heroCopyY, opacity: heroCopyOpacity }}
              className="lg:col-span-6 space-y-6 lg:pr-6 will-change-transform"
            >
              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="inline-flex items-center gap-2.5 text-[10px] uppercase tracking-[0.22em] text-[#52524e] font-medium"
              >
                <span className="w-6 h-px bg-[#111111]" />
                <span>VIT Bhopal · Official Archive</span>
              </motion.div>

              <motion.h1
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="text-4xl sm:text-6xl xl:text-7xl font-semibold tracking-[-0.03em] text-[#111111] leading-[1.02]"
              >
                Wear Your Team.
                <br />
                Own The Field.
              </motion.h1>

              <motion.p
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="text-sm sm:text-base text-[#52524e] max-w-md leading-relaxed"
              >
                Official matchday jerseys for all seven Hostel Premier League houses. Available in Round Neck now—Collared Polo & Sleeveless coming soon.
              </motion.p>

              <motion.div
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="pt-2"
              >
                <MagneticButton
                  id="hero-shop-cta"
                  variant="primary"
                  onClick={() => navigate('/shop')}
                >
                  <span>Explore Collection</span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </MagneticButton>
              </motion.div>

              {/* Editorial Specs Strip */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.65, delay: 0.34 }}
                className="pt-6 border-t border-[#e5e4df] grid grid-cols-3 gap-4 max-w-md text-xs"
              >
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#8a8a84]">Houses</p>
                  <p className="font-medium text-[#111111] mt-0.5">7 Official Kits</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#8a8a84]">Silhouettes</p>
                  <p className="font-medium text-[#111111] mt-0.5">Round Neck Live</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#8a8a84]">Flat Price</p>
                  <p className="font-medium text-[#111111] mt-0.5">₹450 · All Sizes</p>
                </div>
              </motion.div>
            </motion.div>

            {/* Right: Parallax Editorial Photography Grid (3 randomized jerseys) */}
            <motion.div
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 grid grid-cols-12 gap-3 sm:gap-4"
            >
              {heroJerseys[0] && (
                <motion.div
                  style={prefersReduced ? {} : { y: heroMainImgY }}
                  className="col-span-8 will-change-transform"
                >
                  <Link
                    to={`/products/${heroJerseys[0].slug}`}
                    onClick={(e) => handleHeroCardClick(e, heroJerseys[0])}
                    className="block aspect-[3/4] bg-[#f2f1ec] border border-[#e5e4df] overflow-hidden group relative"
                  >
                    <img
                      src={heroJerseys[0].images?.[0]?.url}
                      alt={heroJerseys[0].name}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div className="absolute bottom-3 left-3 px-3 py-1.5 bg-white/92 backdrop-blur-xs border border-[#e5e4df] text-[10px] uppercase tracking-[0.16em] font-medium text-[#111111]">
                      01 · {heroJerseys[0].team?.name || heroJerseys[0].name}
                    </div>
                  </Link>
                </motion.div>
              )}

              <motion.div
                style={prefersReduced ? {} : { y: heroSideColY }}
                className="col-span-4 flex flex-col gap-3 sm:gap-4 will-change-transform"
              >
                {heroJerseys.slice(1, 3).map((jersey) => (
                  <Link
                    key={jersey.id}
                    to={`/products/${jersey.slug}`}
                    onClick={(e) => handleHeroCardClick(e, jersey)}
                    className="flex-1 aspect-[3/4] bg-[#f2f1ec] border border-[#e5e4df] overflow-hidden group relative"
                  >
                    <img
                      src={jersey.images?.[0]?.url}
                      alt={jersey.name}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                  </Link>
                ))}
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ====== SCROLL-SCRUBBED EDITORIAL STATEMENT BAND ====== */}
      <section
        ref={statementRef}
        className="py-12 sm:py-16 border-b border-[#e5e4df] bg-white/75 backdrop-blur-xs overflow-hidden"
      >
        <motion.div
          style={prefersReduced ? {} : { scale: statementScale, x: statementX }}
          className="container-hpl flex flex-wrap items-center justify-between gap-4 will-change-transform"
        >
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#8a8a84] font-medium">
            Hostel Premier League · VIT Bhopal
          </p>
          <p className="text-lg sm:text-2xl lg:text-3xl font-semibold tracking-tight text-[#111111]">
            Designed for Matchday. Built for Campus.
          </p>
        </motion.div>
      </section>

      {/* ====== OFFICIAL COLLECTION — CENTER-FOCUS SLIDESHOW ====== */}
      {featuredProducts.length > 0 && (
        <section className="py-16 sm:py-24 overflow-hidden">
          <div className="container-hpl">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 mb-8 border-b border-[#e5e4df]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#8a8a84] mb-2">
                  Official Matchday Kits
                </p>
                <EditorialHeading>
                  <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-[#111111]">
                    Official Collection
                  </h2>
                </EditorialHeading>
              </div>

              <Link
                to="/shop"
                className="text-xs uppercase tracking-[0.16em] font-medium text-[#111111] hover:underline underline-offset-4 inline-flex items-center gap-2"
              >
                <span>View All Kits</span>
                <span>→</span>
              </Link>
            </div>
          </div>

          <CollectionCarousel
            products={featuredProducts}
            onQuickView={setQuickViewProduct}
          />
        </section>
      )}

      {/* ====== SEVEN HOUSES EDITORIAL DIRECTORY ====== */}
      <section className="py-16 sm:py-24 bg-white/82 backdrop-blur-xs border-y border-[#e5e4df]">
        <div className="container-hpl">
          <ParallaxBlock offsetY={24} scaleRange={[0.98, 1]}>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#8a8a84] mb-2">
                  The League
                </p>
                <EditorialHeading>
                  <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111111]">
                    Seven Houses. One Identity.
                  </h2>
                </EditorialHeading>
              </div>
              <Link
                to="/about"
                className="text-xs uppercase tracking-[0.16em] text-[#52524e] hover:text-[#111111] underline underline-offset-4"
              >
                Read League Story
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {teams.map((team, idx) => (
                <SectionReveal key={team.id} delay={idx * 0.04}>
                  <Link
                    to={`/teams/${team.slug}`}
                    className="group flex flex-col items-center text-center p-5 bg-[#faf9f6]/90 border border-[#e5e4df] hover:border-[#111111] transition-colors h-full"
                  >
                    <div className="w-14 h-14 flex items-center justify-center mb-3">
                      {team.crest_url ? (
                        <img
                          src={team.crest_url}
                          alt={team.name}
                          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-108"
                          loading="lazy"
                        />
                      ) : (
                        <span
                          className="w-6 h-6 rounded-full"
                          style={{ backgroundColor: team.color_hex }}
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 mt-auto">
                      <span
                        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: team.color_hex }}
                      />
                      <span className="text-xs font-medium text-[#111111] group-hover:underline underline-offset-4">
                        {team.name}
                      </span>
                    </div>
                  </Link>
                </SectionReveal>
              ))}
            </div>
          </ParallaxBlock>
        </div>
      </section>

      {/* ====== THREE SILHOUETTES SPECIFICATION ====== */}
      <section className="py-16 sm:py-24">
        <div className="container-hpl">
          <ParallaxBlock offsetY={26} scaleRange={[0.98, 1]}>
            <div className="max-w-xl mb-12">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#8a8a84] mb-2">
                Tailored Fit
              </p>
              <EditorialHeading>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#111111] mb-3">
                  Three Silhouettes. Flat ₹450.
                </h2>
              </EditorialHeading>
              <p className="text-sm text-[#52524e] leading-relaxed">
                Round-Neck jerseys are live to order now across all seven houses, with Collared Polo and Sleeveless silhouettes coming soon.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {JERSEY_STYLES.map((style, i) => {
                const isAvailable = style.available !== false;
                return (
                  <SectionReveal key={style.id} delay={i * 0.06}>
                    <div
                      className={`p-7 border transition-colors flex flex-col justify-between h-full ${
                        isAvailable
                          ? 'bg-white/90 backdrop-blur-xs border-[#e5e4df] hover:border-[#cfcec7]'
                          : 'bg-[#f4f3ef]/75 border-[#e5e4df] opacity-65'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-6">
                          <span className="text-xs font-mono text-[#8a8a84]">
                            {style.numberStr}
                          </span>
                          <span
                            className={`text-[10px] uppercase tracking-[0.16em] px-2.5 py-1 border ${
                              isAvailable
                                ? 'border-[#111111] bg-[#111111] text-white'
                                : 'border-[#d4d3ce] bg-[#ecebe6] text-[#6c6c67]'
                            }`}
                          >
                            {style.tag}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-[#111111] mb-2">
                          {style.name}
                        </h3>
                        <p className="text-xs text-[#52524e] leading-relaxed mb-6">
                          {style.description}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#e5e4df] flex items-center justify-between text-[11px] text-[#8a8a84]">
                        <span>{style.collar}</span>
                        <span>{style.sleeves}</span>
                      </div>
                    </div>
                  </SectionReveal>
                );
              })}
            </div>
          </ParallaxBlock>
        </div>
      </section>

      <QuickViewModal
        product={quickViewProduct}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onProceedToPayment={handleDirectPayment}
      />

      <PaymentModal
        isOpen={paymentModalState.isOpen}
        onClose={() => setPaymentModalState((prev) => ({ ...prev, isOpen: false }))}
        product={paymentModalState.product}
        selectedStyle={paymentModalState.style}
        selectedSize={paymentModalState.size}
      />
    </div>
  );
}
