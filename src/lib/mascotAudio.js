const NOISE_DURATION_SEC = 1.6;

let audioCtx = null;
let masterGain = null;
let noiseBuffer = null;
let hasUserGesture = false;
let gestureListenersAttached = false;
let audioMuted = false;
let activeSession = null;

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

function getAudioContextClass() {
  if (typeof window === 'undefined') return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

function ensureContext() {
  const Ctx = getAudioContextClass();
  if (!Ctx) return null;

  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new Ctx();
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(audioMuted ? 0 : 0.72, audioCtx.currentTime);
    masterGain.connect(audioCtx.destination);
    noiseBuffer = null;
  }

  return audioCtx;
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * NOISE_DURATION_SEC);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    // Slight pink/brown warmth so roars sound organic rather than harsh static
    lastOut = (lastOut + 0.06 * white) / 1.06;
    data[i] = white * 0.48 + lastOut * 1.45;
  }
  noiseBuffer = buffer;
  return noiseBuffer;
}

export function setAudioMuted(muted) {
  audioMuted = Boolean(muted);
  if (audioMuted) {
    stopMascotSound();
  } else if (masterGain && audioCtx && audioCtx.state === 'running') {
    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(0.72, now);
  }
}

export function unlockAudio() {
  hasUserGesture = true;
  if (audioMuted) return false;
  const ctx = ensureContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return true;
}

function cleanupSession(session) {
  if (!session) return;
  if (session.stopTimer) {
    clearTimeout(session.stopTimer);
    session.stopTimer = null;
  }
  for (const node of session.stoppables) {
    try {
      node.stop();
    } catch {
      // Node may already be stopped
    }
  }
  for (const node of session.nodes) {
    try {
      node.disconnect();
    } catch {
      // Safe disconnect ignore
    }
  }
  session.stoppables = [];
  session.nodes = [];
}

export function stopMascotSound() {
  if (!activeSession) return;
  const session = activeSession;
  activeSession = null;

  if (audioCtx && session.sessionGain) {
    try {
      const now = audioCtx.currentTime;
      session.sessionGain.gain.cancelScheduledValues(now);
      session.sessionGain.gain.setValueAtTime(
        Math.max(0.0001, session.sessionGain.gain.value),
        now
      );
      session.sessionGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    } catch {
      // Ignore WebAudio scheduling errors during teardown
    }
  }

  setTimeout(() => {
    cleanupSession(session);
  }, 55);
}

/**
 * Distinct big-cat acoustic recipes (synthesized offline/zero external URLs):
 * - arkavati-lions:   Deep chest lion roar (low brassy sawtooth + warm sub + chest noise burst)
 * - kabini-lynx:      Sharp lynx snarl/hiss (mid-high raspy triangle + FM vibrato + high bandpass hiss)
 * - ken-cheetahs:     Agile cheetah chirp-into-growl (2 quick high chirps followed by tight mid growl)
 * - shimsha-panthers: Shadowy dark panther growl (low prowling sub-growl + gritty formant sweep)
 * - tons-tigers:      Heavy resonant tiger chuff/roar (deep guttural sawtooth + wide rumble sweep)
 * - orsang-leopards:  Rasping sawing leopard growl (pulsed AM coarse saw + gritty midrange noise)
 * - harangi-jaguars:  Thunderous jungle jaguar roar/grunt (pulsed low growl-bark bursts with deep chest)
 */
