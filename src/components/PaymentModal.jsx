import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  PAYMENT_CONFIG,
  calculateOrderPricing,
  createOrder,
  fetchAllCoupons,
  formatINR,
  getCouponByCode,
  getEstimatedDeliveryRange,
  normalizeCouponCode,
} from '@/lib/orders';
import CouponBox from './CouponBox';

export default function PaymentModal({
  isOpen,
  onClose,
  product,
  selectedStyle,
  selectedSize,
  playerName = '',
  playerNumber = '',
  initialCoupon = '',
  onOrderSuccess,
}) {
  const navigate = useNavigate();

  // Wizard step: 'details' | 'payment'
  const [step, setStep] = useState('details');

  // Form state
  const [formData, setFormData] = useState({
    buyerName: '',
    email: '',
    phone: '',
    regNo: '',
    hostelType: '',
    hostelBlock: '',
    hostelWing: '',
    otherLocation: '',
    roomNo: '',
    utrNumber: '',
    playerName: playerName || '',
    playerNumber: playerNumber || '',
  });

  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [screenshotPreview, setScreenshotPreview] = useState(null);
  const [copiedField, setCopiedField] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setStep('details');
    setErrorMsg('');
    setFormData((prev) => ({
      ...prev,
      playerName: playerName || prev.playerName || '',
      playerNumber: playerNumber || prev.playerNumber || '',
    }));
    fetchAllCoupons().finally(() => {
      const normalizedInit = normalizeCouponCode(initialCoupon);
      const found = normalizedInit ? getCouponByCode(normalizedInit) : null;
      setAppliedCoupon(found && found.isActive ? normalizedInit : '');
    });
  }, [isOpen, initialCoupon, playerName, playerNumber]);

  if (!isOpen) return null;

  const pricing = calculateOrderPricing({
    itemCount: 1,
    originalSubtotal: PAYMENT_CONFIG.jerseyPrice,
    couponCode: appliedCoupon,
  });

  const handleApplyCoupon = (rawCode) => {
    const normalized = normalizeCouponCode(rawCode);
    const coupon = getCouponByCode(normalized);
    if (!coupon) {
      return { ok: false, message: 'Invalid coupon code' };
    }
    if (!coupon.isActive) {
      return { ok: false, message: 'This promo code is currently paused or expired' };
    }
    setAppliedCoupon(normalized);
    return { ok: true, code: normalized };
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon('');
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleCopy = (text, fieldName) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result;
      if (!rawDataUrl) return;

      const img = new Image();
      img.onload = () => {
        try {
          const MAX_DIM = 800;
          let width = img.width;
          let height = img.height;

          if (width > MAX_DIM || height > MAX_DIM) {
            if (width > height) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            } else {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          setScreenshotPreview(compressedDataUrl);
        } catch {
          setScreenshotPreview(rawDataUrl);
        }
      };
      img.onerror = () => {
        setScreenshotPreview(rawDataUrl);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const validateStep1 = () => {
    if (!formData.buyerName.trim()) {
      setErrorMsg('Please enter your full name');
      return false;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setErrorMsg('Please enter a valid email address for order confirmation');
      return false;
    }
    if (!formData.phone.trim() || formData.phone.trim().length < 10) {
      setErrorMsg('Please enter a valid 10-digit WhatsApp/phone number');
      return false;
    }
    if (!formData.regNo.trim() || formData.regNo.trim().length < 4) {
      setErrorMsg('Please enter your College Registration No. / Student ID (needed to track your order)');
      return false;
    }
    if (!formData.hostelType) {
      setErrorMsg('Please select Boys Hostel, Girls Hostel, or Other');
      return false;
    }
    if (formData.hostelType === 'Other') {
      if (!formData.otherLocation.trim()) {
        setErrorMsg('Please specify your delivery location / address');
        return false;
      }
    } else {
      if (!formData.hostelBlock) {
        setErrorMsg('Please select your Hostel Block');
        return false;
      }
      if (formData.hostelBlock === 'Other' && !formData.otherLocation.trim()) {
        setErrorMsg('Please specify your Hostel Block name');
        return false;
      }
      if (!formData.hostelWing) {
        setErrorMsg('Please select your Hostel Wing (A, B, C, etc.)');
        return false;
      }
      if (!formData.roomNo.trim()) {
        setErrorMsg('Please enter your Room Number');
        return false;
      }
    }
    setErrorMsg('');
    return true;
  };

  const handleProceedToPayment = (e) => {
    e.preventDefault();
    if (validateStep1()) {
      setStep('payment');
    }
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    if (!formData.utrNumber.trim() || formData.utrNumber.trim().length < 6) {
      setErrorMsg('Please enter the valid UPI Transaction / UTR number from your payment app');
      return;
    }

    if (!screenshotPreview) {
      setErrorMsg('Please upload your UPI payment screenshot before placing the order');
      return;
    }

    if (!termsAccepted) {
      setErrorMsg('Please accept the Terms & Conditions: No Refund/Return policy and 5–7 days delivery timeline.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const styleName = selectedStyle?.name || 'Round-Neck Jersey';
      const resolvedUnitPrice = pricing.couponApplied
        ? pricing.finalUnitPrice
        : PAYMENT_CONFIG.jerseyPrice;

      const formattedHostel =
        formData.hostelType === 'Other'
          ? `Other · ${formData.otherLocation.trim()}`
          : `${formData.hostelType} · ${
              formData.hostelBlock === 'Other'
                ? formData.otherLocation.trim()
                : formData.hostelBlock
            }${
              formData.hostelWing && formData.hostelWing !== 'N/A'
                ? ` · Wing ${formData.hostelWing}`
                : ''
            }`;

      const order = await createOrder({
        buyerName: formData.buyerName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        regNo: formData.regNo.trim(),
        hostelBlock: formattedHostel,
        roomNo: formData.roomNo.trim() || 'N/A',
        utrNumber: formData.utrNumber.trim(),
        screenshotUrl: screenshotPreview,
        productName: product?.name || 'HPL Jersey',
        productSlug: product?.slug || '',
        teamName: product?.team?.name || 'HPL',
        style: styleName,
        size: selectedSize || 'M',
        playerName: formData.playerName.trim().toUpperCase(),
        playerNumber: formData.playerNumber.trim(),
        price: resolvedUnitPrice,
        totalAmount: pricing.finalTotal,
        pricing: pricing.couponApplied
          ? {
              couponApplied: true,
              couponCode: pricing.couponCode,
              baseSubtotal: pricing.baseSubtotal,
              gstAmount: pricing.gstAmount,
              gstRate: pricing.gstRate,
              originalSubtotal: pricing.originalSubtotal,
              discountSaved: pricing.discountSaved,
            }
          : null,
      });

      onOrderSuccess?.();
      onClose();
      navigate(`/order-confirmation/${order.orderNumber}`, {
        state: { order },
      });
    } catch (err) {
      console.error('Order creation failed:', err);
      setErrorMsg('Failed to record order. Please try again or reach out to support.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const paymentNote = `HPL ${product?.team?.name || ''} Jersey (${selectedSize || 'M'})`;

  const upiIntentUrl = `upi://pay?pa=${PAYMENT_CONFIG.upiId}&pn=${encodeURIComponent(
    PAYMENT_CONFIG.accountHolder
  )}&am=${pricing.finalTotal}&cu=INR&tn=${encodeURIComponent(paymentNote)}`;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[250] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />

        {/* Modal Window */}
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="HPL Official Checkout"
          className="relative w-full max-w-xl md:max-w-3xl lg:max-w-4xl bg-[#faf9f6] text-[#111111] border border-[#e5e4df] shadow-2xl overflow-hidden z-10 my-auto flex flex-col max-h-[92vh]"
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 sm:px-7 py-4 border-b border-[#e5e4df] bg-white">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#8a8a84]">
                HPL Official Checkout
              </p>
              <h2 className="text-lg sm:text-xl font-semibold text-[#111111] mt-0.5">
                {step === 'details' ? '01 · Delivery Details' : '02 · Scan & Pay via UPI'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 border border-[#e5e4df] bg-white flex items-center justify-center text-[#52524e] hover:text-[#111111] hover:border-[#111111] transition-colors"
              aria-label="Close modal"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          {/* Order Summary Strip */}
          <div className="px-5 sm:px-7 py-3 bg-[#f2f1ec] border-b border-[#e5e4df] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: product?.team?.color_hex || '#111111' }}
              />
              <span className="font-medium text-[#111111] truncate max-w-[170px] sm:max-w-xs">
                {product?.name}
              </span>
              <span className="text-[#8a8a84]">·</span>
              <span className="text-[#52524e]">{selectedStyle?.name}</span>
              <span className="text-[#8a8a84]">·</span>
              <span className="px-2 py-0.5 bg-white font-medium text-[#111111] border border-[#e5e4df]">
                {selectedSize}
              </span>
              {(formData.playerName || formData.playerNumber) && (
                <>
                  <span className="text-[#8a8a84]">·</span>
                  <span className="px-2 py-0.5 bg-white font-mono text-[11px] font-medium text-[#111111] border border-[#e5e4df]">
                    {[formData.playerName, formData.playerNumber ? `#${formData.playerNumber}` : ''].filter(Boolean).join(' ')}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2.5 ml-auto">
              {pricing.couponApplied && (
                <span className="text-xs text-[#8a8a84] line-through">
                  {formatINR(pricing.originalSubtotal)}
                </span>
              )}
              <span className="font-semibold text-base text-[#111111]">
                {formatINR(pricing.finalTotal)}
              </span>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="p-5 sm:p-7 overflow-y-auto space-y-5 flex-1">
            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* STEP 1: DETAILS */}
            {step === 'details' && (
              <form onSubmit={handleProceedToPayment} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-medium text-[#52524e] uppercase tracking-[0.14em] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    name="buyerName"
                    value={formData.buyerName}
                    onChange={handleInputChange}
                    placeholder="Enter your name"
                    required
                    className="w-full px-3.5 py-2.5 bg-white border border-[#e5e4df] text-[#111111] text-sm focus:outline-none focus:border-[#111111] transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-medium text-[#52524e] uppercase tracking-[0.14em] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="student@vitbhopal.ac.in"
                      required
                      className="w-full px-3.5 py-2.5 bg-white border border-[#e5e4df] text-[#111111] text-sm focus:outline-none focus:border-[#111111] transition-colors"
                    />
                    <p className="text-[10px] text-[#8a8a84] mt-1">
                      Receipt & confirmation updates will be sent here.
                    </p>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#52524e] uppercase tracking-[0.14em] mb-1.5">
                      WhatsApp / Phone *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      placeholder="10-digit mobile number"
                      required
                      className="w-full px-3.5 py-2.5 bg-white border border-[#e5e4df] text-[#111111] text-sm focus:outline-none focus:border-[#111111] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#52524e] uppercase tracking-[0.14em] mb-1.5">
                    College Registration No / Student ID *
                  </label>
                  <input
                    type="text"
                    name="regNo"
                    value={formData.regNo}
                    onChange={handleInputChange}
                    placeholder="e.g. 23BCE10452"
                    required
                    className="w-full px-3.5 py-2.5 bg-white border border-[#e5e4df] text-[#111111] text-sm uppercase focus:outline-none focus:border-[#111111] transition-colors"
                  />
                  <p className="text-[10px] text-[#8a8a84] mt-1">
                    Required to verify & track your order status later.
                  </p>
                </div>

                {/* Hostel Delivery Details */}
                <div className="p-4 bg-white border border-[#e5e4df] space-y-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#111111]">
                    Hostel Delivery Location
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-[#52524e] uppercase tracking-[0.14em] mb-1.5">
                        Hostel Category *
                      </label>
                      <select
                        name="hostelType"
                        value={formData.hostelType}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData((prev) => ({
                            ...prev,
                            hostelType: val,
                            hostelBlock: '',
                            hostelWing: '',
                            otherLocation: '',
                          }));
                          if (errorMsg) setErrorMsg('');
                        }}
                        required
                        className="w-full px-3.5 py-2.5 bg-[#faf9f6] border border-[#e5e4df] text-[#111111] text-sm focus:outline-none focus:border-[#111111] transition-colors"
                      >
                        <option value="">Select Hostel Type</option>
                        <option value="Boys Hostel">Boys Hostel</option>
                        <option value="Girls Hostel">Girls Hostel</option>
                        <option value="Other">Other (Day Scholar / Outside)</option>
                      </select>
                    </div>

                    {formData.hostelType === 'Other' ? (
                      <div>
                        <label className="block text-[11px] font-medium text-[#52524e] uppercase tracking-[0.14em] mb-1.5">
                          Specify Location / Address *
                        </label>
                        <input
                          type="text"
                          name="otherLocation"
                          value={formData.otherLocation}
                          onChange={handleInputChange}
                          placeholder="e.g. Day Scholar / Kothri / Ashta"
                          required
                          className="w-full px-3.5 py-2.5 bg-[#faf9f6] border border-[#e5e4df] text-[#111111] text-sm focus:outline-none focus:border-[#111111] transition-colors"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[11px] font-medium text-[#52524e] uppercase tracking-[0.14em] mb-1.5">
                          Hostel Block *
                        </label>
                        <select
                          name="hostelBlock"
                          value={formData.hostelBlock}
                          onChange={handleInputChange}
                          required
                          className="w-full px-3.5 py-2.5 bg-[#faf9f6] border border-[#e5e4df] text-[#111111] text-sm focus:outline-none focus:border-[#111111] transition-colors"
                        >
                          <option value="">Select Block</option>
                          <option value="Block 1">Block 1</option>
                          <option value="Block 2">Block 2</option>
                          <option value="Block 3">Block 3</option>
                          <option value="Block 4">Block 4</option>
                          <option value="Block 5">Block 5</option>
                          <option value="Block 6">Block 6</option>
                          <option value="Block 7">Block 7</option>
                          <option value="Block 8">Block 8</option>
                          <option value="Other">Other Block</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {formData.hostelType !== 'Other' && formData.hostelBlock === 'Other' && (
                    <div>
                      <label className="block text-[11px] font-medium text-[#52524e] uppercase tracking-[0.14em] mb-1.5">
                        Specify Block Name *
                      </label>
                      <input
                        type="text"
                        name="otherLocation"
                        value={formData.otherLocation}
                        onChange={handleInputChange}
                        placeholder="Enter hostel block name"
                        required
                        className="w-full px-3.5 py-2.5 bg-[#faf9f6] border border-[#e5e4df] text-[#111111] text-sm focus:outline-none focus:border-[#111111] transition-colors"
                      />
                    </div>
                  )}

                  {formData.hostelType !== 'Other' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#52524e] uppercase tracking-[0.14em] mb-1.5">
                          Hostel Wing *
                        </label>
                        <select
                          name="hostelWing"
                          value={formData.hostelWing}
                          onChange={handleInputChange}
                          required
                          className="w-full px-3.5 py-2.5 bg-[#faf9f6] border border-[#e5e4df] text-[#111111] text-sm focus:outline-none focus:border-[#111111] transition-colors"
                        >
                          <option value="">Select Wing</option>
                          <option value="A">Wing A</option>
                          <option value="B">Wing B</option>
                          <option value="C">Wing C</option>
                          <option value="D">Wing D</option>
                          <option value="N/A">No Wing / N/A</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-[#52524e] uppercase tracking-[0.14em] mb-1.5">
                          Room Number *
                        </label>
                        <input
                          type="text"
                          name="roomNo"
                          value={formData.roomNo}
                          onChange={handleInputChange}
                          placeholder="e.g. 314"
                          required
                          className="w-full px-3.5 py-2.5 bg-[#faf9f6] border border-[#e5e4df] text-[#111111] text-sm focus:outline-none focus:border-[#111111] transition-colors"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Custom Player Name & Number (Back Printing) */}
                <div className="p-4 bg-white border border-[#e5e4df] space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#111111]">
                      Custom Jersey Back Printing (Optional · Free)
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label className="block text-[11px] font-medium text-[#52524e] uppercase tracking-[0.14em] mb-1.5">
                        Player Name
                      </label>
                      <input
                        type="text"
                        maxLength={14}
                        value={formData.playerName}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            playerName: e.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, ''),
                          }))
                        }
                        placeholder="e.g. VIRAT"
                        className="w-full px-3.5 py-2.5 bg-[#faf9f6] border border-[#e5e4df] text-[#111111] text-sm font-mono uppercase focus:outline-none focus:border-[#111111] transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#52524e] uppercase tracking-[0.14em] mb-1.5">
                        Number
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={2}
                        value={formData.playerNumber}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            playerNumber: e.target.value.replace(/[^0-9]/g, ''),
                          }))
                        }
                        placeholder="18"
                        className="w-full px-3.5 py-2.5 bg-[#faf9f6] border border-[#e5e4df] text-[#111111] text-sm font-mono text-center focus:outline-none focus:border-[#111111] transition-colors"
                      />
                    </div>
                  </div>
                </div>

                {/* Coupon & Price Breakdown */}
                <div className="p-4 bg-white border border-[#e5e4df] space-y-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#111111]">
                    Coupon & Order Summary
                  </p>

                  <CouponBox
                    appliedCode={pricing.couponApplied ? pricing.couponCode : ''}
                    onApply={handleApplyCoupon}
                    onRemove={handleRemoveCoupon}
                  />

                  <div className="pt-2 border-t border-[#e5e4df] space-y-1.5 text-xs">
                    {pricing.couponApplied ? (
                      <>
                        <div className="flex justify-between text-[#52524e]">
                          <span>Discounted Base Price (1 jersey)</span>
                          <span className="flex items-center gap-2">
                            <span className="line-through text-[#8a8a84]">
                              {formatINR(pricing.originalSubtotal)}
                            </span>
                            <span className="text-[#111111] font-medium">
                              {formatINR(pricing.baseSubtotal)}
                            </span>
                          </span>
                        </div>
                        <div className="flex justify-between text-[#52524e]">
                          <span>GST (5%)</span>
                          <span className="text-[#111111] font-medium">
                            {formatINR(pricing.gstAmount)}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-between text-[#52524e]">
                        <span>Subtotal (1 item)</span>
                        <span className="text-[#111111] font-medium">
                          {formatINR(pricing.baseSubtotal)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#111111] font-semibold text-sm pt-1 border-t border-[#e5e4df]">
                      <span>Final Total</span>
                      <span>{formatINR(pricing.finalTotal)}</span>
                    </div>
                  </div>
                </div>

                {/* Policy */}
                <div className="p-3.5 bg-white border border-[#e5e4df] text-[11px] text-[#52524e] space-y-1 leading-relaxed">
                  <p className="font-semibold uppercase tracking-[0.14em] text-[#111111] text-[10px]">
                    Terms & Delivery Policy
                  </p>
                  <p>• <strong className="text-[#111111] font-medium">No Refund & Return:</strong> Custom-printed jerseys cannot be refunded, cancelled, or returned.</p>
                  <p>• <strong className="text-[#111111] font-medium">Estimated Delivery:</strong> {getEstimatedDeliveryRange()} to verify payment and deliver to your hostel room.</p>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3.5 bg-[#111111] text-white text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#2c2c2a] transition-colors"
                  >
                    Proceed to Payment · {formatINR(pricing.finalTotal)} →
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: PAYMENT WITH QR & UPI */}
            {step === 'payment' && (
              <form onSubmit={handleSubmitOrder} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  {/* Left: QR + Bank Details */}
                  <div className="md:col-span-5 space-y-4">
                    <div className="flex flex-col items-center p-4 bg-white border border-[#e5e4df] text-center">
                      <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#52524e] mb-3">
                        Indian Bank · Scan & Pay {formatINR(pricing.finalTotal)}
                      </span>

                      <div className="w-44 h-44 sm:w-48 sm:h-48 bg-white p-2 border border-[#e5e4df] mb-3">
                        <img
                          src={PAYMENT_CONFIG.qrImageUrl}
                          alt="Hostel Events UPI QR Code"
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <p className="text-[11px] text-[#8a8a84] mb-3">
                        Scan with GPay, PhonePe, Paytm, or BHIM.
                      </p>

                      <a
                        href={upiIntentUrl}
                        className="sm:hidden w-full py-2.5 px-4 bg-[#111111] text-white font-medium text-xs uppercase tracking-[0.14em] text-center mb-3"
                      >
                        Open in UPI App ({formatINR(pricing.finalTotal)})
                      </a>

                      <div className="w-full flex items-center justify-between p-2.5 bg-[#faf9f6] border border-[#e5e4df] text-xs">
                        <div className="text-left">
                          <span className="text-[9px] text-[#8a8a84] uppercase tracking-[0.14em] block">
                            UPI ID
                          </span>
                          <span className="font-mono font-medium text-[#111111] text-[11px]">
                            {PAYMENT_CONFIG.upiId}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(PAYMENT_CONFIG.upiId, 'upiId')}
                          className="px-2.5 py-1 border border-[#e5e4df] bg-white hover:border-[#111111] text-[#111111] text-[10px] uppercase tracking-wider font-medium transition-colors"
                        >
                          {copiedField === 'upiId' ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 bg-white border border-[#e5e4df] space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-[#111111] uppercase tracking-[0.14em] text-[10px]">
                          Direct Bank Transfer
                        </span>
                        <span className="text-[10px] text-[#8a8a84]">Indian Bank</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div>
                          <span className="text-[9px] text-[#8a8a84] block">Account Holder</span>
                          <span className="font-medium text-[#111111] text-[11px] truncate block">{PAYMENT_CONFIG.accountHolder}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-[#8a8a84] block">Account Number</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-medium text-[#111111] text-[11px]">{PAYMENT_CONFIG.accountNumber}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(PAYMENT_CONFIG.accountNumber, 'acc')}
                              className="text-[9px] text-[#8a8a84] hover:text-[#111111] underline"
                            >
                              {copiedField === 'acc' ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        </div>
                        <div className="col-span-2">
                          <span className="text-[9px] text-[#8a8a84] block">IFSC Code</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-medium text-[#111111] text-[11px]">{PAYMENT_CONFIG.ifscCode}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(PAYMENT_CONFIG.ifscCode, 'ifsc')}
                              className="text-[9px] text-[#8a8a84] hover:text-[#111111] underline"
                            >
                              {copiedField === 'ifsc' ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Price Summary + UTR + Screenshot + Confirm */}
                  <div className="md:col-span-7 space-y-4">
                    {pricing.couponApplied && (
                      <div className="p-3.5 bg-white border border-[#e5e4df] space-y-1 text-xs">
                        <div className="flex justify-between text-[#52524e]">
                          <span>Coupon ({pricing.couponCode}) · Base Price</span>
                          <span className="text-[#111111] font-medium">
                            {formatINR(pricing.baseSubtotal)}
                          </span>
                        </div>
                        <div className="flex justify-between text-[#52524e]">
                          <span>GST (5%)</span>
                          <span className="text-[#111111] font-medium">
                            {formatINR(pricing.gstAmount)}
                          </span>
                        </div>
                        <div className="flex justify-between text-[#111111] font-semibold pt-1 border-t border-[#e5e4df]">
                          <span>Amount Payable</span>
                          <span>{formatINR(pricing.finalTotal)}</span>
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-medium text-[#111111] uppercase tracking-[0.14em] mb-1.5">
                        UPI UTR / Transaction Reference Number *
                      </label>
                      <input
                        type="text"
                        name="utrNumber"
                        value={formData.utrNumber}
                        onChange={handleInputChange}
                        placeholder="Enter 12-digit UPI reference ID"
                        required
                        className="w-full px-3.5 py-2.5 bg-white border border-[#111111]/40 text-[#111111] text-sm font-mono focus:outline-none focus:border-[#111111] transition-colors"
                      />
                      <p className="text-[10px] text-[#8a8a84] mt-1">
                        Find this 12-digit number in your UPI payment receipt.
                      </p>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#111111] uppercase tracking-[0.14em] mb-1.5">
                        Upload Payment Screenshot <span className="text-red-600">*</span>{' '}
                        <span className="text-[10px] text-[#8a8a84] normal-case tracking-normal">(Mandatory)</span>
                      </label>
                      <div
                        className={`p-3 bg-white border transition-colors ${
                          screenshotPreview ? 'border-emerald-600/60' : 'border-[#111111]/40'
                        }`}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          required
                          onChange={(e) => {
                            handleFileChange(e);
                            if (errorMsg) setErrorMsg('');
                          }}
                          className="w-full text-xs text-[#52524e] file:mr-3 file:py-2 file:px-3.5 file:border file:border-[#e5e4df] file:text-[11px] file:uppercase file:tracking-wider file:font-medium file:bg-white file:text-[#111111] hover:file:bg-[#111111] hover:file:text-white file:cursor-pointer cursor-pointer"
                        />
                        {!screenshotPreview ? (
                          <p className="text-[10px] text-[#8a8a84] mt-1.5">
                            Required: upload a clear screenshot of your completed UPI payment.
                          </p>
                        ) : (
                          <div className="mt-2.5 flex items-center gap-3">
                            <div className="w-16 h-16 border border-[#e5e4df] overflow-hidden bg-white flex-shrink-0">
                              <img
                                src={screenshotPreview}
                                alt="Payment screenshot"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <span className="text-[11px] text-emerald-700 font-medium">
                              Screenshot attached ✓
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="p-4 bg-white border border-[#e5e4df] space-y-2.5 text-xs">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#111111]">
                        Terms & Conditions
                      </p>
                      <ul className="space-y-1 text-[#52524e] text-[11px] leading-relaxed">
                        <li>• <strong className="text-[#111111] font-medium">No Refund & Return:</strong> Custom made to order; no cancellations once submitted.</li>
                        <li>• <strong className="text-[#111111] font-medium">Estimated Delivery:</strong> {getEstimatedDeliveryRange()} for UPI verification and hostel delivery.</li>
                      </ul>

                      <label className="flex items-start gap-2.5 pt-2.5 border-t border-[#e5e4df] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={termsAccepted}
                          onChange={(e) => {
                            setTermsAccepted(e.target.checked);
                            if (errorMsg) setErrorMsg('');
                          }}
                          className="mt-0.5 w-4 h-4 accent-[#111111]"
                        />
                        <span className="text-[11px] text-[#111111]">
                          I accept the No Refund/Return policy and 5–7 day hostel delivery timeline.
                        </span>
                      </label>
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setStep('details')}
                        className="px-5 py-3.5 border border-[#e5e4df] bg-white hover:border-[#111111] text-[#52524e] hover:text-[#111111] text-xs uppercase tracking-[0.14em] font-medium transition-colors"
                      >
                        ← Back
                      </button>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex-1 py-3.5 bg-[#111111] text-white text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#2c2c2a] transition-colors disabled:opacity-40"
                      >
                        {isSubmitting ? 'Confirming Order...' : 'Confirm & Place Order →'}
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
