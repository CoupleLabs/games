/* global KidsAudio */
// Shared celebratory toast/confetti, sound toggle, and unified progress/puzzle-solve reporter.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.KidsShell = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CONFETTI_COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6', '#f97316'];
  let toastTimer = null;
  let toastEl = null;

  function starString(stars, max = 3) {
    const s = Math.max(0, Math.min(max, Math.floor(Number(stars) || 0)));
    return '★'.repeat(s) + '☆'.repeat(Math.max(0, max - s));
  }

  function celebrate(title, subtitle = '', stars = 0) {
    if (typeof document === 'undefined') return;
    if (typeof KidsAudio !== 'undefined' && KidsAudio && typeof KidsAudio.win === 'function') {
      KidsAudio.win();
    }
    try {
      if (toastEl) toastEl.remove();
      clearTimeout(toastTimer);
      toastEl = document.createElement('div');
      toastEl.className = 'ks-toast';
      const starPart = stars > 0 ? ` ${starString(stars)}` : '';
      const strong = document.createElement('strong');
      strong.textContent = `${title}${starPart}`;
      toastEl.appendChild(strong);
      if (subtitle) {
        const sub = document.createElement('span');
        sub.textContent = subtitle;
        toastEl.appendChild(sub);
      }
      document.body.appendChild(toastEl);

      // Spawn lightweight CSS confetti pieces (respect reduced motion)
      const reduceMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!reduceMotion) {
        for (let i = 0; i < 18; i += 1) {
          const piece = document.createElement('i');
          piece.className = 'ks-confetti';
          piece.style.left = `${8 + Math.random() * 84}vw`;
          piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
          piece.style.animationDelay = `${(i % 6) * 0.04}s`;
          document.body.appendChild(piece);
          setTimeout(() => piece.remove(), 1500);
        }
      }

      toastTimer = setTimeout(() => {
        if (toastEl) {
          toastEl.remove();
          toastEl = null;
        }
      }, 2400);
    } catch {
      // ignore DOM errors
    }
  }

  function mountSoundToggle(container) {
    if (typeof document === 'undefined' || !container || typeof KidsAudio === 'undefined') {
      return null;
    }
    const existing = container.querySelector('.ks-sound-btn');
    if (existing) return existing;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ks-sound-btn';
    const sync = () => {
      const muted = KidsAudio.isMuted();
      btn.textContent = muted ? '🔇 静音' : '🔊 音效';
      btn.setAttribute('aria-pressed', String(!muted));
    };
    btn.addEventListener('click', () => {
      const muted = KidsAudio.toggleMute();
      sync();
      if (!muted) KidsAudio.tap();
    });
    sync();
    container.appendChild(btn);
    return btn;
  }

  function reportProgress(gameId, summary, creditSolve = true) {
    if (typeof window === 'undefined') return;
    if (summary && window.GameLibrary && typeof window.GameLibrary.report === 'function') {
      window.GameLibrary.report(gameId, summary, { silent: true });
    }
    if (creditSolve && window.Guardian && typeof window.Guardian.recordSolve === 'function') {
      window.Guardian.recordSolve(gameId);
    }
  }

  return {
    starString,
    celebrate,
    mountSoundToggle,
    reportProgress,
  };
});
