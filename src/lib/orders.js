import { supabase, isSupabaseConfigured } from './supabase';
import { DEFAULT_JERSEY_STYLE } from '@/data/mockData';

export const PAYMENT_CONFIG = {
  accountHolder: 'Hostel Events',
  bankName: 'Indian Bank',
  accountNumber: '8356607807',
  ifscCode: 'IDIB000V143',
  upiId: 'hplevents1@indianbk',
  qrImageUrl: '/images/payment/upi_qr.jpg',
  jerseyPrice: 450, // ₹450
  couponFinalPrice: 299, // ₹299 per jersey including 5% GST with HPL60
  couponBasePrice: Number((299 / 1.05).toFixed(2)), // ₹284.76 pre-GST
  gstRate: 0.05, // 5% GST on apparel under ₹1,000
};

export const VALID_COUPONS = {
  HPL60: {
    code: 'HPL60',
    finalUnitPrice: PAYMENT_CONFIG.couponFinalPrice,
    unitPrice: PAYMENT_CONFIG.couponBasePrice,
    gstRate: PAYMENT_CONFIG.gstRate,
  },
};

export function normalizeCouponCode(raw = '') {
  return String(raw).trim().toUpperCase();
}

export function getEstimatedDeliveryRange(baseDate = new Date()) {
  const startBase = baseDate ? new Date(baseDate) : new Date();
  const minDate = new Date(startBase);
  minDate.setDate(minDate.getDate() + 5);
  const maxDate = new Date(startBase);
  maxDate.setDate(maxDate.getDate() + 7);

  const fmt = (d) =>
    d.toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
    });

  return `5–7 days (${fmt(minDate)} – ${fmt(maxDate)})`;
}

export function formatINR(amount) {
  const num = Number(amount) || 0;
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  })}`;
}

export function calculateOrderPricing({ itemCount = 1, originalSubtotal = null, couponCode = '' }) {
  const count = Math.max(1, itemCount);
  const standardSubtotal = originalSubtotal ?? count * PAYMENT_CONFIG.jerseyPrice;
  const normalized = normalizeCouponCode(couponCode);
  const coupon = VALID_COUPONS[normalized];

  if (!coupon) {
    return {
      couponApplied: false,
      couponCode: '',
      unitPrice: PAYMENT_CONFIG.jerseyPrice,
      baseSubtotal: standardSubtotal,
      gstRate: 0,
      gstAmount: 0,
      finalTotal: standardSubtotal,
      originalSubtotal: standardSubtotal,
    };
  }

  const finalTotal = Number((count * coupon.finalUnitPrice).toFixed(2));
  const baseSubtotal = Number((finalTotal / (1 + coupon.gstRate)).toFixed(2));
  const gstAmount = Number((finalTotal - baseSubtotal).toFixed(2));

  return {
    couponApplied: true,
    couponCode: coupon.code,
    unitPrice: coupon.unitPrice,
    finalUnitPrice: coupon.finalUnitPrice,
    baseSubtotal,
    gstRate: coupon.gstRate,
    gstAmount,
    finalTotal,
    originalSubtotal: standardSubtotal,
  };
}

const STORAGE_KEY = 'hpl_orders_v1';

/**
 * Generate a clean order reference number
 */
export function generateOrderNumber() {
  const timestamp = Date.now().toString().slice(-4);
  const random = Math.floor(1000 + Math.random() * 9000);
  return `HPL-${timestamp}-${random}`;
}

/**
 * Retrieve all stored orders
 */
export function getAllOrders() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Failed to read orders from storage:', err);
    return [];
  }
}

/**
 * Retrieve a specific order by orderNumber
 */
export function getOrderByNumber(orderNumber) {
  if (!orderNumber) return null;
  const orders = getAllOrders();
  return orders.find((o) => o.orderNumber === orderNumber) || null;
}

/**
 * Save a new order (stores in localStorage and Supabase if configured)
 */
export async function createOrder(orderPayload) {
  const orderNumber = orderPayload.orderNumber || generateOrderNumber();

  const newOrder = {
    id: `ord_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    orderNumber,
    createdAt: new Date().toISOString(),
    status: 'payment_submitted',
    paymentMethod: 'UPI',
    totalAmount: orderPayload.totalAmount || PAYMENT_CONFIG.jerseyPrice,
    pricing: orderPayload.pricing || null,
    customer: {
      name: orderPayload.buyerName || '',
      email: orderPayload.email || '',
      phone: orderPayload.phone || '',
      regNo: orderPayload.regNo || '',
      hostelBlock: orderPayload.hostelBlock || '',
      roomNo: orderPayload.roomNo || '',
    },
    items: orderPayload.items || [
      {
        productName: orderPayload.productName || 'HPL Jersey',
        teamName: orderPayload.teamName || 'HPL',
        style: orderPayload.style || DEFAULT_JERSEY_STYLE.name,
        size: orderPayload.size || 'L',
        price: orderPayload.price || PAYMENT_CONFIG.jerseyPrice,
        qty: orderPayload.qty || 1,
      },
    ],
    paymentDetails: {
      upiId: PAYMENT_CONFIG.upiId,
      utrNumber: orderPayload.utrNumber || '',
      screenshotUrl: orderPayload.screenshotUrl || null,
      accountHolder: PAYMENT_CONFIG.accountHolder,
      bankName: PAYMENT_CONFIG.bankName,
    },
  };

  // 1. Save to local storage for instant offline / client persistence
  try {
    const currentOrders = getAllOrders();
    currentOrders.unshift(newOrder);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(currentOrders));
  } catch (err) {
    console.warn('Failed to store order with screenshot in localStorage:', err);
    // Safe Fallback: if localStorage is full, strip screenshotUrl so customer order data is never lost
    try {
      const sanitizedOrder = {
        ...newOrder,
        paymentDetails: {
          ...newOrder.paymentDetails,
          screenshotUrl: null,
        },
      };
      const currentOrders = getAllOrders();
      currentOrders.unshift(sanitizedOrder);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(currentOrders));
    } catch (fallbackErr) {
      console.error('LocalStorage quota completely full, could not persist locally:', fallbackErr);
    }
  }

  // 2. Save to Supabase if configured
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from('orders').insert([
        {
          order_number: newOrder.orderNumber,
          buyer_name: newOrder.customer.name,
          hostel_block: newOrder.customer.hostelBlock,
          room_no: newOrder.customer.roomNo,
          phone: newOrder.customer.phone,
          email: newOrder.customer.email,
          total_amount: Math.round(newOrder.totalAmount * 100), // store in paise
          status: 'pending_verification',
        },
      ]);
    } catch (sbErr) {
      console.warn('Supabase sync skipped/failed:', sbErr);
    }
  }

  // 3. Emit custom event for future email automation hooks
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('hpl:new_order', {
        detail: newOrder,
      })
    );
  }

  return newOrder;
}
