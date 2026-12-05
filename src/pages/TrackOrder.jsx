import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  formatINR,
  getEstimatedDeliveryRange,
  trackOrderByCredentials,
} from '@/lib/orders';

const STEPS = [
  {
    key: 'pending_verification',
    title: 'Order & UPI Proof Submitted',
    desc: 'We have received your order and payment screenshot.',
  },
  {
    key: 'verified',
    title: 'Payment Verified & In Production',
    desc: 'Your UPI payment is verified and your jersey is being prepared.',
  },
  {
    key: 'delivered',
    title: 'Delivered to Hostel',
    desc: 'Handed over to your VIT Bhopal hostel room.',
  },
];

function getStepIndex(status) {
  if (status === 'delivered') return 2;
  if (status === 'verified') return 1;
  return 0;
}

export default function TrackOrder() {
  const [orderNumber, setOrderNumber] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);

  const handleTrack = async (e) => {
    e.preventDefault();
    const cleanOrder = orderNumber.trim();
    const cleanEmail = email.trim();

    if (cleanOrder.length < 4 || !cleanEmail.includes('@')) {
      setErrorMsg('Please enter both your Order ID and the Email ID used during purchase.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setTrackedOrder(null);

    try {
      const result = await trackOrderByCredentials(cleanOrder, cleanEmail);
      if (!result) {
        setErrorMsg(
          'No matching order found. Please check that both your Order ID and Email ID are correct.'
        );
      } else {
        setTrackedOrder(result);
      }
    } catch (err) {
      console.error('Order tracking failed:', err);
      setErrorMsg('Unable to check order status right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isCancelled = trackedOrder?.status === 'cancelled';
  const activeStep = trackedOrder ? getStepIndex(trackedOrder.status) : 0;

  return (
    <div className="pt-28 pb-20 px-4 min-h-[80vh]">
      <div className="container-hpl max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-2.5">
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#8a8a84] font-medium">
            HPL Order Status
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#111111]">
            Track Your Jersey
          </h1>
          <p className="text-sm text-[#52524e] max-w-md mx-auto">
            Enter your Order ID and the Student Email ID used during purchase to check live verification and delivery progress.
          </p>
        </div>

        {/* Lookup Form */}
        <form
          onSubmit={handleTrack}
          className="bg-white border border-[#e5e4df] p-6 sm:p-8 space-y-5 shadow-xs"
        >
          {errorMsg && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#52524e] mb-1.5">
                Order ID *
              </label>
              <input
                type="text"
                value={orderNumber}
                onChange={(e) => {
                  setOrderNumber(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="e.g. HPL-4821-9034"
                required
                className="w-full px-3.5 py-2.5 bg-[#faf9f6] border border-[#e5e4df] text-[#111111] text-sm font-mono uppercase focus:outline-none focus:border-[#111111] transition-colors"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#52524e] mb-1.5">
                Student Email ID *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="student@vitbhopal.ac.in"
                required
                className="w-full px-3.5 py-2.5 bg-[#faf9f6] border border-[#e5e4df] text-[#111111] text-sm focus:outline-none focus:border-[#111111] transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#111111] text-white text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#2c2c2a] transition-colors disabled:opacity-45"
          >
            {loading ? 'Checking Order...' : 'Track Order →'}
          </button>
        </form>

        {/* Tracked Result */}
        {trackedOrder && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border border-[#e5e4df] p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#e5e4df]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#8a8a84]">
                  Order Reference
                </p>
                <p className="text-lg font-mono font-semibold text-[#111111] mt-0.5">
                  {trackedOrder.orderNumber}
                </p>
                <p className="text-xs text-[#52524e] mt-1">
                  {trackedOrder.productName} · {trackedOrder.style} · Size {trackedOrder.size}
                </p>
                {(trackedOrder.playerName || trackedOrder.playerNumber) && (
                  <p className="text-xs font-mono text-[#111111] mt-0.5">
                    Custom Back:{' '}
                    {[
                      trackedOrder.playerName,
                      trackedOrder.playerNumber ? `#${trackedOrder.playerNumber}` : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  </p>
                )}
              </div>

              <div className="text-left sm:text-right">
                <p className="text-lg font-semibold text-[#111111]">
                  {formatINR(trackedOrder.totalAmount)}
                </p>
                <p className="text-[11px] text-[#8a8a84]">
                  {trackedOrder.hostelBlock ? `${trackedOrder.hostelBlock} · ` : ''}
                  {trackedOrder.createdAt
                    ? new Date(trackedOrder.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })
                    : ''}
                </p>
              </div>
            </div>

            {isCancelled ? (
              <div className="p-4 bg-red-50 border border-red-200 text-red-800 text-xs space-y-1">
                <p className="font-semibold uppercase tracking-wider">Order Cancelled</p>
                <p>
                  This order was marked cancelled (e.g. invalid UTR or unverified payment). Please contact HPL organizers if you believe this is an error.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {STEPS.map((step, idx) => {
                  const completed = idx <= activeStep;
                  const isCurrent = idx === activeStep;

                  return (
                    <div key={step.key} className="flex items-start gap-4">
                      <div className="flex flex-col items-center">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border transition-colors ${
                            completed
                              ? 'bg-[#111111] text-white border-[#111111]'
                              : 'bg-[#faf9f6] text-[#8a8a84] border-[#e5e4df]'
                          }`}
                        >
                          {completed ? '✓' : idx + 1}
                        </div>
                        {idx < STEPS.length - 1 && (
                          <div
                            className={`w-px h-7 mt-1 ${
                              idx < activeStep ? 'bg-[#111111]' : 'bg-[#e5e4df]'
                            }`}
                          />
                        )}
                      </div>

                      <div className="pt-0.5">
                        <p
                          className={`text-sm font-medium ${
                            completed ? 'text-[#111111]' : 'text-[#8a8a84]'
                          }`}
                        >
                          {step.title}
                          {isCurrent && (
                            <span className="ml-2 px-2 py-0.5 text-[10px] uppercase tracking-wider bg-[#f2f1ec] text-[#111111] border border-[#e5e4df]">
                              Current
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[#52524e] mt-0.5">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="pt-4 border-t border-[#e5e4df] text-xs text-[#52524e]">
              <strong className="text-[#111111] font-medium">Estimated Delivery:</strong>{' '}
              {getEstimatedDeliveryRange(trackedOrder.createdAt)} to your VIT Bhopal hostel.
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