const MASCOT_PROFILES = {
  'arkavati-lions': {
    duration: 1.05,
    build(ctx, out, session) {
      const now = ctx.currentTime;

      // Sub chest body
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(76, now);
      sub.frequency.exponentialRampToValueAtTime(98, now + 0.16);
      sub.frequency.exponentialRampToValueAtTime(52, now + 0.98);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.exponentialRampToValueAtTime(0.45, now + 0.1);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
      sub.connect(subGain).connect(out);

      // Growling vocal cords (sawtooth + LFO growl)
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const oscGain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(148, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(68, now + 0.95);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(28, now);
      lfoGain.gain.setValueAtTime(18, now);
      lfo.connect(lfoGain).connect(osc.frequency);

      filter.type = 'lowpass';
      filter.Q.setValueAtTime(3.2, now);
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(620, now + 0.22);
      filter.frequency.exponentialRampToValueAtTime(190, now + 0.96);

      oscGain.gain.setValueAtTime(0.001, now);
      oscGain.gain.exponentialRampToValueAtTime(0.32, now + 0.12);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

      osc.connect(filter).connect(oscGain).connect(out);

      // Breath / roar air
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(420, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(760, now + 0.25);
      noiseFilter.frequency.exponentialRampToValueAtTime(260, now + 0.95);
      noiseFilter.Q.setValueAtTime(1.4, now);
      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.38, now + 0.14);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
      noise.connect(noiseFilter).connect(noiseGain).connect(out);

      sub.start(now);
      osc.start(now);
      lfo.start(now);
      noise.start(now);
      sub.stop(now + 1.04);
      osc.stop(now + 1.04);
      lfo.stop(now + 1.04);
      noise.stop(now + 1.04);

      session.stoppables.push(sub, osc, lfo, noise);
      session.nodes.push(sub, subGain, osc, lfo, lfoGain, filter, oscGain, noise, noiseFilter, noiseGain);
    },
  },

  'kabini-lynx': {
    duration: 0.9,
    build(ctx, out, session) {
      const now = ctx.currentTime;

      // Sharp wildcat snarl + throat rasp
      const osc = ctx.createOscillator();
      const fm = ctx.createOscillator();
      const fmGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const oscGain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(145, now + 0.82);

      fm.type = 'triangle';
      fm.frequency.setValueAtTime(42, now);
      fmGain.gain.setValueAtTime(38, now);
      fm.connect(fmGain).connect(osc.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(920, now);
      filter.frequency.exponentialRampToValueAtTime(1450, now + 0.18);
      filter.frequency.exponentialRampToValueAtTime(520, now + 0.82);
      filter.Q.setValueAtTime(2.6, now);

      oscGain.gain.setValueAtTime(0.001, now);
      oscGain.gain.exponentialRampToValueAtTime(0.32, now + 0.06);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

      osc.connect(filter).connect(oscGain).connect(out);

      // Lynx hiss burst
      const hiss = ctx.createBufferSource();
      hiss.buffer = getNoiseBuffer(ctx);
      const hissFilter = ctx.createBiquadFilter();
      hissFilter.type = 'bandpass';
      hissFilter.frequency.setValueAtTime(2200, now);
      hissFilter.frequency.exponentialRampToValueAtTime(1250, now + 0.78);
      hissFilter.Q.setValueAtTime(1.8, now);
      const hissGain = ctx.createGain();
      hissGain.gain.setValueAtTime(0.001, now);
      hissGain.gain.exponentialRampToValueAtTime(0.26, now + 0.08);
      hissGain.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
      hiss.connect(hissFilter).connect(hissGain).connect(out);

      osc.start(now);
      fm.start(now);
      hiss.start(now);
      osc.stop(now + 0.88);
      fm.stop(now + 0.88);
      hiss.stop(now + 0.88);

      session.stoppables.push(osc, fm, hiss);
      session.nodes.push(osc, fm, fmGain, filter, oscGain, hiss, hissFilter, hissGain);
    },
  },

  'ken-cheetahs': {
    duration: 0.92,
    build(ctx, out, session) {
      const now = ctx.currentTime;

      // Two fast signature cheetah chirps (0.0s and 0.16s) followed by agile sprint growl
      const chirpOffsets = [0, 0.16];
      for (const offset of chirpOffsets) {
        const chirp = ctx.createOscillator();
        const chirpGain = ctx.createGain();
        chirp.type = 'triangle';
        chirp.frequency.setValueAtTime(1480, now + offset);
        chirp.frequency.exponentialRampToValueAtTime(2150, now + offset + 0.045);
        chirp.frequency.exponentialRampToValueAtTime(980, now + offset + 0.11);

        chirpGain.gain.setValueAtTime(0.001, now + offset);
        chirpGain.gain.exponentialRampToValueAtTime(0.28, now + offset + 0.025);
        chirpGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);

        chirp.connect(chirpGain).connect(out);
        chirp.start(now + offset);
        chirp.stop(now + offset + 0.13);
        session.stoppables.push(chirp);
        session.nodes.push(chirp, chirpGain);
      }

      // Trailing mid-range cheetah growl
      const growl = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const growlGain = ctx.createGain();

      const startAt = now + 0.3;
      growl.type = 'sawtooth';
      growl.frequency.setValueAtTime(190, startAt);
      growl.frequency.exponentialRampToValueAtTime(110, startAt + 0.56);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(34, startAt);
      lfoGain.gain.setValueAtTime(24, startAt);
      lfo.connect(lfoGain).connect(growl.frequency);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, startAt);
      filter.frequency.exponentialRampToValueAtTime(300, startAt + 0.56);
      filter.Q.setValueAtTime(2.5, startAt);

      growlGain.gain.setValueAtTime(0.001, startAt);
      growlGain.gain.exponentialRampToValueAtTime(0.28, startAt + 0.08);
      growlGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.58);

      growl.connect(filter).connect(growlGain).connect(out);
      growl.start(startAt);
      lfo.start(startAt);
      growl.stop(startAt + 0.6);
      lfo.stop(startAt + 0.6);

      session.stoppables.push(growl, lfo);
      session.nodes.push(growl, lfo, lfoGain, filter, growlGain);
    },
  },

  'shimsha-panthers': {
    duration: 1.0,
    build(ctx, out, session) {
      const now = ctx.currentTime;

      // Dark stealthy panther sub-growl
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(62, now);
      sub.frequency.exponentialRampToValueAtTime(44, now + 0.94);
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.exponentialRampToValueAtTime(0.42, now + 0.14);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      sub.connect(subGain).connect(out);

      const growl = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const growlGain = ctx.createGain();

      growl.type = 'sawtooth';
      growl.frequency.setValueAtTime(92, now);
      growl.frequency.exponentialRampToValueAtTime(118, now + 0.25);
      growl.frequency.exponentialRampToValueAtTime(58, now + 0.92);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(24, now);
      lfoGain.gain.setValueAtTime(14, now);
      lfo.connect(lfoGain).connect(growl.frequency);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(280, now);
      filter.frequency.exponentialRampToValueAtTime(480, now + 0.3);
      filter.frequency.exponentialRampToValueAtTime(175, now + 0.9);
      filter.Q.setValueAtTime(3.0, now);

      growlGain.gain.setValueAtTime(0.001, now);
      growlGain.gain.exponentialRampToValueAtTime(0.35, now + 0.15);
      growlGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

      growl.connect(filter).connect(growlGain).connect(out);

      const breath = ctx.createBufferSource();
      breath.buffer = getNoiseBuffer(ctx);
      const breathFilter = ctx.createBiquadFilter();
      breathFilter.type = 'lowpass';
      breathFilter.frequency.setValueAtTime(540, now);
      breathFilter.frequency.exponentialRampToValueAtTime(220, now + 0.9);
      const breathGain = ctx.createGain();
      breathGain.gain.setValueAtTime(0.001, now);
      breathGain.gain.exponentialRampToValueAtTime(0.24, now + 0.16);
      breathGain.gain.exponentialRampToValueAtTime(0.001, now + 0.94);
      breath.connect(breathFilter).connect(breathGain).connect(out);

      sub.start(now);
      growl.start(now);
      lfo.start(now);
      breath.start(now);
      sub.stop(now + 0.98);
      growl.stop(now + 0.98);
      lfo.stop(now + 0.98);
      breath.stop(now + 0.98);

      session.stoppables.push(sub, growl, lfo, breath);
      session.nodes.push(sub, subGain, growl, lfo, lfoGain, filter, growlGain, breath, breathFilter, breathGain);
    },
  },

  'tons-tigers': {
    duration: 1.08,
    build(ctx, out, session) {
      const now = ctx.currentTime;

      // Massive low tiger chuff-roar with double harmonic body
      const bodyA = ctx.createOscillator();
      const bodyB = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const bodyGain = ctx.createGain();

      bodyA.type = 'sawtooth';
      bodyB.type = 'triangle';
      bodyA.frequency.setValueAtTime(98, now);
      bodyA.frequency.exponentialRampToValueAtTime(132, now + 0.18);
      bodyA.frequency.exponentialRampToValueAtTime(54, now + 1.02);

      bodyB.frequency.setValueAtTime(64, now);
      bodyB.frequency.exponentialRampToValueAtTime(42, now + 1.02);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(22, now);
      lfoGain.gain.setValueAtTime(16, now);
      lfo.connect(lfoGain).connect(bodyA.frequency);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(380, now);
      filter.frequency.exponentialRampToValueAtTime(720, now + 0.22);
      filter.frequency.exponentialRampToValueAtTime(170, now + 1.02);
      filter.Q.setValueAtTime(3.6, now);

      bodyGain.gain.setValueAtTime(0.001, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.42, now + 0.1);
      bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 1.04);

      bodyA.connect(filter);
      bodyB.connect(filter);
      filter.connect(bodyGain).connect(out);

      // Tiger roar breath surge
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(360, now);
      nFilter.frequency.exponentialRampToValueAtTime(640, now + 0.22);
      nFilter.frequency.exponentialRampToValueAtTime(210, now + 1.0);
      nFilter.Q.setValueAtTime(1.2, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.exponentialRampToValueAtTime(0.36, now + 0.12);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 1.02);
      noise.connect(nFilter).connect(nGain).connect(out);

      bodyA.start(now);
      bodyB.start(now);
      lfo.start(now);
      noise.start(now);
      bodyA.stop(now + 1.06);
      bodyB.stop(now + 1.06);
      lfo.stop(now + 1.06);
      noise.stop(now + 1.06);

      session.stoppables.push(bodyA, bodyB, lfo, noise);
      session.nodes.push(bodyA, bodyB, lfo, lfoGain, filter, bodyGain, noise, nFilter, nGain);
    },
  },

  'orsang-leopards': {
    duration: 0.96,
    build(ctx, out, session) {
      const now = ctx.currentTime;

      // Sawing leopard growl: 3 coarse rasping pulses
      const pulses = [
        { offset: 0.0, dur: 0.26, f0: 145, f1: 98 },
        { offset: 0.28, dur: 0.26, f0: 158, f1: 92 },
        { offset: 0.56, dur: 0.34, f0: 136, f1: 72 },
      ];

      for (const p of pulses) {
        const osc = ctx.createOscillator();
        const am = ctx.createOscillator();
        const amGain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        const t = now + p.offset;

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(p.f0, t);
        osc.frequency.exponentialRampToValueAtTime(p.f1, t + p.dur);

        am.type = 'sine';
        am.frequency.setValueAtTime(32, t);
        amGain.gain.setValueAtTime(22, t);
        am.connect(amGain).connect(osc.frequency);

        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(520, t);
        filter.frequency.exponentialRampToValueAtTime(290, t + p.dur);
        filter.Q.setValueAtTime(2.2, t);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.32, t + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, t + p.dur);

        osc.connect(filter).connect(gain).connect(out);
        osc.start(t);
        am.start(t);
        osc.stop(t + p.dur + 0.02);
        am.stop(t + p.dur + 0.02);

        session.stoppables.push(osc, am);
        session.nodes.push(osc, am, amGain, filter, gain);
      }

      // Underlying grit breath
      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(640, now);
      nFilter.Q.setValueAtTime(1.5, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.exponentialRampToValueAtTime(0.2, now + 0.08);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
      noise.connect(nFilter).connect(nGain).connect(out);
      noise.start(now);
      noise.stop(now + 0.94);

      session.stoppables.push(noise);
      session.nodes.push(noise, nFilter, nGain);
    },
  },

  'harangi-jaguars': {
    duration: 1.0,
    build(ctx, out, session) {
      const now = ctx.currentTime;

      // Jaguar roaring saw/grunt bursts: heavy chest bark + trailing rumble
      const bursts = [
        { offset: 0.0, dur: 0.22, f0: 112, f1: 74, peak: 0.42 },
        { offset: 0.24, dur: 0.22, f0: 122, f1: 70, peak: 0.38 },
        { offset: 0.48, dur: 0.44, f0: 108, f1: 54, peak: 0.36 },
      ];

      for (const b of bursts) {
        const sub = ctx.createOscillator();
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        const t = now + b.offset;

        sub.type = 'sine';
        sub.frequency.setValueAtTime(b.f0 * 0.68, t);
        sub.frequency.exponentialRampToValueAtTime(b.f1 * 0.65, t + b.dur);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(b.f0, t);
        osc.frequency.exponentialRampToValueAtTime(b.f1, t + b.dur);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(480, t);
        filter.frequency.exponentialRampToValueAtTime(210, t + b.dur);
        filter.Q.setValueAtTime(3.0, t);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(b.peak, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + b.dur);

        sub.connect(filter);
        osc.connect(filter);
        filter.connect(gain).connect(out);

        sub.start(t);
        osc.start(t);
        sub.stop(t + b.dur + 0.02);
        osc.stop(t + b.dur + 0.02);

        session.stoppables.push(sub, osc);
        session.nodes.push(sub, osc, filter, gain);
      }

      const noise = ctx.createBufferSource();
      noise.buffer = getNoiseBuffer(ctx);
      const nFilter = ctx.createBiquadFilter();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(390, now);
      nFilter.Q.setValueAtTime(1.3, now);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.exponentialRampToValueAtTime(0.28, now + 0.08);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.94);
      noise.connect(nFilter).connect(nGain).connect(out);
      noise.start(now);
      noise.stop(now + 0.96);

      session.stoppables.push(noise);
      session.nodes.push(noise, nFilter, nGain);
    },
  },
};

export function playMascotSound(teamSlug, enabled = true) {
  if (!enabled || audioMuted || !hasUserGesture) return false;
  const ctx = ensureContext();
  if (!ctx) return false;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  stopMascotSound();

  const profile = MASCOT_PROFILES[teamSlug] || MASCOT_PROFILES['arkavati-lions'];
  const now = ctx.currentTime;
  const sessionGain = ctx.createGain();
  sessionGain.gain.setValueAtTime(1, now);
  sessionGain.connect(masterGain);

  const session = {
    sessionGain,
    stoppables: [],
    nodes: [sessionGain],
    stopTimer: null,
  };
  activeSession = session;

  profile.build(ctx, sessionGain, session);

  session.stopTimer = setTimeout(() => {
    if (activeSession === session) {
      activeSession = null;
    }
    cleanupSession(session);
  }, Math.ceil(profile.duration * 1000) + 120);

  return true;
}
