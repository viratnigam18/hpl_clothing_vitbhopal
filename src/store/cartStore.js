import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { JERSEY_STYLES } from '@/data/mockData';

/**
 * Persisted Zustand cart store for HPL Clothing.
 * Supports multiple team jerseys, cuts, and sizes.
 */
export const useCartStore = create(
  persist(
    (set) => ({
      items: [],
      isOpen: false,

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),

      addItem: (product, styleObj = JERSEY_STYLES[0], size = 'L', qty = 1, openDrawer = true) => {
        if (!product) return;
        const resolvedStyle = styleObj || JERSEY_STYLES[0];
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
                pricePaise: product.price || 40000,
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

      clearCart: () => set({ items: [] }),
    }),
    {
      name: 'hpl-clothing-bag-v1',
      partialize: (state) => ({ items: state.items }),
    }
  )
);
