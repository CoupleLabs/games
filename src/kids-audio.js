// Zero-dependency gentle WebAudio synthesizer for 8yo educational games.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.KidsAudio = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MUTE_KEY = 'mini-games:sound-muted:v1';
  // Pentatonic + major scale frequencies (C4, D4, E4, G4, A4, C5, D5, E5, G5, C6)
  const SCALE_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 1046.5];

  let memMuted = false;
  let ctx = null;
  let listenersBound = false;

  function isMuted() {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(MUTE_KEY);
        if (raw !== null) memMuted = raw === '1';
      }
    } catch {
      // fall back to memMuted
    }
    return memMuted;
  }

  function setMuted(next) {
    memMuted = Boolean(next);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MUTE_KEY, memMuted ? '1' : '0');
      }
    } catch {
      // ignore storage failure
    }
    return memMuted;
  }

  function toggleMute() {
    return setMuted(!isMuted());
  }

  function ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!listenersBound) {
      listenersBound = true;
      window.addEventListener('guardian:pause', () => {
        try {
          if (ctx && ctx.state === 'running') ctx.suspend();
        } catch {}
      });
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      if (!ctx) ctx = new Ctor();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, dur = 0.1, type = 'triangle', vol = 0.06, delay = 0) {
    if (isMuted()) return;
    const ac = ensureContext();
    if (!ac) return;
    try {
      const start = ac.currentTime + Math.max(0, delay);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(vol, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(start);
      osc.stop(start + dur + 0.01);
    } catch {
      // ignore audio errors
    }
  }

  function tap() {
    tone(520, 0.055, 'sine', 0.045, 0);
  }

  function flip() {
    tone(420, 0.05, 'triangle', 0.045, 0);
    tone(620, 0.05, 'triangle', 0.04, 0.035);
  }

  function good() {
    tone(523.25, 0.09, 'triangle', 0.06, 0);
    tone(659.25, 0.13, 'triangle', 0.065, 0.07);
  }

  function bad() {
    tone(220, 0.11, 'triangle', 0.055, 0);
    tone(175, 0.15, 'triangle', 0.05, 0.08);
  }

  function hint() {
    tone(783.99, 0.08, 'sine', 0.05, 0);
    tone(1046.5, 0.14, 'sine', 0.055, 0.07);
  }

  function win() {
    tone(523.25, 0.11, 'triangle', 0.065, 0);
    tone(659.25, 0.11, 'triangle', 0.065, 0.09);
    tone(783.99, 0.11, 'triangle', 0.065, 0.18);
    tone(1046.5, 0.24, 'triangle', 0.075, 0.27);
  }

  function note(index = 0, dur = 0.26) {
    const i = Math.max(0, Math.min(SCALE_HZ.length - 1, Math.floor(Number(index) || 0)));
    tone(SCALE_HZ[i], dur, 'triangle', 0.08, 0);
  }

  return {
    MUTE_KEY,
    SCALE_HZ,
    isMuted,
    setMuted,
    toggleMute,
    tone,
    tap,
    flip,
    good,
    bad,
    hint,
    win,
    note,
  };
});
