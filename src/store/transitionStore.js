import { create } from 'zustand';
import { unlockAudio } from '@/lib/mascotAudio';

/**
 * Team-specific visual themes & animation signatures for jersey click transitions.
 */
export const TEAM_TRANSITION_THEMES = {
  'arkavati-lions': {
    name: 'Arkavati Lions',
    tagline: 'Roar of Glory',
    primary: '#D4AF37',
    bright: '#F6D860',
    glow: 'rgba(212, 175, 55, 0.35)',
    bg: '#090805',
    effect: 'shockwave',
  },
  'kabini-lynx': {
    name: 'Kabini Lynx',
    tagline: 'Razor Precision',
    primary: '#9B51E0',
    bright: '#C084FC',
    glow: 'rgba(155, 81, 224, 0.38)',
    bg: '#09060E',
    effect: 'slash',
  },
  'ken-cheetahs': {
    name: 'Ken Cheetahs',
    tagline: 'Relentless Velocity',
    primary: '#EF4444',
    bright: '#FCA5A5',
    glow: 'rgba(239, 68, 68, 0.36)',
    bg: '#0D0505',
    effect: 'streak',
  },
  'shimsha-panthers': {
    name: 'Shimsha Panthers',
    tagline: 'Silent Dominance',
    primary: '#06B6D4',
    bright: '#67E8F9',
    glow: 'rgba(6, 182, 212, 0.35)',
    bg: '#050B0E',
    effect: 'sweep',
  },
  'tons-tigers': {
    name: 'Tons Tigers',
    tagline: 'Fierce Instinct',
    primary: '#F97316',
    bright: '#FDBA74',
    glow: 'rgba(249, 115, 22, 0.38)',
    bg: '#0E0704',
    effect: 'claws',
  },
  'orsang-leopards': {
    name: 'Orsang Leopards',
    tagline: 'Unstoppable Leap',
    primary: '#3B82F6',
    bright: '#93C5FD',
    glow: 'rgba(59, 130, 246, 0.38)',
    bg: '#05080F',
    effect: 'pounce',
  },
  'harangi-jaguars': {
    name: 'Harangi Jaguars',
    tagline: 'Emerald Strike',
    primary: '#10B981',
    bright: '#6EE7B7',
    glow: 'rgba(16, 185, 129, 0.36)',
    bg: '#050C08',
    effect: 'flash',
  },
};

export const useTransitionStore = create((set, get) => ({
  activeTransition: null, // { id, slug, teamSlug, productName, teamName }

  triggerTransition: (product) => {
    if (!product?.slug || get().activeTransition) return;
    unlockAudio();
    const teamSlug = product.team?.slug || 'arkavati-lions';
    set({
      activeTransition: {
        id: Date.now(),
        slug: product.slug,
        teamSlug,
        productName: product.name,
        teamName: product.team?.name || 'HPL',
      },
    });
  },

  clearTransition: () => set({ activeTransition: null }),
}));
