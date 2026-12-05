import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getOrderByNumber, formatINR, getEstimatedDeliveryRange } from '@/lib/orders';
import SectionReveal from '@/components/SectionReveal';

export default function OrderConfirmation() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [order, setOrder] = useState(location.state?.order || null);

  useEffect(() => {
    if (!order && orderNumber) {
      const found = getOrderByNumber(orderNumber);
      if (found) setOrder(found);
    }
  }, [order, orderNumber]);

  const itemSummary =
    order?.items?.map((i) => `${i.productName} (${i.style}, Size ${i.size})`).join(', ') ||
    'Official HPL Jersey';
  const whatsappText = encodeURIComponent(
    `🏆 Just ordered my HPL Official Jersey!\n\nOrder #${orderNumber}\nItem: ${itemSummary}\nAmount: ₹${order?.totalAmount || 450}\n\nCheck out HPL Clothing: ${window.location.origin}/shop`
  );
  const whatsappUrl = `https://wa.me/?text=${whatsappText}`;

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-12 sm:py-20">
      <div className="container-hpl max-w-2xl">
        <SectionReveal>
          <div className="text-center">
            {/* Checkmark */}
            <motion.div
              className="w-16 h-16 border border-[#111111] bg-white flex items-center justify-center mx-auto mb-6"
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#111111"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </motion.div>

            <p className="text-[10px] uppercase tracking-[0.22em] text-[#8a8a84] mb-2">
              Order Recorded
            </p>
            <h1 className="text-3xl sm:text-4xl font-semibold text-[#111111] mb-3">
              Thank You For Your Order
            </h1>
            <p className="text-xs sm:text-sm text-[#52524e] max-w-md mx-auto mb-6">
              Your UPI reference has been submitted for verification and your custom jersey order is queued.
            </p>

            {/* Reference */}
            <div className="inline-flex items-center gap-2.5 px-4 py-2 bg-white border border-[#e5e4df] mb-8">
              <span className="text-[10px] uppercase tracking-[0.16em] text-[#8a8a84]">
                Order Ref
              </span>
              <span className="font-mono font-semibold text-sm text-[#111111]">
                {orderNumber}
              </span>
            </div>

            {/* Receipt */}
            {order && (
              <div className="text-left p-6 sm:p-8 bg-white border border-[#e5e4df] mb-8 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#e5e4df]">
                  <div>
                    <p className="text-[10px] text-[#8a8a84] uppercase tracking-[0.16em] mb-1">
                      Student
                    </p>
                    <p className="font-medium text-[#111111] text-sm">
                      {order.customer?.name}
                    </p>
                    {order.customer?.regNo && (
                      <p className="text-xs text-[#52524e] mt-0.5">
                        Reg No: {order.customer.regNo}
                      </p>
                    )}
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[10px] text-[#8a8a84] uppercase tracking-[0.16em] mb-1">
                      Hostel Delivery
                    </p>
                    <p className="font-medium text-[#111111] text-sm">
                      {order.customer?.hostelBlock}
                    </p>
                    <p className="text-xs text-[#52524e] mt-0.5">
                      Room {order.customer?.roomNo}
                    </p>
                  </div>
                </div>

                {/* Items */}
                <div>
                  <p className="text-[10px] font-medium text-[#8a8a84] uppercase tracking-[0.16em] mb-3">
                    Items
                  </p>
                  <div className="divide-y divide-[#e5e4df] border border-[#e5e4df]">
                    {order.items?.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3.5 bg-[#faf9f6] text-xs"
                      >
                        <div>
                          <p className="font-medium text-[#111111] text-sm">
                            {item.productName}
                          </p>
                          <p className="text-[#52524e] mt-0.5">
                            {item.style} · Size {item.size} · Qty {item.qty}
                          </p>
                          {(item.playerName || item.playerNumber) && (
                            <p className="text-[#111111] font-mono text-[11px] mt-0.5">
                              Custom Back:{' '}
                              {[item.playerName, item.playerNumber ? `#${item.playerNumber}` : '']
                                .filter(Boolean)
                                .join(' ')}
                            </p>
                          )}
                        </div>
                        <span className="font-medium text-sm text-[#111111]">
                          {formatINR(item.price * item.qty)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Summary */}
                <div className="pt-4 border-t border-[#e5e4df] space-y-2 text-xs">
                  <div className="flex justify-between text-[#52524e]">
                    <span>Payment Method</span>
                    <span className="text-[#111111]">UPI (Indian Bank)</span>
                  </div>
                  {order.paymentDetails?.utrNumber && (
                    <div className="flex justify-between text-[#52524e]">
                      <span>UTR / Reference</span>
                      <span className="font-mono text-[#111111]">
                        {order.paymentDetails.utrNumber}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#52524e]">
                    <span>Email</span>
                    <span className="text-[#111111]">{order.customer?.email}</span>
                  </div>
                  <div className="flex justify-between text-[#52524e]">
                    <span>Phone</span>
                    <span className="text-[#111111]">{order.customer?.phone}</span>
                  </div>
                  {order.pricing?.couponApplied && (
                    <>
                      <div className="flex justify-between text-[#52524e]">
                        <span>Coupon ({order.pricing.couponCode}) · Base Price</span>
                        <span className="text-[#111111]">
                          {formatINR(order.pricing.baseSubtotal)}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#52524e]">
                        <span>GST (5%)</span>
                        <span className="text-[#111111]">
                          {formatINR(order.pricing.gstAmount)}
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-[#111111] font-semibold text-sm pt-3 border-t border-[#e5e4df]">
                    <span>Total Paid</span>
                    <span>{formatINR(order.totalAmount)}</span>
                  </div>
                </div>

                <div className="p-4 bg-[#faf9f6] border border-[#e5e4df] text-[11px] text-[#52524e] space-y-1 leading-relaxed">
                  <p>
                    <strong className="text-[#111111] font-medium">Confirmation:</strong> Updates will be sent to {order.customer?.email} and WhatsApp.
                  </p>
                  <p>
                    <strong className="text-[#111111] font-medium">Estimated Delivery:</strong>{' '}
                    {getEstimatedDeliveryRange(order.createdAt)} to your hostel room. Custom orders are non-refundable.
                  </p>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.open(whatsappUrl, '_blank')}
                id="share-whatsapp"
                className="w-full sm:w-auto px-7 py-3.5 bg-[#111111] text-white text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#2c2c2a] transition-colors"
              >
                Share on WhatsApp
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="w-full sm:w-auto px-6 py-3.5 bg-white border border-[#e5e4df] hover:border-[#111111] text-[#111111] text-xs uppercase tracking-[0.16em] font-medium transition-colors"
              >
                Print Receipt
              </button>

              <button
                type="button"
                onClick={() => navigate('/shop')}
                id="continue-shopping"
                className="w-full sm:w-auto px-6 py-3.5 bg-white border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-white text-xs uppercase tracking-[0.16em] font-medium transition-colors"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </SectionReveal>
      </div>
    </div>
  );
}
