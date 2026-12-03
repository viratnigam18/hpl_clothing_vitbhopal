import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTeams } from '@/hooks/useTeams';
import { useProducts } from '@/hooks/useProducts';
import ProductCard from '@/components/ProductCard';
import SectionReveal from '@/components/SectionReveal';
import QuickViewModal from '@/components/QuickViewModal';
import PaymentModal from '@/components/PaymentModal';

export default function TeamPage() {
  const { slug } = useParams();
  const { teams } = useTeams();
  const { products, loading } = useProducts({ teamSlug: slug });

  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [paymentModalState, setPaymentModalState] = useState({
    isOpen: false,
    product: null,
    style: null,
    size: 'L',
  });

  const team = teams.find((t) => t.slug === slug);

  if (!team && !loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <p className="text-sm text-[#52524e]">Team not found</p>
        <Link
          to="/shop"
          className="px-6 py-3 bg-[#111111] text-white text-xs uppercase tracking-[0.16em]"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const teamColor = team?.color_hex || '#111111';

  return (
    <div>
      {/* Editorial Team Hero */}
      <section className="border-b border-[#e5e4df] bg-white/85 backdrop-blur-xs py-14 sm:py-20">
        <div className="container-hpl">
          <div className="mb-8">
            <Link
              to="/shop"
              className="text-[11px] uppercase tracking-[0.16em] text-[#8a8a84] hover:text-[#111111] transition-colors"
            >
              ← All Houses
            </Link>
          </div>

          <div className="flex flex-col md:flex-row md:items-center gap-8 md:gap-12">
            <motion.div
              className="w-28 h-28 sm:w-36 sm:h-36 bg-[#faf9f6] border border-[#e5e4df] p-4 flex items-center justify-center flex-shrink-0"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              {team?.crest_url ? (
                <img
                  src={team.crest_url}
                  alt={team.name}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-2xl font-semibold text-[#111111]">
                  {team?.name?.split(' ').map((w) => w[0]).join('') || '?'}
                </span>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="space-y-3"
            >
              <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-[#8a8a84]">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: teamColor }}
                />
                <span>Official HPL House</span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#111111]">
                {team?.name || 'Loading...'}
              </h1>
              <p className="text-sm text-[#52524e] max-w-lg leading-relaxed">
                Official {team?.name} matchday kit—Round-Neck cut available now across sizes S to 3XL (Collared Polo & Sleeveless coming soon).
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Products */}
      <section className="py-14 sm:py-20">
        <div className="container-hpl">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-7 h-7 border border-[#e5e4df] border-t-[#111111] rounded-full animate-spin" />
            </div>
          ) : products.length > 0 ? (
            <SectionReveal>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
                {products.map((product, i) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={i}
                    onQuickView={setQuickViewProduct}
                  />
                ))}
              </div>
            </SectionReveal>
          ) : (
            <div className="text-center py-20 text-xs uppercase tracking-widest text-[#8a8a84] border border-[#e5e4df] bg-white">
              No products available for this team yet
            </div>
          )}
        </div>
      </section>

      <QuickViewModal
        product={quickViewProduct}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onProceedToPayment={(product, styleObj, size) =>
          setPaymentModalState({
            isOpen: true,
            product,
            style: styleObj,
            size: size || 'L',
          })
        }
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
