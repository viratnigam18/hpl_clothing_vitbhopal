import { create } from 'zustand';
import { persist } from 'zustand/middleware';

function applyThemeToDom(theme) {
  if (typeof document === 'undefined') return;
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);
  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
}

export const useThemeStore = create(
  persist(
    (set, get) => ({
      theme: 'light', // 'light' | 'dark'

      toggleTheme: () => {
        const next = get().theme === 'dark' ? 'light' : 'dark';
        applyThemeToDom(next);
        set({ theme: next });
      },

      setTheme: (value) => {
        const next = value === 'dark' ? 'dark' : 'light';
        applyThemeToDom(next);
        set({ theme: next });
      },
    }),
    {
      name: 'hpl-theme-pref-v1',
      onRehydrateStorage: () => (state) => {
        if (state?.theme) {
          applyThemeToDom(state.theme);
        }
      },
    }
  )
);
