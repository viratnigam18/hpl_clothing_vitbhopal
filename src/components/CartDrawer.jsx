import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useCartStore } from '@/store/cartStore';
import { formatPrice } from '@/data/mockData';
import { calculateOrderPricing, formatINR, getEstimatedDeliveryRange } from '@/lib/orders';
import PaymentModal from './PaymentModal';
import MagneticButton from './MagneticButton';
import CouponBox from './CouponBox';

/**
 * Slide-over editorial shopping bag drawer.
 */
export default function CartDrawer() {
  const items = useCartStore((s) => s.items);
  const isOpen = useCartStore((s) => s.isOpen);
  const couponCode = useCartStore((s) => s.couponCode);
  const closeCart = useCartStore((s) => s.closeCart);
  const updateQty = useCartStore((s) => s.updateQty);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const applyCoupon = useCartStore((s) => s.applyCoupon);
  const removeCoupon = useCartStore((s) => s.removeCoupon);

  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const totalCount = items.reduce((sum, item) => sum + item.qty, 0);
  const originalSubtotal = items.reduce(
    (sum, item) => sum + ((item.pricePaise || 45000) / 100) * item.qty,
    0
  );

  const pricing = calculateOrderPricing({
    itemCount: totalCount,
    originalSubtotal,
    couponCode,
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeCart();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeCart]);

  const handleCheckout = () => {
    if (!items.length) return;
    closeCart();
    setCheckoutOpen(true);
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[220] flex justify-end">
            {/* Backdrop */}
            <motion.div
              className="fixed inset-0 bg-black/35 backdrop-blur-xs"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={closeCart}
            />

            {/* Drawer Panel */}
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Shopping bag"
              className="relative z-10 w-full max-w-md bg-[#faf9f6] text-[#111111] border-l border-[#e5e4df] h-full flex flex-col shadow-2xl"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Header */}
              <div className="px-6 py-5 border-b border-[#e5e4df] flex items-center justify-between bg-white">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-[#8a8a84] font-medium">
                    HPL Clothing
                  </p>
                  <h2 className="text-lg font-semibold tracking-tight text-[#111111] mt-0.5">
                    Shopping Bag ({totalCount})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={closeCart}
                  className="w-9 h-9 flex items-center justify-center border border-[#e5e4df] text-[#52524e] hover:text-[#111111] hover:border-[#111111] transition-colors"
                  aria-label="Close bag"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              {/* Cart Items */}
              <div className="flex-1 overflow-y-auto px-6 py-6">
                {items.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12">
                    <div className="w-12 h-12 border border-[#e5e4df] bg-white flex items-center justify-center mb-4 text-[#8a8a84]">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                        <line x1="3" y1="6" x2="21" y2="6" />
                        <path d="M16 10a4 4 0 0 1-8 0" />
                      </svg>
                    </div>
                    <p className="text-sm font-medium text-[#111111] mb-1">
                      Your bag is empty
                    </p>
                    <p className="text-xs text-[#8a8a84] max-w-[240px] mb-6">
                      Explore official jerseys across all 7 VIT Bhopal HPL teams.
                    </p>
                    <Link
                      to="/shop"
                      onClick={closeCart}
                      className="px-6 py-3 bg-[#111111] text-white text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#2c2c2a] transition-colors"
                    >
                      Explore Collection
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-[#e5e4df]">
                    <AnimatePresence mode="popLayout" initial={false}>
                      {items.map((item) => (
                        <motion.div
                          key={item.key}
                          layout
                          initial={{ opacity: 0, x: 18 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 24, height: 0, paddingTop: 0, paddingBottom: 0 }}
                          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                          className="py-5 first:pt-0 flex gap-4 overflow-hidden"
                        >
                          <Link
                            to={`/products/${item.slug}`}
                            onClick={closeCart}
                            className="w-20 h-26 bg-[#f2f1ec] border border-[#e5e4df] overflow-hidden flex-shrink-0"
                          >
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          </Link>

                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="flex items-center gap-1.5 mb-0.5">
                                    <span
                                      className="w-1.5 h-1.5 rounded-full"
                                      style={{ backgroundColor: item.teamColor }}
                                    />
                                    <span className="text-[10px] uppercase tracking-[0.14em] text-[#8a8a84]">
                                      {item.teamName}
                                    </span>
                                  </div>
                                  <Link
                                    to={`/products/${item.slug}`}
                                    onClick={closeCart}
                                    className="text-sm font-medium text-[#111111] hover:underline block truncate"
                                  >
                                    {item.name}
                                  </Link>
                                </div>
                                <span className="text-sm font-medium text-[#111111] whitespace-nowrap">
                                  {pricing.couponApplied
                                    ? formatINR(pricing.unitPrice * item.qty)
                                    : formatPrice(item.pricePaise * item.qty)}
                                </span>
                              </div>

                              <p className="text-xs text-[#52524e] mt-1">
                                {item.styleShortName || item.styleName} · Size {item.size}
                              </p>
                            </div>

                            <div className="flex items-center justify-between mt-3">
                              {/* Stepper */}
                              <div className="inline-flex items-center border border-[#e5e4df] bg-white">
                                <button
                                  type="button"
                                  onClick={() => updateQty(item.key, item.qty - 1)}
                                  className="w-7 h-7 flex items-center justify-center text-xs text-[#52524e] hover:text-[#111111] hover:bg-[#f2f1ec] transition-colors"
                                  aria-label="Decrease quantity"
                                >
                                  −
                                </button>
                                <span className="w-8 text-center text-xs font-medium text-[#111111]">
                                  {item.qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQty(item.key, item.qty + 1)}
                                  className="w-7 h-7 flex items-center justify-center text-xs text-[#52524e] hover:text-[#111111] hover:bg-[#f2f1ec] transition-colors"
                                  aria-label="Increase quantity"
                                >
                                  +
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => removeItem(item.key)}
                                className="text-[11px] uppercase tracking-wider text-[#8a8a84] hover:text-[#111111] underline underline-offset-4 transition-colors"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>

              {/* Footer / Checkout */}
              {items.length > 0 && (
                <div className="p-6 border-t border-[#e5e4df] bg-white space-y-4">
                  <CouponBox
                    compact
                    appliedCode={couponCode}
                    onApply={applyCoupon}
                    onRemove={removeCoupon}
                  />

                  <div className="space-y-1.5">
                    {pricing.couponApplied ? (
                      <>
                        <div className="flex items-center justify-between text-xs text-[#52524e]">
                          <span>Discounted Base Price ({totalCount} {totalCount > 1 ? 'jerseys' : 'jersey'})</span>
                          <span className="flex items-center gap-2">
                            <span className="line-through text-[#8a8a84]">
                              {formatINR(pricing.originalSubtotal)}
                            </span>
                            <span className="text-[#111111] font-medium">
                              {formatINR(pricing.baseSubtotal)}
                            </span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-xs text-[#52524e]">
                          <span>GST (5%)</span>
                          <span className="text-[#111111] font-medium">
                            {formatINR(pricing.gstAmount)}
                          </span>
                        </div>
                      </>
                    ) : null}

                    <div className="flex items-center justify-between text-xs text-[#52524e]">
                      <span>Campus Hostel Delivery</span>
                      <span>Complimentary</span>
                    </div>
                    <div className="flex items-center justify-between text-base font-semibold text-[#111111] pt-1 border-t border-[#e5e4df]">
                      <span>{pricing.couponApplied ? 'Total' : 'Subtotal'}</span>
                      <span>{formatINR(pricing.finalTotal)}</span>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#8a8a84] leading-relaxed">
                    Made to order · Estimated Delivery: {getEstimatedDeliveryRange()} to your VIT Bhopal hostel room · Direct UPI verification.
                  </p>

                  <div className="space-y-2">
                    <MagneticButton
                      type="button"
                      variant="primary"
                      onClick={handleCheckout}
                      className="w-full py-3.5"
                    >
                      Proceed to Checkout · {formatINR(pricing.finalTotal)}
                    </MagneticButton>
                    <button
                      type="button"
                      onClick={clearCart}
                      className="w-full py-2 text-[11px] uppercase tracking-[0.16em] text-[#8a8a84] hover:text-[#111111] transition-colors"
                    >
                      Clear Bag
                    </button>
                  </div>
                </div>
              )}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Cart Checkout Payment Modal */}
      <PaymentModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        cartItems={items}
        initialCoupon={couponCode}
        onOrderSuccess={() => clearCart()}
      />
    </>
  );
}
