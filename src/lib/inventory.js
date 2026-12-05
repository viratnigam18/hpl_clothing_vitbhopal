import { supabase, isSupabaseConfigured } from './supabase';

const STOCK_STORAGE_KEY = 'hpl_stock_v1';
export const ALL_JERSEY_SIZES = ['S', 'M', 'L', 'XL', 'XXL', '2XL', '3XL'];
export const DEFAULT_SIZE_STOCK = 25;

function makeKey(productSlug, size) {
  return `${productSlug}::${size}`;
}

export function getStoredStockMap() {
  try {
    const raw = localStorage.getItem(STOCK_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveStoredStockMap(map) {
  try {
    localStorage.setItem(STOCK_STORAGE_KEY, JSON.stringify(map));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('hpl:stock_updated'));
    }
  } catch (err) {
    console.warn('Could not persist stock map locally:', err);
  }
}

/**
 * Sync live stock overrides from Supabase `jersey_stock` table
 */
export async function fetchLiveStockMap() {
  const localMap = getStoredStockMap();
  if (!isSupabaseConfigured || !supabase) {
    return localMap;
  }
  try {
    const { data, error } = await supabase.from('jersey_stock').select('*');
    if (error) throw error;
    if (Array.isArray(data)) {
      const merged = { ...localMap };
      data.forEach((row) => {
        merged[makeKey(row.product_slug, row.size)] = {
          stockQty: Number(row.stock_qty ?? DEFAULT_SIZE_STOCK),
          isDisabled: Boolean(row.is_disabled),
          updatedAt: row.updated_at,
        };
      });
      saveStoredStockMap(merged);
      return merged;
    }
    return localMap;
  } catch (err) {
    console.warn('Could not sync jersey stock from Supabase, using local:', err);
    return localMap;
  }
}

/**
 * Merge base product variants with admin live stock & disabled overrides
 */
export function getEffectiveVariants(productSlug, baseVariants = [], stockMap = null) {
  const map = stockMap || getStoredStockMap();
  const baseBySize = new Map(baseVariants.map((v) => [v.size, v]));

  return ALL_JERSEY_SIZES.map((size) => {
    const base = baseBySize.get(size);
    const override = map[makeKey(productSlug, size)];
    const rawQty =
      override?.stockQty !== undefined
        ? Number(override.stockQty)
        : base?.stock_qty !== undefined
          ? Number(base.stock_qty)
          : DEFAULT_SIZE_STOCK;
    const isDisabled = Boolean(override?.isDisabled);

    return {
      ...(base || { id: `${productSlug}-${size}`, size }),
      size,
      raw_stock_qty: rawQty,
      is_disabled: isDisabled,
      stock_qty: isDisabled ? 0 : Math.max(0, rawQty),
    };
  });
}

/**
 * Admin: update stock quantity or disable/enable a size
 */
export async function updateSizeStock(productSlug, size, { stockQty, isDisabled }) {
  const cleanQty = Math.max(0, Number(stockQty ?? 0));
  const cleanDisabled = Boolean(isDisabled);

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('jersey_stock').upsert(
      {
        product_slug: productSlug,
        size,
        stock_qty: cleanQty,
        is_disabled: cleanDisabled,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'product_slug,size' }
    );
    if (error) {
      console.warn('Supabase stock upsert skipped:', error.message);
    }
  }

  const current = getStoredStockMap();
  const updated = {
    ...current,
    [makeKey(productSlug, size)]: {
      stockQty: cleanQty,
      isDisabled: cleanDisabled,
      updatedAt: new Date().toISOString(),
    },
  };
  saveStoredStockMap(updated);
  return updated;
}

/**
 * Decrement stock when an order is placed (if tracked)
 */
export async function decrementOrderStock(productSlug, size, qty = 1) {
  if (!productSlug || !size) return;

  const current = getStoredStockMap();
  const key = makeKey(productSlug, size);
  if (current[key]) {
    const nextQty = Math.max(0, Number(current[key].stockQty ?? DEFAULT_SIZE_STOCK) - qty);
    saveStoredStockMap({
      ...current,
      [key]: {
        ...current[key],
        stockQty: nextQty,
        updatedAt: new Date().toISOString(),
      },
    });
  }

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.rpc('decrement_jersey_stock', {
        p_product_slug: productSlug,
        p_size: size,
        p_qty: qty,
      });
    } catch (err) {
      console.warn('Supabase stock decrement skipped:', err);
    }
  }
}
