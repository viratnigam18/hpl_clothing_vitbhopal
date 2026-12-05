const MASCOT_AUDIO_MAP = {
  'kabini-lynx': '/audio/mascots/kabini-lynx.mp3',
  'ken-cheetahs': '/audio/mascots/ken-cheetahs.mp3',
  'shimsha-panthers': '/audio/mascots/shimsha-panthers.mp3',
  'tons-tigers': '/audio/mascots/tons-tigers.mp3',
  'orsang-leopards': '/audio/mascots/orsang-leopards.mp3',
  'arkavati-lions': '/audio/mascots/arkavati-lions.mp3',
  'harangi-jaguars': '/audio/mascots/harangi-jaguars.mp3',
};

let hasUserGesture = false;
let gestureListenersAttached = false;
let audioMuted = false;
let activeAudio = null;
const audioCache = new Map();

function markGesture() {
  hasUserGesture = true;
}

export function initAudioGestureListeners() {
  if (gestureListenersAttached || typeof window === 'undefined') return;
  gestureListenersAttached = true;
  window.addEventListener('pointerdown', markGesture, { passive: true });
  window.addEventListener('keydown', markGesture, { passive: true });
  window.addEventListener('touchstart', markGesture, { passive: true });
}

if (typeof window !== 'undefined') {
  initAudioGestureListeners();
}

function getOrCreateAudio(src) {
  if (typeof Audio === 'undefined') return null;
  let audio = audioCache.get(src);
  if (!audio) {
    audio = new Audio(src);
    audio.preload = 'auto';
    audioCache.set(src, audio);
  }
  return audio;
}

export function setAudioMuted(muted) {
  audioMuted = Boolean(muted);
  if (audioMuted) {
    stopMascotSound();
  }
}

export function unlockAudio() {
  hasUserGesture = true;
  if (audioMuted) return false;
  return true;
}

export function stopMascotSound() {
  if (!activeAudio) return;
  try {
    activeAudio.pause();
    activeAudio.currentTime = 0;
  } catch {
    // Ignore pause errors
  }
  activeAudio = null;
}

export function playMascotSound(teamSlug, enabled = true) {
  if (!enabled || audioMuted || typeof window === 'undefined') return false;
  if (!hasUserGesture) return false;

  const src = MASCOT_AUDIO_MAP[teamSlug];
  if (!src) return false;

  stopMascotSound();

  const audio = getOrCreateAudio(src);
  if (!audio) return false;

  try {
    audio.currentTime = 0;
    audio.volume = 0.72;
    activeAudio = audio;

    audio.onended = () => {
      if (activeAudio === audio) {
        activeAudio = null;
      }
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        if (activeAudio === audio) activeAudio = null;
      });
    }
    return true;
  } catch {
    activeAudio = null;
    return false;
  }
}
