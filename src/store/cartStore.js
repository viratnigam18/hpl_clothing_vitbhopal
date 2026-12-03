import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_JERSEY_STYLE, JERSEY_STYLES } from '@/data/mockData';
import { PAYMENT_CONFIG, VALID_COUPONS, normalizeCouponCode } from '@/lib/orders';

const CURRENT_PRICE_PAISE = PAYMENT_CONFIG.jerseyPrice * 100;

/**
 * Persisted Zustand cart store for HPL Clothing.
 * Supports multiple team jerseys, cuts, sizes, and promo codes.
 */
export const useCartStore = create(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      couponCode: '',

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),

      applyCoupon: (rawCode) => {
        const normalized = normalizeCouponCode(rawCode);
        if (VALID_COUPONS[normalized]) {
          set({ couponCode: normalized });
          return { ok: true, code: normalized };
        }
        return { ok: false };
      },

      removeCoupon: () => set({ couponCode: '' }),

      addItem: (product, styleObj = DEFAULT_JERSEY_STYLE, size = 'L', qty = 1, openDrawer = true) => {
        if (!product) return;
        const candidate = styleObj || DEFAULT_JERSEY_STYLE;
        const resolvedStyle =
          JERSEY_STYLES.find((s) => s.id === candidate.id && s.available !== false) ||
          DEFAULT_JERSEY_STYLE;
        const resolvedSize = size || 'L';
        const key = `${product.id}__${resolvedStyle.id}__${resolvedSize}`;
        const image =
          product.images?.[0]?.url ||
          `https://placehold.co/600x800/f2f1ec/111111?text=${encodeURIComponent(product.name)}`;

        set((state) => {
          const existing = state.items.find((item) => item.key === key);
          if (existing) {
            return {
              isOpen: openDrawer ? true : state.isOpen,
              items: state.items.map((item) =>
                item.key === key ? { ...item, qty: item.qty + qty } : item
              ),
            };
          }

          return {
            isOpen: openDrawer ? true : state.isOpen,
            items: [
              ...state.items,
              {
                key,
                productId: product.id,
                slug: product.slug,
                name: product.name,
                teamName: product.team?.name || 'HPL',
                teamSlug: product.team?.slug || '',
                teamColor: product.team?.color_hex || '#111111',
                image,
                styleId: resolvedStyle.id,
                styleName: resolvedStyle.name,
                styleShortName: resolvedStyle.shortName || resolvedStyle.name,
                size: resolvedSize,
                pricePaise: CURRENT_PRICE_PAISE,
                qty,
              },
            ],
          };
        });
      },

      removeItem: (key) =>
        set((state) => ({
          items: state.items.filter((item) => item.key !== key),
        })),

      updateQty: (key, qty) =>
        set((state) => {
          if (qty <= 0) {
            return { items: state.items.filter((item) => item.key !== key) };
          }
          return {
            items: state.items.map((item) =>
              item.key === key ? { ...item, qty } : item
            ),
          };
        }),

      clearCart: () => set({ items: [], couponCode: '' }),
    }),
    {
      name: 'hpl-clothing-bag-v1',
      partialize: (state) => ({ items: state.items, couponCode: state.couponCode }),
      onRehydrateStorage: () => (state) => {
        if (state?.items?.length) {
          state.items = state.items.map((item) => ({
            ...item,
            pricePaise: CURRENT_PRICE_PAISE,
          }));
        }
      },
    }
  )
);
