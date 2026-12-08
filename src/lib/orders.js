import { supabase, isSupabaseConfigured } from './supabase';
import { DEFAULT_JERSEY_STYLE } from '@/data/mockData';
import { decrementOrderStock } from './inventory';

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

const COUPONS_STORAGE_KEY = 'hpl_coupons_v1';

export const DEFAULT_COUPONS = [
  {
    code: 'HPL60',
    discountType: 'fixed_price', // 'fixed_price' | 'flat_off' | 'percent_off'
    discountValue: PAYMENT_CONFIG.couponFinalPrice, // ₹299 incl. 5% GST
    description: 'Flat ₹299 per jersey incl. 5% GST',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

// Kept for backward compatibility; dynamically backed by getStoredCoupons()
export const VALID_COUPONS = {
  HPL60: {
    code: 'HPL60',
    discountType: 'fixed_price',
    discountValue: PAYMENT_CONFIG.couponFinalPrice,
    finalUnitPrice: PAYMENT_CONFIG.couponFinalPrice,
    unitPrice: PAYMENT_CONFIG.couponBasePrice,
    gstRate: PAYMENT_CONFIG.gstRate,
    isActive: true,
  },
};

export function normalizeCouponCode(raw = '') {
  return String(raw).trim().toUpperCase().replace(/\s+/g, '');
}

function normalizeCouponRow(row) {
  return {
    id: row.id || row.code,
    code: normalizeCouponCode(row.code),
    discountType: row.discount_type || row.discountType || 'fixed_price',
    discountValue: Number(row.discount_value ?? row.discountValue ?? 0),
    description: row.description || '',
    isActive: row.is_active !== undefined ? Boolean(row.is_active) : Boolean(row.isActive ?? true),
    createdAt: row.created_at || row.createdAt || new Date().toISOString(),
  };
}

export function getStoredCoupons() {
  try {
    const raw = localStorage.getItem(COUPONS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(DEFAULT_COUPONS));
      return DEFAULT_COUPONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_COUPONS;
  } catch {
    return DEFAULT_COUPONS;
  }
}

function saveStoredCoupons(coupons) {
  try {
    localStorage.setItem(COUPONS_STORAGE_KEY, JSON.stringify(coupons));
  } catch (err) {
    console.warn('Could not persist coupons locally:', err);
  }
}

export function getCouponByCode(rawCode) {
  const code = normalizeCouponCode(rawCode);
  if (!code) return null;
  const list = getStoredCoupons();
  return list.find((c) => normalizeCouponCode(c.code) === code) || null;
}

export async function fetchAllCoupons() {
  const localCoupons = getStoredCoupons();
  if (!isSupabaseConfigured || !supabase) {
    return localCoupons;
  }
  try {
    const { data, error } = await supabase
      .from('coupons')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    if (Array.isArray(data) && data.length > 0) {
      const normalized = data.map(normalizeCouponRow);
      saveStoredCoupons(normalized);
      return normalized;
    }
    return localCoupons;
  } catch (err) {
    console.warn('Could not sync coupons from Supabase, using local:', err);
    return localCoupons;
  }
}

export async function createDiscountCoupon({ code, discountType, discountValue, description = '' }) {
  const cleanCode = normalizeCouponCode(code);
  const numVal = Number(discountValue);
  if (!cleanCode || cleanCode.length < 3) {
    throw new Error('Coupon code must be at least 3 characters');
  }
  if (!Number.isFinite(numVal) || numVal <= 0) {
    throw new Error('Discount value must be greater than 0');
  }
  if (discountType === 'percent_off' && numVal > 95) {
    throw new Error('Percentage discount cannot exceed 95%');
  }

  const newCoupon = {
    code: cleanCode,
    discountType,
    discountValue: numVal,
    description: description.trim(),
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('coupons').insert([
      {
        code: newCoupon.code,
        discount_type: newCoupon.discountType,
        discount_value: newCoupon.discountValue,
        description: newCoupon.description,
        is_active: true,
      },
    ]);
    if (error) {
      if (error.code === '23505') {
        throw new Error(`Coupon code "${cleanCode}" already exists`);
      }
      console.warn('Supabase coupon insert skipped:', error.message);
    }
  }

  const current = getStoredCoupons();
  if (current.some((c) => normalizeCouponCode(c.code) === cleanCode)) {
    throw new Error(`Coupon code "${cleanCode}" already exists`);
  }
  const updated = [newCoupon, ...current];
  saveStoredCoupons(updated);
  return updated;
}

export async function toggleDiscountCoupon(code, nextActive) {
  const cleanCode = normalizeCouponCode(code);

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from('coupons')
      .update({ is_active: nextActive })
      .eq('code', cleanCode);
    if (error) {
      console.warn('Supabase coupon toggle skipped:', error.message);
    }
  }

  const updated = getStoredCoupons().map((c) =>
    normalizeCouponCode(c.code) === cleanCode ? { ...c, isActive: nextActive } : c
  );
  saveStoredCoupons(updated);
  return updated;
}

export async function deleteDiscountCoupon(code) {
  const cleanCode = normalizeCouponCode(code);

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('coupons').delete().eq('code', cleanCode);
    if (error) {
      console.warn('Supabase coupon delete skipped:', error.message);
    }
  }

  const updated = getStoredCoupons().filter(
    (c) => normalizeCouponCode(c.code) !== cleanCode
  );
  saveStoredCoupons(updated);
  return updated;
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
  const coupon = normalized ? getCouponByCode(normalized) : null;

  if (!coupon || !coupon.isActive) {
    return {
      couponApplied: false,
      couponCode: '',
      unitPrice: PAYMENT_CONFIG.jerseyPrice,
      finalUnitPrice: PAYMENT_CONFIG.jerseyPrice,
      baseSubtotal: standardSubtotal,
      gstRate: 0,
      gstAmount: 0,
      finalTotal: standardSubtotal,
      originalSubtotal: standardSubtotal,
      discountSaved: 0,
    };
  }

  let finalTotal = standardSubtotal;
  if (coupon.discountType === 'fixed_price') {
    finalTotal = Number((count * coupon.discountValue).toFixed(2));
  } else if (coupon.discountType === 'flat_off') {
    finalTotal = Math.max(1, Number((standardSubtotal - coupon.discountValue).toFixed(2)));
  } else if (coupon.discountType === 'percent_off') {
    finalTotal = Math.max(1, Number((standardSubtotal * (1 - coupon.discountValue / 100)).toFixed(2)));
  }

  const gstRate = PAYMENT_CONFIG.gstRate;
  const baseSubtotal = Number((finalTotal / (1 + gstRate)).toFixed(2));
  const gstAmount = Number((finalTotal - baseSubtotal).toFixed(2));
  const finalUnitPrice = Number((finalTotal / count).toFixed(2));
  const unitPrice = Number((baseSubtotal / count).toFixed(2));
  const discountSaved = Math.max(0, Number((standardSubtotal - finalTotal).toFixed(2)));

  return {
    couponApplied: true,
    couponCode: coupon.code,
    unitPrice,
    finalUnitPrice,
    baseSubtotal,
    gstRate,
    gstAmount,
    finalTotal,
    originalSubtotal: standardSubtotal,
    discountSaved,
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
 * Securely track a student's order using BOTH Order ID and Student Email ID.
 * Uses Supabase SECURITY DEFINER RPC `track_order` when configured, with localStorage fallback.
 */
export async function trackOrderByCredentials(orderNumber, email) {
  const cleanOrder = String(orderNumber || '').trim().toUpperCase();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (cleanOrder.length < 4 || !cleanEmail.includes('@')) {
    return null;
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('track_order', {
        p_order_number: cleanOrder,
        p_email: cleanEmail,
      });
      if (!error && Array.isArray(data) && data.length > 0) {
        const row = data[0];
        return {
          orderNumber: row.order_number,
          status: row.status || 'pending_verification',
          productName: row.product_name || 'HPL Jersey',
          teamName: row.team_name || 'HPL',
          style: row.jersey_style || DEFAULT_JERSEY_STYLE.name,
          size: row.size || 'L',
          qty: row.qty || 1,
          playerName: row.player_name || '',
          playerNumber: row.player_number || '',
          totalAmount: Math.round((row.total_amount || 0) / 100),
          couponCode: row.coupon_code || null,
          hostelBlock: row.hostel_block || '',
          createdAt: row.created_at,
        };
      }
    } catch (err) {
      console.warn('Supabase track_order RPC fallback to local:', err);
    }
  }

  // Offline / localStorage fallback
  const localOrders = getAllOrders();
  const match = localOrders.find(
    (o) =>
      String(o.orderNumber || '').trim().toUpperCase() === cleanOrder &&
      String(o.customer?.email || '').trim().toLowerCase() === cleanEmail
  );
  if (!match) return null;

  const firstItem = match.items?.[0] || {};
  return {
    orderNumber: match.orderNumber,
    status: match.status || 'pending_verification',
    productName: firstItem.productName || 'HPL Jersey',
    teamName: firstItem.teamName || 'HPL',
    style: firstItem.style || DEFAULT_JERSEY_STYLE.name,
    size: firstItem.size || 'L',
    qty: firstItem.qty || 1,
    playerName: firstItem.playerName || '',
    playerNumber: firstItem.playerNumber || '',
    totalAmount: match.totalAmount || PAYMENT_CONFIG.jerseyPrice,
    couponCode: match.pricing?.couponCode || null,
    hostelBlock: match.customer?.hostelBlock || '',
    createdAt: match.createdAt,
  };
}

/**
 * Upload compressed screenshot data URL to Supabase Storage bucket ('payment-screenshots').
 * Falls back to the original dataUrl if bucket doesn't exist or upload fails.
 */
async function uploadScreenshotToSupabase(orderNumber, dataUrl) {
  if (!isSupabaseConfigured || !supabase || !dataUrl || !dataUrl.startsWith('data:')) {
    return dataUrl || null;
  }
  try {
    const res = await fetch(dataUrl);
    const blob = await res.blob();
    const ext = blob.type.includes('png') ? 'png' : 'jpg';
    const filePath = `${orderNumber}-${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('payment-screenshots')
      .upload(filePath, blob, {
        contentType: blob.type || 'image/jpeg',
        upsert: true,
      });

    if (uploadError) {
      console.warn('Supabase storage upload skipped, using compressed inline image:', uploadError.message);
      return dataUrl;
    }

    const { data: publicData } = supabase.storage
      .from('payment-screenshots')
      .getPublicUrl(filePath);

    return publicData?.publicUrl || dataUrl;
  } catch (err) {
    console.warn('Screenshot upload fallback to inline image:', err);
    return dataUrl;
  }
}

/**
 * Normalize a Supabase orders row into the UI order object shape
 */
function normalizeSupabaseOrder(row) {
  const firstPrice = Math.round((row.total_amount || 0) / 100);
  return {
    id: row.id,
    orderNumber: row.order_number,
    createdAt: row.created_at,
    status: row.status || 'pending_verification',
    paymentMethod: 'UPI',
    totalAmount: firstPrice,
    pricing: row.coupon_code
      ? {
          couponCode: row.coupon_code,
          baseSubtotal: row.base_subtotal ? row.base_subtotal / 100 : firstPrice,
          gstAmount: row.gst_amount ? row.gst_amount / 100 : 0,
        }
      : null,
    customer: {
      name: row.buyer_name || '',
      email: row.email || '',
      phone: row.phone || '',
      regNo: row.reg_no || '',
      hostelBlock: row.hostel_block || '',
      roomNo: row.room_no || '',
    },
    items: [
      {
        productName: row.product_name || 'HPL Jersey',
        teamName: row.team_name || 'HPL',
        style: row.jersey_style || DEFAULT_JERSEY_STYLE.name,
        size: row.size || 'L',
        playerName: row.player_name || '',
        playerNumber: row.player_number || '',
        price: firstPrice,
        qty: row.qty || 1,
      },
    ],
    paymentDetails: {
      upiId: PAYMENT_CONFIG.upiId,
      utrNumber: row.utr_number || '',
      screenshotUrl: row.screenshot_url || null,
      accountHolder: PAYMENT_CONFIG.accountHolder,
      bankName: PAYMENT_CONFIG.bankName,
    },
    source: 'supabase',
  };
}

/**
 * Fetch all orders for the Admin Portal (Supabase + localStorage merge)
 */
export async function fetchAdminOrders() {
  const localOrders = getAllOrders().map((o) => ({ ...o, source: 'local' }));
  if (!isSupabaseConfigured || !supabase) {
    return localOrders;
  }

  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    const remoteOrders = (data || []).map(normalizeSupabaseOrder);
    const remoteNumbers = new Set(remoteOrders.map((o) => o.orderNumber));
    const unsyncedLocal = localOrders.filter((o) => !remoteNumbers.has(o.orderNumber));
    return [...remoteOrders, ...unsyncedLocal];
  } catch (err) {
    console.warn('Could not fetch remote orders from Supabase, falling back to local:', err);
    return localOrders;
  }
}

/**
 * Update an order's verification/delivery status
 */
export async function updateAdminOrderStatus(orderNumber, newStatus) {
  // 1. Always update localStorage immediately so local/unsynced orders work
  try {
    const orders = getAllOrders();
    const updated = orders.map((o) =>
      o.orderNumber === orderNumber ? { ...o, status: newStatus } : o
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.warn('Local status update failed:', err);
  }

  // 2. Sync to Supabase if configured
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ status: newStatus })
        .eq('order_number', orderNumber);
      if (error) {
        console.warn('Supabase status update skipped:', error.message);
        return { syncedRemote: false, message: error.message };
      }
      return { syncedRemote: true };
    } catch (err) {
      console.warn('Supabase status update failed:', err);
      return { syncedRemote: false, message: err.message };
    }
  }

  return { syncedRemote: false };
}

/**
 * Admin: delete an order from localStorage and Supabase
 */
export async function deleteAdminOrder(orderNumber) {
  try {
    const orders = getAllOrders();
    const remaining = orders.filter((o) => o.orderNumber !== orderNumber);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
  } catch (err) {
    console.warn('Local order delete failed:', err);
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('order_number', orderNumber);
      if (error) {
        console.warn('Supabase order delete skipped:', error.message);
        return { syncedRemote: false, message: error.message };
      }
      return { syncedRemote: true };
    } catch (err) {
      console.warn('Supabase order delete failed:', err);
      return { syncedRemote: false, message: err.message };
    }
  }

  return { syncedRemote: false };
}

/**
 * Save a new order (stores in localStorage and Supabase if configured)
 */
export async function createOrder(orderPayload) {
  const orderNumber = orderPayload.orderNumber || generateOrderNumber();

  // Upload screenshot to Supabase Storage if configured
  const resolvedScreenshotUrl = await uploadScreenshotToSupabase(
    orderNumber,
    orderPayload.screenshotUrl
  );

  const newOrder = {
    id: `ord_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    orderNumber,
    createdAt: new Date().toISOString(),
    status: 'pending_verification',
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
        playerName: orderPayload.playerName || '',
        playerNumber: orderPayload.playerNumber || '',
        price: orderPayload.price || PAYMENT_CONFIG.jerseyPrice,
        qty: orderPayload.qty || 1,
      },
    ],
    paymentDetails: {
      upiId: PAYMENT_CONFIG.upiId,
      utrNumber: orderPayload.utrNumber || '',
      screenshotUrl: resolvedScreenshotUrl || null,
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
      const firstItem = newOrder.items?.[0] || {};
      const { error: insertError } = await supabase.from('orders').insert([
        {
          order_number: newOrder.orderNumber,
          buyer_name: newOrder.customer.name,
          reg_no: newOrder.customer.regNo,
          hostel_block: newOrder.customer.hostelBlock,
          room_no: newOrder.customer.roomNo,
          phone: newOrder.customer.phone,
          email: newOrder.customer.email,
          product_name: firstItem.productName || 'HPL Jersey',
          team_name: firstItem.teamName || 'HPL',
          jersey_style: firstItem.style || DEFAULT_JERSEY_STYLE.name,
          size: firstItem.size || 'L',
          qty: firstItem.qty || 1,
          player_name: firstItem.playerName || null,
          player_number: firstItem.playerNumber || null,
          utr_number: newOrder.paymentDetails.utrNumber,
          screenshot_url: resolvedScreenshotUrl || null,
          coupon_code: newOrder.pricing?.couponCode || null,
          base_subtotal: newOrder.pricing?.baseSubtotal
            ? Math.round(newOrder.pricing.baseSubtotal * 100)
            : null,
          gst_amount: newOrder.pricing?.gstAmount
            ? Math.round(newOrder.pricing.gstAmount * 100)
            : null,
          total_amount: Math.round(newOrder.totalAmount * 100), // store in paise
          status: 'pending_verification',
        },
      ]);
      if (insertError) {
        console.warn('Supabase order insert error:', insertError.message);
      }
    } catch (sbErr) {
      console.warn('Supabase sync skipped/failed:', sbErr);
    }
  }

  // 2b. Decrement live size stock if tracked
  if (orderPayload.productSlug) {
    decrementOrderStock(
      orderPayload.productSlug,
      orderPayload.size || 'L',
      orderPayload.qty || 1
    ).catch(() => {});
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
