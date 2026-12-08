import { useEffect, useMemo, useState, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { getProductsWithDetails } from '@/data/mockData';
import {
  ALL_JERSEY_SIZES,
  fetchLiveStockMap,
  getEffectiveVariants,
  getStoredStockMap,
  updateSizeStock,
} from '@/lib/inventory';
import {
  createDiscountCoupon,
  deleteAdminOrder,
  deleteDiscountCoupon,
  fetchAdminOrders,
  fetchAllCoupons,
  formatINR,
  toggleDiscountCoupon,
  updateAdminOrderStatus,
} from '@/lib/orders';

// Salted SHA-256 verifier (no plaintext password stored anywhere in code)
const ADMIN_EMAIL_HASH =
  'dd27865122de4d443c851fdd0474c019cf410ff5a3c6d563e6a5677d4c95e2d3';
const ADMIN_SALT = '0768452d1ed51aaef0246d6ee59a4b21';
const ADMIN_SHA256 =
  'bec7a456711ae510556ccb4f1a9cdc238c6a5542cbb4744f6c9101b00b62ba15';
const VAULT_SESSION_KEY = 'hpl_vault_session_v1';

const STATUS_OPTIONS = [
  { value: 'pending_verification', label: 'Pending Verification', color: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  { value: 'verified', label: 'Verified', color: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  { value: 'delivered', label: 'Delivered', color: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  { value: 'cancelled', label: 'Cancelled', color: 'bg-red-500/15 text-red-300 border-red-500/30' },
];

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getStatusBadge(status) {
  const normalized = status === 'payment_submitted' ? 'pending_verification' : status;
  return (
    STATUS_OPTIONS.find((s) => s.value === normalized) || {
      value: normalized || 'pending_verification',
      label: normalized || 'Pending Verification',
      color: 'bg-white/10 text-white/80 border-white/20',
    }
  );
}

export default function VaultPortal() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(0);

  // Dashboard state
  const [activeSection, setActiveSection] = useState('orders'); // 'orders' | 'coupons' | 'stock'
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [stockMap, setStockMap] = useState(() => getStoredStockMap());
  const [savingStockKey, setSavingStockKey] = useState(null);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrderImage, setSelectedOrderImage] = useState(null);
  const [updatingOrderNo, setUpdatingOrderNo] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  // Coupon manager form state
  const [newCode, setNewCode] = useState('');
  const [newType, setNewType] = useState('fixed_price');
  const [newValue, setNewValue] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSaving, setCouponSaving] = useState(false);

  // Check existing session on mount
  useEffect(() => {
    let active = true;
    async function checkSession() {
      try {
        if (isSupabaseConfigured && supabase) {
          const { data } = await supabase.auth.getSession();
          const role = data?.session?.user?.user_metadata?.role;
          if (data?.session?.user && role === 'hpl_admin' && active) {
            setIsAuthenticated(true);
          }
          if (active) setCheckingAuth(false);
          return;
        }
        const localToken = sessionStorage.getItem(VAULT_SESSION_KEY);
        if (localToken === ADMIN_SHA256 && active) {
          setIsAuthenticated(true);
        }
      } catch (err) {
        console.warn('Session check error:', err);
      } finally {
        if (active) setCheckingAuth(false);
      }
    }
    checkSession();
    return () => {
      active = false;
    };
  }, []);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const [list, couponList, liveStock] = await Promise.all([
        fetchAdminOrders(),
        fetchAllCoupons(),
        fetchLiveStockMap(),
      ]);
      setOrders(list);
      setCoupons(couponList);
      setStockMap(liveStock);
      setLastSyncedAt(new Date());
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  // Load orders & subscribe to live updates when authenticated
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    loadOrders();

    // Auto-refresh every 15s
    const interval = setInterval(loadOrders, 15000);

    // Supabase Realtime listener for instant live order arrivals
    let channel = null;
    if (isSupabaseConfigured && supabase) {
      channel = supabase
        .channel('admin-orders-feed')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders' },
          () => {
            loadOrders();
          }
        )
        .subscribe();
    }

    return () => {
      clearInterval(interval);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [isAuthenticated, loadOrders]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const now = Date.now();
    if (now < lockoutUntil) {
      const secs = Math.ceil((lockoutUntil - now) / 1000);
      setAuthError(`Too many failed attempts. Try again in ${secs}s.`);
      return;
    }

    setIsLoggingIn(true);
    setAuthError('');

    try {
      const normalizedEmail = email.trim().toLowerCase();
      const inputPassHash = await sha256Hex(`${ADMIN_SALT}:${password}`);
      const inputEmailHash = await sha256Hex(normalizedEmail);

      // 1. Authenticate strictly against Supabase Auth when configured
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        const role = data?.user?.user_metadata?.role;
        if (!error && data?.session && role === 'hpl_admin') {
          setIsAuthenticated(true);
          setFailedAttempts(0);
          setPassword('');
          return;
        }
      } else if (inputPassHash === ADMIN_SHA256 && inputEmailHash === ADMIN_EMAIL_HASH) {
        // 2. Offline / local-only mode encrypted hash verification
        sessionStorage.setItem(VAULT_SESSION_KEY, ADMIN_SHA256);
        setIsAuthenticated(true);
        setFailedAttempts(0);
        setPassword('');
        return;
      }

      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      if (nextAttempts >= 3) {
        setLockoutUntil(Date.now() + 15000);
      }
      setAuthError('Invalid admin credentials. Access denied.');
    } catch (err) {
      console.error('Login error:', err);
      setAuthError('Authentication failed. Please check credentials.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    sessionStorage.removeItem(VAULT_SESSION_KEY);
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setIsAuthenticated(false);
    setOrders([]);
  };

  const handleStatusChange = async (orderNumber, newStatus) => {
    setUpdatingOrderNo(orderNumber);
    try {
      await updateAdminOrderStatus(orderNumber, newStatus);
      setOrders((prev) =>
        prev.map((o) =>
          o.orderNumber === orderNumber ? { ...o, status: newStatus } : o
        )
      );
      if (selectedOrderImage?.orderNumber === orderNumber) {
        setSelectedOrderImage((prev) =>
          prev ? { ...prev, status: newStatus } : null
        );
      }
    } catch (err) {
      console.error('Status update failed:', err);
    } finally {
      setUpdatingOrderNo(null);
    }
  };

  const handleDeleteOrder = async (orderNumber) => {
    if (!window.confirm(`Permanently delete order ${orderNumber}? This cannot be undone.`)) {
      return;
    }
    setUpdatingOrderNo(orderNumber);
    try {
      await deleteAdminOrder(orderNumber);
      setOrders((prev) => prev.filter((o) => o.orderNumber !== orderNumber));
      if (selectedOrderImage?.orderNumber === orderNumber) {
        setSelectedOrderImage(null);
      }
    } catch (err) {
      console.error('Order delete failed:', err);
    } finally {
      setUpdatingOrderNo(null);
    }
  };

  // Duplicate UTR Detection map across all orders
  const utrCounts = useMemo(() => {
    const counts = {};
    orders.forEach((o) => {
      const utr = String(o.paymentDetails?.utrNumber || '').trim().toUpperCase();
      if (utr && utr.length >= 4) {
        counts[utr] = (counts[utr] || 0) + 1;
      }
    });
    return counts;
  }, [orders]);

  const duplicateOrderCount = useMemo(() => {
    return orders.filter((o) => {
      const utr = String(o.paymentDetails?.utrNumber || '').trim().toUpperCase();
      return utr && (utrCounts[utr] || 0) > 1;
    }).length;
  }, [orders, utrCounts]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const normalizedStatus =
        order.status === 'payment_submitted' ? 'pending_verification' : order.status;
      if (statusFilter === 'duplicate_utr') {
        const utr = String(order.paymentDetails?.utrNumber || '').trim().toUpperCase();
        if (!utr || (utrCounts[utr] || 0) < 2) {
          return false;
        }
      } else if (statusFilter === 'verified_or_delivered') {
        if (normalizedStatus !== 'verified' && normalizedStatus !== 'delivered') {
          return false;
        }
      } else if (statusFilter !== 'all' && normalizedStatus !== statusFilter) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const firstItem = order.items?.[0] || {};
      return (
        order.orderNumber?.toLowerCase().includes(q) ||
        order.customer?.name?.toLowerCase().includes(q) ||
        order.customer?.regNo?.toLowerCase().includes(q) ||
        order.customer?.phone?.toLowerCase().includes(q) ||
        order.customer?.hostelBlock?.toLowerCase().includes(q) ||
        order.paymentDetails?.utrNumber?.toLowerCase().includes(q) ||
        firstItem.teamName?.toLowerCase().includes(q)
      );
    });
  }, [orders, searchQuery, statusFilter, utrCounts]);

  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const revenue = validOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
    const pending = orders.filter(
      (o) => o.status === 'pending_verification' || o.status === 'payment_submitted'
    ).length;
    const verifiedOrDelivered = orders.filter(
      (o) => o.status === 'verified' || o.status === 'delivered'
    ).length;

    return {
      total: orders.length,
      revenue,
      pending,
      verifiedOrDelivered,
    };
  }, [orders]);

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    setCouponError('');
    setCouponSaving(true);
    try {
      const updated = await createDiscountCoupon({
        code: newCode,
        discountType: newType,
        discountValue: newValue,
        description: newDesc,
      });
      setCoupons(updated);
      setNewCode('');
      setNewValue('');
      setNewDesc('');
    } catch (err) {
      setCouponError(err?.message || 'Failed to create discount code');
    } finally {
      setCouponSaving(false);
    }
  };

  const handleToggleCoupon = async (code, currentActive) => {
    try {
      const updated = await toggleDiscountCoupon(code, !currentActive);
      setCoupons(updated);
    } catch (err) {
      console.error('Failed to toggle coupon:', err);
    }
  };

  const handleDeleteCoupon = async (code) => {
    try {
      const updated = await deleteDiscountCoupon(code);
      setCoupons(updated);
    } catch (err) {
      console.error('Failed to delete coupon:', err);
    }
  };

  const handleUpdateSizeStock = async (productSlug, size, stockQty, isDisabled) => {
    const key = `${productSlug}::${size}`;
    setSavingStockKey(key);
    try {
      const updated = await updateSizeStock(productSlug, size, {
        stockQty,
        isDisabled,
      });
      setStockMap(updated);
    } catch (err) {
      console.error('Failed to update stock:', err);
    } finally {
      setSavingStockKey(null);
    }
  };

  const handleBulkJerseyStock = async (productSlug, stockQty, isDisabled) => {
    setSavingStockKey(`${productSlug}::ALL`);
    try {
      let latest = stockMap;
      for (const size of ALL_JERSEY_SIZES) {
        latest = await updateSizeStock(productSlug, size, { stockQty, isDisabled });
      }
      setStockMap(latest);
    } catch (err) {
      console.error('Failed to update bulk stock:', err);
    } finally {
      setSavingStockKey(null);
    }
  };

  const couponUsageCounts = useMemo(() => {
    const counts = {};
    orders.forEach((o) => {
      const code = o.pricing?.couponCode;
      if (code) {
        counts[code] = (counts[code] || 0) + 1;
      }
    });
    return counts;
  }, [orders]);

  const activeCouponCount = useMemo(
    () => coupons.filter((c) => c.isActive).length,
    [coupons]
  );

  const handleDownloadExcel = () => {
    const rows = filteredOrders.map((order, idx) => {
      const item = order.items?.[0] || {};
      const statusBadge = getStatusBadge(order.status);
      const screenshot = order.paymentDetails?.screenshotUrl;
      const couponCode = order.pricing?.couponCode;
      return {
        '#': idx + 1,
        'Order Number': order.orderNumber || '',
        'Date & Time': order.createdAt
          ? new Date(order.createdAt).toLocaleString('en-IN')
          : '',
        Status: statusBadge.label,
        'Student Name': order.customer?.name || '',
        'Reg No': order.customer?.regNo || '',
        Phone: order.customer?.phone || '',
        Email: order.customer?.email || '',
        'Hostel Block': order.customer?.hostelBlock || '',
        'Room No': order.customer?.roomNo || '',
        Team: item.teamName || '',
        Jersey: item.productName || '',
        Cut: item.style || '',
        Size: item.size || '',
        Qty: item.qty || 1,
        'Player Name': item.playerName || '',
        'Jersey Number': item.playerNumber || '',
        'Discount Used': couponCode ? `YES (${couponCode})` : 'NO',
        'Final Paid (INR)': Number(order.totalAmount) || 0,
        'UTR Number': order.paymentDetails?.utrNumber || '',
        'Duplicate UTR': (() => {
          const u = String(order.paymentDetails?.utrNumber || '').trim().toUpperCase();
          return u && (utrCounts[u] || 0) > 1 ? `DUPLICATE (x${utrCounts[u]})` : 'NO';
        })(),
        'Payment Screenshot': screenshot
          ? screenshot.startsWith('http')
            ? screenshot
            : 'Attached (Inline Image)'
          : 'Missing',
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet['!cols'] = [
      { wch: 5 },
      { wch: 18 },
      { wch: 22 },
      { wch: 20 },
      { wch: 22 },
      { wch: 15 },
      { wch: 14 },
      { wch: 26 },
      { wch: 14 },
      { wch: 10 },
      { wch: 18 },
      { wch: 24 },
      { wch: 18 },
      { wch: 8 },
      { wch: 6 },
      { wch: 10 },
      { wch: 14 },
      { wch: 18 },
      { wch: 42 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'HPL Orders');
    const dateTag = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `HPL_Orders_${dateTag}.xlsx`);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-white/20 border-t-amber-400 rounded-full animate-spin" />
      </div>
    );
  }

  // ====== LOGIN GATE ======
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#09090b] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#111114] border border-white/10 p-7 sm:p-9 shadow-2xl">
          <div className="mb-7 space-y-2">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-amber-500/10 border border-amber-500/25 text-amber-300 text-[10px] uppercase tracking-[0.2em] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              Restricted Operations Vault
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              HPL Order Console
            </h1>
            <p className="text-xs text-white/55">
              Authorized personnel only. All sessions are encrypted.
            </p>
          </div>

          {authError && (
            <div className="mb-5 p-3 bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-white/70 mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter admin email"
                required
                autoComplete="username"
                className="w-full px-3.5 py-2.5 bg-black/50 border border-white/15 text-white text-sm focus:outline-none focus:border-amber-400 transition-colors"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-white/70 mb-1.5">
                Encrypted Access Key
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter access password"
                  required
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 pr-16 bg-black/50 border border-white/15 text-white text-sm font-mono focus:outline-none focus:border-amber-400 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] uppercase tracking-wider text-white/55 hover:text-white px-2 py-1"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3 bg-amber-400 text-black text-xs uppercase tracking-[0.18em] font-semibold hover:bg-amber-300 transition-colors disabled:opacity-50 mt-2"
            >
              {isLoggingIn ? 'Verifying Credentials...' : 'Unlock Console →'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ====== ADMIN DASHBOARD ======
  return (
    <div className="min-h-screen bg-[#09090b] text-white p-4 sm:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Bar */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] uppercase tracking-[0.2em] text-white/55">
                HPL Live Order Operations {isSupabaseConfigured ? '· Supabase Connected' : '· Local Mode'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Orders & Payment Verification
            </h1>
            {lastSyncedAt && (
              <p className="text-[11px] text-white/45 mt-0.5">
                Last synced: {lastSyncedAt.toLocaleTimeString('en-IN')}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadOrders}
              disabled={loadingOrders}
              className="px-4 py-2.5 bg-white/5 border border-white/15 hover:border-white/40 text-xs uppercase tracking-[0.14em] transition-colors disabled:opacity-50"
            >
              {loadingOrders ? 'Syncing...' : '↻ Refresh'}
            </button>

            <button
              type="button"
              onClick={handleDownloadExcel}
              disabled={filteredOrders.length === 0}
              className="px-4 py-2.5 bg-emerald-500 text-black text-xs uppercase tracking-[0.14em] font-semibold hover:bg-emerald-400 transition-colors disabled:opacity-40"
            >
              ↓ Download Excel ({filteredOrders.length})
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2.5 bg-red-500/10 border border-red-500/30 text-red-300 hover:bg-red-500/20 text-xs uppercase tracking-[0.14em] transition-colors"
            >
              Lock & Exit
            </button>
          </div>
        </header>

        {/* Section Switcher: Orders vs Discounts & Coupons */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-3">
          <button
            type="button"
            onClick={() => setActiveSection('orders')}
            className={`px-4 py-2 text-xs uppercase tracking-[0.16em] font-medium border transition-colors ${
              activeSection === 'orders'
                ? 'bg-white text-black border-white'
                : 'bg-[#111114] text-white/65 border-white/10 hover:text-white hover:border-white/30'
            }`}
          >
            Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('coupons')}
            className={`px-4 py-2 text-xs uppercase tracking-[0.16em] font-medium border transition-colors flex items-center gap-2 ${
              activeSection === 'coupons'
                ? 'bg-amber-400 text-black border-amber-400 font-semibold'
                : 'bg-[#111114] text-white/65 border-white/10 hover:text-white hover:border-white/30'
            }`}
          >
            <span>Discounts & Coupons</span>
            <span
              className={`px-1.5 py-0.5 text-[10px] ${
                activeSection === 'coupons'
                  ? 'bg-black/15 text-black'
                  : 'bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {activeCouponCount} Active
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('stock')}
            className={`px-4 py-2 text-xs uppercase tracking-[0.16em] font-medium border transition-colors ${
              activeSection === 'stock'
                ? 'bg-sky-400 text-black border-sky-400 font-semibold'
                : 'bg-[#111114] text-white/65 border-white/10 hover:text-white hover:border-white/30'
            }`}
          >
            Stock & Sizes
          </button>
        </div>

        {activeSection === 'orders' ? (
          <>
            {/* Stats Cards (clickable filter tabs) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`text-left p-4 bg-[#111114] border transition-colors cursor-pointer ${
              statusFilter === 'all'
                ? 'border-white/50 bg-white/[0.04]'
                : 'border-white/10 hover:border-white/30'
            }`}
          >
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/50">Total Orders</p>
            <p className="text-2xl sm:text-3xl font-semibold mt-1">{stats.total}</p>
          </button>

          <div className="p-4 bg-[#111114] border border-white/10">
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/50">Total Revenue</p>
            <p className="text-2xl sm:text-3xl font-semibold text-amber-300 mt-1">
              {formatINR(stats.revenue)}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setStatusFilter((prev) =>
                prev === 'pending_verification' ? 'all' : 'pending_verification'
              )
            }
            className={`text-left p-4 bg-[#111114] border transition-colors cursor-pointer ${
              statusFilter === 'pending_verification'
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-white/10 hover:border-amber-400/50'
            }`}
          >
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/50 flex items-center justify-between">
              <span>Pending Verification</span>
              {statusFilter === 'pending_verification' && (
                <span className="text-[9px] text-amber-300">Active</span>
              )}
            </p>
            <p className="text-2xl sm:text-3xl font-semibold text-amber-400 mt-1">{stats.pending}</p>
          </button>

          <button
            type="button"
            onClick={() =>
              setStatusFilter((prev) =>
                prev === 'verified_or_delivered' ? 'all' : 'verified_or_delivered'
              )
            }
            className={`text-left p-4 bg-[#111114] border transition-colors cursor-pointer ${
              statusFilter === 'verified_or_delivered'
                ? 'border-emerald-400 bg-emerald-500/10'
                : 'border-white/10 hover:border-emerald-400/50'
            }`}
          >
            <p className="text-[10px] uppercase tracking-[0.16em] text-white/50 flex items-center justify-between">
              <span>Verified / Delivered</span>
              {statusFilter === 'verified_or_delivered' && (
                <span className="text-[9px] text-emerald-300">Active</span>
              )}
            </p>
            <p className="text-2xl sm:text-3xl font-semibold text-emerald-400 mt-1">
              {stats.verifiedOrDelivered}
            </p>
          </button>
        </div>

        {/* Duplicate UTR Warning Banner */}
        {duplicateOrderCount > 0 && (
          <div className="p-4 bg-red-500/10 border border-red-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="text-red-400 text-sm font-bold leading-none mt-0.5">⚠</span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-red-300">
                  Duplicate UTR Detected ({duplicateOrderCount} orders)
                </p>
                <p className="text-xs text-red-200/75 mt-0.5">
                  Multiple orders share the exact same UPI UTR reference number. Verify screenshots carefully before confirming.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === 'duplicate_utr' ? 'all' : 'duplicate_utr'
                )
              }
              className="px-3.5 py-2 bg-red-500 text-white text-[11px] uppercase tracking-[0.14em] font-semibold hover:bg-red-400 transition-colors flex-shrink-0"
            >
              {statusFilter === 'duplicate_utr' ? 'Show All Orders' : 'Filter Duplicates'}
            </button>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order #, student name, reg no, phone, hostel, UTR, team..."
            className="flex-1 px-4 py-2.5 bg-[#111114] border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-amber-400"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 bg-[#111114] border border-white/15 text-xs uppercase tracking-[0.12em] text-white focus:outline-none focus:border-amber-400"
          >
            <option value="all">All Statuses</option>
            <option value="duplicate_utr">
              Duplicate UTR ({duplicateOrderCount})
            </option>
            <option value="verified_or_delivered">Verified / Delivered</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Orders Table */}
        <div className="bg-[#111114] border border-white/10 overflow-x-auto">
          {filteredOrders.length === 0 ? (
            <div className="py-16 text-center text-white/45 text-sm">
              {loadingOrders ? 'Loading orders...' : 'No orders found matching your filter.'}
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[980px]">
              <thead>
                <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.16em] text-white/50 bg-white/[0.02]">
                  <th className="py-3.5 px-4">Order & Date</th>
                  <th className="py-3.5 px-4">Student Details</th>
                  <th className="py-3.5 px-4">Hostel</th>
                  <th className="py-3.5 px-4">Jersey</th>
                  <th className="py-3.5 px-4">Payment & UTR</th>
                  <th className="py-3.5 px-4">Screenshot</th>
                  <th className="py-3.5 px-4">Status & Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8 text-xs">
                {filteredOrders.map((order) => {
                  const item = order.items?.[0] || {};
                  const screenshot = order.paymentDetails?.screenshotUrl;
                  const normUtr = String(order.paymentDetails?.utrNumber || '').trim().toUpperCase();
                  const utrCount = normUtr ? utrCounts[normUtr] || 0 : 0;
                  const isDuplicateUtr = utrCount > 1;
                  const currentStatus =
                    order.status === 'payment_submitted'
                      ? 'pending_verification'
                      : order.status || 'pending_verification';
                  const badge = getStatusBadge(currentStatus);

                  return (
                    <tr
                      key={order.orderNumber}
                      className={`transition-colors align-top ${
                        isDuplicateUtr
                          ? 'bg-red-500/[0.06] hover:bg-red-500/[0.10]'
                          : 'hover:bg-white/[0.02]'
                      }`}
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-mono font-semibold text-amber-300">
                          {order.orderNumber}
                        </p>
                        <p className="text-[11px] text-white/45 mt-0.5">
                          {order.createdAt
                            ? new Date(order.createdAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '—'}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-medium text-white">{order.customer?.name || '—'}</p>
                        <p className="text-[11px] text-white/60">
                          {order.customer?.regNo || 'No Reg No'} · {order.customer?.phone}
                        </p>
                        <p className="text-[11px] text-white/40 truncate max-w-[200px]">
                          {order.customer?.email}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="text-white">{order.customer?.hostelBlock || '—'}</p>
                        <p className="text-[11px] text-white/55">
                          Room {order.customer?.roomNo || '—'}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-medium text-white">{item.productName || 'HPL Jersey'}</p>
                        <p className="text-[11px] text-white/55">
                          {item.style || 'Round-Neck'} · Size{' '}
                          <span className="text-white font-semibold">{item.size || 'L'}</span> ×{' '}
                          {item.qty || 1}
                        </p>
                        {(item.playerName || item.playerNumber) && (
                          <p className="text-[11px] font-mono text-amber-300 mt-0.5">
                            Back:{' '}
                            {[item.playerName, item.playerNumber ? `#${item.playerNumber}` : '']
                              .filter(Boolean)
                              .join(' ')}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white text-sm">
                            {formatINR(order.totalAmount)}
                          </span>
                          {order.pricing?.couponCode && (
                            <span className="px-1.5 py-0.5 text-[9px] uppercase tracking-wider font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              Discount · {order.pricing.couponCode}
                            </span>
                          )}
                        </div>
                        {order.pricing?.couponCode && (
                          <p className="text-[10px] text-emerald-300/80 mt-0.5">
                            After discount price
                          </p>
                        )}
                        <p className="font-mono text-[11px] text-white/65 mt-0.5 flex items-center gap-1.5">
                          <span>UTR: {order.paymentDetails?.utrNumber || '—'}</span>
                        </p>
                        {isDuplicateUtr && (
                          <span className="inline-flex items-center gap-1 mt-1 px-1.5 py-0.5 text-[9px] uppercase tracking-wider font-semibold bg-red-500/20 text-red-300 border border-red-500/40">
                            ⚠ Duplicate UTR (×{utrCount})
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {screenshot ? (
                          <button
                            type="button"
                            onClick={() => setSelectedOrderImage(order)}
                            className="group relative w-14 h-14 border border-white/20 overflow-hidden bg-black hover:border-amber-400 transition-colors"
                            title="Click to view full screenshot"
                          >
                            <img
                              src={screenshot}
                              alt={`Payment for ${order.orderNumber}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[9px] uppercase tracking-wider font-medium">
                              View
                            </span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-red-400/80">No image</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <select
                            value={currentStatus}
                            disabled={updatingOrderNo === order.orderNumber}
                            onChange={(e) =>
                              handleStatusChange(order.orderNumber, e.target.value)
                            }
                            className={`px-2.5 py-1.5 border text-[11px] font-medium bg-[#09090b] focus:outline-none cursor-pointer ${badge.color}`}
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value} className="bg-[#111114] text-white">
                                {opt.label}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            disabled={updatingOrderNo === order.orderNumber}
                            onClick={() => handleDeleteOrder(order.orderNumber)}
                            title="Delete order"
                            aria-label={`Delete order ${order.orderNumber}`}
                            className="px-2.5 py-1.5 border border-red-500/30 text-red-300 hover:bg-red-500/20 text-[10px] uppercase tracking-wider transition-colors disabled:opacity-40"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
          </>
        ) : activeSection === 'coupons' ? (
          /* ====== DISCOUNTS & COUPONS MANAGER ====== */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Create New Discount Code */}
            <form
              onSubmit={handleCreateCoupon}
              className="lg:col-span-5 bg-[#111114] border border-white/10 p-6 space-y-4"
            >
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-amber-300 font-medium">
                  Create Promo Code
                </p>
                <h2 className="text-lg font-semibold text-white mt-1">
                  Add New Discount
                </h2>
              </div>

              {couponError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
                  {couponError}
                </div>
              )}

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-white/70 mb-1.5">
                  Coupon Code *
                </label>
                <input
                  type="text"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  placeholder="e.g. HPL50 or VIT100"
                  required
                  className="w-full px-3.5 py-2.5 bg-black/50 border border-white/15 text-white text-sm font-mono uppercase focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-white/70 mb-1.5">
                    Discount Type *
                  </label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="w-full px-3 py-2.5 bg-black/50 border border-white/15 text-white text-xs focus:outline-none focus:border-amber-400"
                  >
                    <option value="fixed_price">Fixed Final Price (₹)</option>
                    <option value="flat_off">Flat ₹ Off</option>
                    <option value="percent_off">Percentage % Off</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.14em] text-white/70 mb-1.5">
                    {newType === 'fixed_price'
                      ? 'Final Price (₹) *'
                      : newType === 'flat_off'
                        ? 'Discount (₹) *'
                        : 'Discount (%) *'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={newType === 'percent_off' ? '95' : '9999'}
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    placeholder={
                      newType === 'fixed_price'
                        ? 'e.g. 299'
                        : newType === 'flat_off'
                          ? 'e.g. 100'
                          : 'e.g. 20'
                    }
                    required
                    className="w-full px-3.5 py-2.5 bg-black/50 border border-white/15 text-white text-sm focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-white/70 mb-1.5">
                  Note / Description (Optional)
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="e.g. Matchday flash offer"
                  className="w-full px-3.5 py-2.5 bg-black/50 border border-white/15 text-white text-sm focus:outline-none focus:border-amber-400"
                />
              </div>

              <button
                type="submit"
                disabled={couponSaving}
                className="w-full py-3 bg-amber-400 text-black text-xs uppercase tracking-[0.16em] font-semibold hover:bg-amber-300 transition-colors disabled:opacity-50"
              >
                {couponSaving ? 'Saving...' : '+ Create Discount Code'}
              </button>
            </form>

            {/* Active & Paused Coupons List */}
            <div className="lg:col-span-7 bg-[#111114] border border-white/10 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-white/50">
                    Manage Existing Offers
                  </p>
                  <h2 className="text-lg font-semibold text-white mt-0.5">
                    Active & Paused Discounts ({coupons.length})
                  </h2>
                </div>
              </div>

              <div className="divide-y divide-white/10 border border-white/10">
                {coupons.map((coupon) => {
                  const usedCount = couponUsageCounts[coupon.code] || 0;
                  const ruleText =
                    coupon.discountType === 'fixed_price'
                      ? `Final Price: ${formatINR(coupon.discountValue)} / jersey`
                      : coupon.discountType === 'flat_off'
                        ? `Flat ${formatINR(coupon.discountValue)} Off`
                        : `${coupon.discountValue}% Off`;

                  return (
                    <div
                      key={coupon.code}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-black/25"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono text-sm font-semibold text-amber-300">
                            {coupon.code}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[10px] uppercase tracking-wider font-medium border ${
                              coupon.isActive
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : 'bg-white/5 text-white/45 border-white/15'
                            }`}
                          >
                            {coupon.isActive ? 'Active' : 'Stopped'}
                          </span>
                          <span className="text-[11px] text-white/50">
                            Used in {usedCount} order{usedCount === 1 ? '' : 's'}
                          </span>
                        </div>
                        <p className="text-xs text-white/80">
                          {ruleText}
                          {coupon.description ? ` · ${coupon.description}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleCoupon(coupon.code, coupon.isActive)}
                          className={`px-3 py-1.5 text-[11px] uppercase tracking-wider font-medium border transition-colors ${
                            coupon.isActive
                              ? 'border-amber-500/40 text-amber-300 hover:bg-amber-500/15'
                              : 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/15'
                          }`}
                        >
                          {coupon.isActive ? 'Stop Code' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCoupon(coupon.code)}
                          className="px-3 py-1.5 text-[11px] uppercase tracking-wider border border-red-500/30 text-red-300 hover:bg-red-500/15 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* ====== LIVE SIZE STOCK CONTROL ====== */
          <div className="space-y-4">
            <div className="p-4 bg-[#111114] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-sky-300 font-medium">
                  Inventory & Size Availability
                </p>
                <p className="text-xs text-white/65 mt-0.5">
                  Set stock quantity per size or click <strong className="text-white">Disable</strong> to immediately block a size (or entire jersey) on the buying page.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {getProductsWithDetails().map((prod) => {
                const variants = getEffectiveVariants(
                  prod.slug,
                  prod.variants || [],
                  stockMap
                );
                const isBulkSaving = savingStockKey === `${prod.slug}::ALL`;

                return (
                  <div
                    key={prod.slug}
                    className="bg-[#111114] border border-white/10 p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: prod.team?.color_hex || '#ffffff' }}
                        />
                        <div>
                          <h3 className="text-sm font-semibold text-white">
                            {prod.name}
                          </h3>
                          <p className="text-[11px] text-white/50">
                            {prod.team?.name}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBulkSaving}
                          onClick={() => handleBulkJerseyStock(prod.slug, 25, false)}
                          className="px-3 py-1.5 text-[10px] uppercase tracking-wider border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/15 transition-colors disabled:opacity-40"
                        >
                          Restock All (25)
                        </button>
                        <button
                          type="button"
                          disabled={isBulkSaving}
                          onClick={() => handleBulkJerseyStock(prod.slug, 0, true)}
                          className="px-3 py-1.5 text-[10px] uppercase tracking-wider border border-red-500/40 text-red-300 hover:bg-red-500/15 transition-colors disabled:opacity-40"
                        >
                          Disable All Sizes
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                      {variants.map((v) => {
                        const rowKey = `${prod.slug}::${v.size}`;
                        const isSaving = savingStockKey === rowKey;
                        const isDisabled = v.is_disabled || v.stock_qty <= 0;

                        return (
                          <div
                            key={v.size}
                            className={`p-3 border space-y-2 ${
                              isDisabled
                                ? 'bg-red-500/5 border-red-500/25'
                                : v.raw_stock_qty <= 5
                                  ? 'bg-amber-500/5 border-amber-500/30'
                                  : 'bg-black/35 border-white/10'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-white">
                                {v.size}
                              </span>
                              <span
                                className={`text-[9px] uppercase tracking-wider font-medium ${
                                  isDisabled
                                    ? 'text-red-300'
                                    : v.raw_stock_qty <= 5
                                      ? 'text-amber-300'
                                      : 'text-emerald-300'
                                }`}
                              >
                                {v.is_disabled
                                  ? 'Disabled'
                                  : v.raw_stock_qty <= 0
                                    ? 'Out'
                                    : `${v.raw_stock_qty} left`}
                              </span>
                            </div>

                            <input
                              type="number"
                              min="0"
                              max="999"
                              value={v.raw_stock_qty}
                              disabled={isSaving}
                              onChange={(e) =>
                                handleUpdateSizeStock(
                                  prod.slug,
                                  v.size,
                                  Math.max(0, Number(e.target.value || 0)),
                                  v.is_disabled
                                )
                              }
                              aria-label={`${prod.name} size ${v.size} stock quantity`}
                              className="w-full px-2 py-1 bg-black/60 border border-white/15 text-xs text-white font-mono focus:outline-none focus:border-sky-400"
                            />

                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() =>
                                handleUpdateSizeStock(
                                  prod.slug,
                                  v.size,
                                  v.raw_stock_qty > 0 ? v.raw_stock_qty : 10,
                                  !v.is_disabled
                                )
                              }
                              className={`w-full py-1 text-[10px] uppercase tracking-wider font-medium border transition-colors ${
                                v.is_disabled
                                  ? 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/15'
                                  : 'border-red-500/35 text-red-300 hover:bg-red-500/15'
                              }`}
                            >
                              {v.is_disabled ? 'Enable' : 'Disable'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Screenshot Lightbox Modal */}
      {selectedOrderImage && (
        <div
          className="fixed inset-0 z-[300] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedOrderImage(null)}
        >
          <div
            className="w-full max-w-2xl bg-[#111114] border border-white/15 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <div>
                <p className="font-mono text-sm font-semibold text-amber-300 flex items-center gap-2">
                  <span>
                    {selectedOrderImage.orderNumber} · {formatINR(selectedOrderImage.totalAmount)}
                  </span>
                  {selectedOrderImage.pricing?.couponCode && (
                    <span className="px-1.5 py-0.5 text-[9px] uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      Discount · {selectedOrderImage.pricing.couponCode}
                    </span>
                  )}
                </p>
                <p className="text-xs text-white/60">
                  {selectedOrderImage.customer?.name} · UTR:{' '}
                  <span className="font-mono text-white">
                    {selectedOrderImage.paymentDetails?.utrNumber}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderImage(null)}
                className="px-3 py-1.5 border border-white/20 text-xs text-white/80 hover:text-white hover:border-white/50"
              >
                Close ✕
              </button>
            </div>

            <div className="p-4 bg-black flex items-center justify-center max-h-[68vh] overflow-auto">
              <img
                src={selectedOrderImage.paymentDetails?.screenshotUrl}
                alt={`Payment proof for ${selectedOrderImage.orderNumber}`}
                className="max-w-full max-h-[62vh] object-contain"
              />
            </div>

            <div className="px-5 py-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-white/60">
                Hostel: {selectedOrderImage.customer?.hostelBlock} · Room{' '}
                {selectedOrderImage.customer?.roomNo}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleStatusChange(selectedOrderImage.orderNumber, 'verified');
                  }}
                  className="px-4 py-2 bg-emerald-500 text-black text-xs uppercase tracking-wider font-semibold hover:bg-emerald-400 transition-colors"
                >
                  ✓ Mark Verified
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleStatusChange(selectedOrderImage.orderNumber, 'delivered');
                  }}
                  className="px-4 py-2 bg-sky-500 text-black text-xs uppercase tracking-wider font-semibold hover:bg-sky-400 transition-colors"
                >
                  Mark Delivered
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteOrder(selectedOrderImage.orderNumber)}
                  className="px-4 py-2 bg-red-500/15 border border-red-500/40 text-red-300 text-xs uppercase tracking-wider font-semibold hover:bg-red-500/25 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
