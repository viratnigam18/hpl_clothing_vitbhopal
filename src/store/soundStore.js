import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { setAudioMuted, stopMascotSound, unlockAudio } from '@/lib/mascotAudio';

export const useSoundStore = create(
  persist(
    (set, get) => ({
      soundEnabled: true,

      toggleSound: () => {
        const next = !get().soundEnabled;
        setAudioMuted(!next);
        if (next) {
          unlockAudio();
        } else {
          stopMascotSound();
        }
        set({ soundEnabled: next });
      },

      setSoundEnabled: (value) => {
        const next = Boolean(value);
        setAudioMuted(!next);
        if (next) {
          unlockAudio();
        } else {
          stopMascotSound();
        }
        set({ soundEnabled: next });
      },
    }),
    {
      name: 'hpl-sound-pref-v1',
      onRehydrateStorage: () => (state) => {
        if (state) {
          setAudioMuted(!state.soundEnabled);
        }
      },
    }
  )
);
