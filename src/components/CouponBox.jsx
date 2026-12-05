import { useEffect, useState } from 'react';
import {
  fetchAllCoupons,
  getCouponByCode,
  normalizeCouponCode,
} from '@/lib/orders';

/**
 * Reusable minimal coupon input & applied state badge (supports dynamic coupons).
 */
export default function CouponBox({
  appliedCode = '',
  onApply,
  onRemove,
  compact = false,
}) {
  const [inputValue, setInputValue] = useState('');
  const [error, setError] = useState('');

  // Sync latest active/paused coupons from Supabase when modal opens
  useEffect(() => {
    fetchAllCoupons().catch(() => {});
  }, []);

  const handleApply = () => {
    const normalized = normalizeCouponCode(inputValue);
    if (!normalized) {
      setError('Invalid coupon code');
      return;
    }

    const found = getCouponByCode(normalized);
    if (found && !found.isActive) {
      setError('This promo code is currently paused or expired');
      return;
    }

    if (onApply) {
      const result = onApply(normalized);
      if (result === true || result?.ok) {
        setError('');
        setInputValue('');
        return;
      }
      setError(result?.message || 'Invalid coupon code');
      return;
    } else if (found && found.isActive) {
      setError('');
      setInputValue('');
      return;
    }

    setError('Invalid coupon code');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleApply();
    }
  };

  return (
    <div className="space-y-2">
      {appliedCode ? (
        <div
          className={`flex items-center justify-between gap-2 border border-emerald-700/25 bg-emerald-50/80 ${
            compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-600 flex-shrink-0" />
            <p className="text-xs font-medium text-emerald-900 truncate">
              Coupon <span className="font-mono font-semibold">{appliedCode}</span> applied!
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onRemove?.();
              setError('');
            }}
            className="text-[10px] uppercase tracking-[0.14em] font-medium text-emerald-900/75 hover:text-emerald-950 underline underline-offset-4 flex-shrink-0"
          >
            Remove
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              if (error) setError('');
            }}
            onKeyDown={handleKeyDown}
            placeholder="Promo code (e.g. HPL60)"
            aria-label="Coupon code"
            className={`flex-1 min-w-0 bg-white border border-[#e5e4df] text-[#111111] placeholder:text-[#8a8a84] focus:outline-none focus:border-[#111111] transition-colors uppercase ${
              compact ? 'px-3 py-2 text-xs' : 'px-3.5 py-2.5 text-xs sm:text-sm'
            }`}
          />
          <button
            type="button"
            onClick={handleApply}
            className={`bg-[#111111] text-white uppercase tracking-[0.16em] font-medium hover:bg-[#2c2c2a] transition-colors flex-shrink-0 ${
              compact ? 'px-4 py-2 text-[10px]' : 'px-5 py-2.5 text-[11px]'
            }`}
          >
            Apply
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-[11px] text-red-600 font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
