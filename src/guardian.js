/* global GuardianCore, GuardianQuiz */
(function (root) {
  'use strict';

  if (!root.GuardianCore || typeof document === 'undefined') return;
  const Core = root.GuardianCore;
  const Quiz = root.GuardianQuiz || null;
  const THEME_KEY = 'mini-games:theme:v1';
  const SOUND_MUTE_KEY = 'mini-games:sound-muted:v1';

  const gameScript = document.querySelector('script[data-game]');
  const gameId = gameScript ? gameScript.dataset.game : 'portal';
  const isGamePage = gameId !== 'portal';
  const guardianScript = document.currentScript || document.querySelector('script[src$="src/guardian.js"]');
  const portalHref = guardianScript && typeof guardianScript.getAttribute === 'function' && guardianScript.getAttribute('src')
    ? guardianScript.getAttribute('src').replace(/src\/guardian\.js(?:\?.*)?$/, 'index.html')
    : '../../index.html';
  const tabId = 'tab-' + Math.random().toString(36).slice(2, 10);

  let memData = Core.normalize(null, Date.now());
  let storageAvailable = true;
  let lastStoredRaw;
  const storageWarning = '浏览器暂时无法保存，计时和更改仅在本页生效。';
  let lastInputAt = Date.now();
  let lastTickAt = Date.now();
  let lastMonoAt = root.performance && typeof root.performance.now === 'function' ? root.performance.now() : null;
  let lastMoveMarkAt = 0;
  let lastMoveX = null;
  let lastMoveY = null;
  let pillDismissed = false;
  let isLocked = false;
  let modalPaused = false;
  let currentStatus = 'ok';
  let currentGate = null;
  let parentAuthed = false;
  let curfewBypassUntil = 0;
  let currentTheme = 'dark';

  let overlayQuizMode = null; // null | 'gate' | 'bonus'
  let awaitingGateDismiss = false;
  let quizState = null;
  let notebookTab = 'all';

  function readData(now) {
    // A readable but stale snapshot must not undo a failed write.
    if (storageAvailable) {
      try {
        const raw = root.localStorage.getItem(Core.STORAGE_KEY);
        memData = Core.normalize(raw ? JSON.parse(raw) : null, now);
        lastStoredRaw = raw;
        return memData;
      } catch {
        storageAvailable = false;
      }
    }
    memData = Core.normalize(memData, now);
    return memData;
  }

  function writeData(next) {
    memData = next;
    try {
      // Retry only against the known snapshot, never overwrite another tab's updates.
      if (!storageAvailable && root.localStorage.getItem(Core.STORAGE_KEY) !== lastStoredRaw) {
        return false;
      }
      const raw = JSON.stringify(next);
      root.localStorage.setItem(Core.STORAGE_KEY, raw);
      lastStoredRaw = raw;
      storageAvailable = true;
      return true;
    } catch {
      storageAvailable = false;
      return false;
    }
  }

  function readTheme() {
    try {
      const saved = root.localStorage.getItem(THEME_KEY);
      if (saved === 'warm' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return currentTheme;
  }

  function applyTheme(nextTheme) {
    currentTheme = nextTheme === 'warm' ? 'warm' : 'dark';
    if (document.documentElement && document.documentElement.dataset) {
      document.documentElement.dataset.theme = currentTheme;
    }
    try {
      root.localStorage.setItem(THEME_KEY, currentTheme);
    } catch {
      // ignore storage errors
    }
    syncThemeButtons();
    return currentTheme;
  }

  function toggleTheme() {
    return applyTheme(currentTheme === 'warm' ? 'dark' : 'warm');
  }

  function syncThemeButtons() {
    const label = currentTheme === 'warm' ? '🌙 暗色' : '🌞 护眼明色';
    const shortLabel = currentTheme === 'warm' ? '🌙' : '🌞';
    const portalBtn = document.getElementById('guardian-theme-toggle');
    if (portalBtn) portalBtn.textContent = label;
    if (typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('.g-inline-theme').forEach((btn) => {
        btn.textContent = shortLabel;
        btn.setAttribute('aria-label', currentTheme === 'warm' ? '切换极客暗色主题' : '切换儿童护眼明色主题');
        btn.title = currentTheme === 'warm' ? '切换暗色主题' : '切换护眼明色主题';
      });
    }
  }

  function isSoundMuted() {
    try {
      return root.localStorage.getItem(SOUND_MUTE_KEY) === '1';
    } catch {
      return false;
    }
  }

  function playChime(kind) {
    if (isSoundMuted()) return;
    const Ctor = root.AudioContext || root.webkitAudioContext;
    if (!Ctor) return;
    try {
      const ac = new Ctor();
      const notes = kind === 'end' ? [523.25, 659.25, 783.99] : [659.25, 523.25];
      notes.forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        const t = ac.currentTime + idx * 0.14;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.06, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 0.26);
      });
      if (typeof setTimeout === 'function') {
        setTimeout(() => { try { ac.close(); } catch {} }, 900);
      }
    } catch {
      // ignore audio restrictions
    }
  }

  function acquireOrRenewLease(now) {
    if (document.visibilityState !== 'visible') return false;
    if (!storageAvailable) return true;
    try {
      const raw = root.localStorage.getItem(Core.LEASE_KEY);
      const lease = raw ? JSON.parse(raw) : null;
      if (lease && lease.tab !== tabId && lease.until > now) {
        return false;
      }
      root.localStorage.setItem(Core.LEASE_KEY, JSON.stringify({ tab: tabId, until: now + 3000 }));
      return true;
    } catch {
      return true;
    }
  }

  function releaseLease() {
    if (!storageAvailable) return;
    try {
      const raw = root.localStorage.getItem(Core.LEASE_KEY);
      const lease = raw ? JSON.parse(raw) : null;
      if (lease && lease.tab === tabId) {
        root.localStorage.removeItem(Core.LEASE_KEY);
      }
    } catch {
      // Ignore storage errors on unload.
    }
  }

  function formatMinutes(ms) {
    return Math.max(1, Math.ceil(ms / 60000));
  }

  function formatCountdown(ms) {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function formatAuditTime(ts) {
    try {
      const d = new Date(ts);
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const hh = String(d.getHours()).padStart(2, '0');
      const mi = String(d.getMinutes()).padStart(2, '0');
      return `${mm}-${dd} ${hh}:${mi}`;
    } catch {
      return '';
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function canSpeak() {
    return typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.SpeechSynthesisUtterance === 'function';
  }

  function stopSpeech() {
    if (!canSpeak()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speech errors in restricted runtimes.
    }
  }

  function speakText(text, lang) {
    if (!canSpeak() || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new window.SpeechSynthesisUtterance(String(text));
      u.lang = lang || 'zh-CN';
      u.rate = lang === 'en-GB' ? 0.92 : 0.96;
      window.speechSynthesis.speak(u);
    } catch {
      // Ignore speech synthesis errors.
    }
  }

  function effectiveEval(data, now) {
    const ev = Core.evaluate(data, now, gameId);
    if (ev.status === 'curfew' && now < curfewBypassUntil) {
      const copy = { ...data, settings: { ...data.settings, curfewStart: '00:00', curfewEnd: '00:00' } };
      return Core.evaluate(copy, now, gameId);
    }
    return ev;
  }

  function anyStudyModalOpen() {
    return Boolean(
      (quizDialogEl && quizDialogEl.open) ||
      (notebookDialogEl && notebookDialogEl.open)
    );
  }

  // Inject warm kid-friendly guardian CSS (kept self-contained, no extra CSS file).
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    #guardian-pill {
      position: fixed;
      top: 12px;
      right: 12px;
      z-index: 2147483000;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      border-radius: 999px;
      background: #fff7e6;
      color: #4a3419;
      border: 2px solid #f5b963;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
      font: 600 13px/1.3 -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    #guardian-pill[hidden] { display: none !important; }
    #guardian-pill button {
      all: unset;
      cursor: pointer;
      padding: 2px 6px;
      border-radius: 999px;
      background: #f5dfb8;
      color: #4a3419;
      font-size: 12px;
    }
    .g-inline-tools {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      max-width: 100%;
    }
    .g-inline-btn {
      all: unset;
      box-sizing: border-box;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      padding: 3px 8px;
      border-radius: 999px;
      font: 600 12px/1.3 -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
      background: #232a1d;
      color: #ffe299;
      border: 1px solid #d99b38;
      white-space: nowrap;
    }
    html[data-theme="warm"] .g-inline-btn {
      background: #fff3d6;
      color: #6b3f00;
      border-color: #e2b870;
    }
    .g-inline-btn:focus-visible { outline: 2px solid #f59e0b; outline-offset: 2px; }
    #guardian-overlay {
      position: fixed;
      inset: 0;
      z-index: 2147483000;
      display: grid;
      place-items: center;
      padding: 12px;
      overflow-y: auto;
      background: rgba(254, 246, 232, 0.97);
      color: #3d2c1e;
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    #guardian-overlay[hidden] { display: none !important; }
    .g-card {
      width: min(460px, 95vw);
      max-height: 92vh;
      overflow-y: auto;
      box-sizing: border-box;
      background: #ffffff;
      border: 2px solid #f2c98a;
      border-radius: 20px;
      padding: 22px 20px;
      text-align: center;
      box-shadow: 0 14px 40px rgba(105, 72, 31, 0.18);
    }
    .g-card.gq-card {
      width: min(560px, 95vw);
      text-align: left;
      padding: 18px 18px 20px;
    }
    .g-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 999px;
      background: #fff1d6;
      color: #9c5a00;
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 10px;
    }
    .g-card h2 {
      margin: 0 0 10px;
      font-size: 21px;
      color: #2f2014;
    }
    .g-card p {
      margin: 0 0 12px;
      font-size: 14px;
      line-height: 1.65;
      color: #5c4632;
    }
    .g-breath {
      width: 96px;
      height: 96px;
      margin: 14px auto 16px;
      border-radius: 50%;
      background: radial-gradient(circle, #b7f0d4 0%, #58c996 70%);
      display: grid;
      place-items: center;
      color: #0f422b;
      font-weight: 700;
      font-size: 20px;
      font-variant-numeric: tabular-nums;
      animation: gBreath 6s ease-in-out infinite;
    }
    @keyframes gBreath {
      0%, 100% { transform: scale(0.92); opacity: 0.9; }
      50% { transform: scale(1.08); opacity: 1; }
    }
    .g-summary {
      background: #fffaf0;
      border: 1px solid #f0dec2;
      border-radius: 12px;
      padding: 10px 12px;
      margin: 0 0 16px;
      font-size: 13px;
      color: #5a432e;
    }
    .g-actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: 10px;
    }
    .g-btn {
      all: unset;
      box-sizing: border-box;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 40px;
      padding: 0 14px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 600;
      background: #f4e6d0;
      color: #3d2c1e;
      border: 1px solid #dfcaa7;
      text-decoration: none;
    }
    .g-btn:disabled { opacity: 0.55; cursor: default; }
    .g-btn:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }
    .g-btn.g-primary {
      background: #2f9e6f;
      color: #ffffff;
      border-color: #25855c;
    }
    .g-btn.g-amber {
      background: #f59e0b;
      color: #ffffff;
      border-color: #d97706;
    }
    .g-btn.g-sm {
      min-height: 32px;
      padding: 0 10px;
      font-size: 12px;
      border-radius: 8px;
    }
    .gq-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 10px;
    }
    .gq-progress-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 11px;
      border-radius: 999px;
      background: #fff1d6;
      color: #9c5a00;
      font-size: 12px;
      font-weight: 700;
    }
    .gq-tabs {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
      margin-bottom: 10px;
    }
    .gq-tabs.gn-tabs {
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }
    .gq-tab {
      all: unset;
      box-sizing: border-box;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      min-height: 36px;
      padding: 4px 6px;
      border-radius: 10px;
      font-size: 12px;
      font-weight: 700;
      background: #f7efe0;
      color: #5c4632;
      border: 1.5px solid #e5d2b3;
      text-align: center;
    }
    .gq-tab.is-active {
      background: #2f9e6f;
      color: #ffffff;
      border-color: #227e56;
    }
    .gq-tab:disabled { opacity: 0.65; cursor: default; }
    .gq-tab:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }
    .gq-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }
    .gq-cat {
      font-size: 12px;
      font-weight: 700;
      color: #1e6091;
      background: #e6f4ff;
      padding: 3px 9px;
      border-radius: 999px;
    }
    .gq-review-badge {
      font-size: 11.5px;
      font-weight: 700;
      color: #b45309;
      background: #fef3c7;
      padding: 3px 8px;
      border-radius: 999px;
    }
    .gq-tools {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .gq-title {
      margin: 0 0 8px;
      font-size: 18px;
      line-height: 1.35;
      color: #2c1e12;
    }
    .gq-figure {
      margin: 0 0 10px;
      border-radius: 14px;
      overflow: hidden;
      background: #fffdf8;
      line-height: 0;
    }
    .gq-figure svg {
      width: 100%;
      height: auto;
      max-height: 162px;
      display: block;
    }
    .gq-context {
      background: #fffaf0;
      border: 1px solid #f0dec2;
      border-radius: 12px;
      padding: 10px 12px;
      margin: 0 0 10px;
      font-size: 13.5px;
      line-height: 1.6;
      color: #4a3623;
    }
    .gq-prompt {
      font-size: 15px;
      font-weight: 700;
      line-height: 1.5;
      color: #2b1d12;
      margin: 0 0 8px;
    }
    .gq-hint-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 8px;
    }
    .gq-feedback {
      font-size: 13px;
      font-weight: 600;
      color: #c2410c;
      min-height: 18px;
    }
    .gq-hint {
      background: #fffbeb;
      border: 1px dashed #f59e0b;
      border-radius: 10px;
      padding: 8px 11px;
      margin: 0 0 10px;
      font-size: 13px;
      line-height: 1.55;
      color: #92400e;
    }
    .gq-options {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 12px;
    }
    .gq-opt {
      all: unset;
      box-sizing: border-box;
      cursor: pointer;
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 10px 11px;
      border-radius: 12px;
      border: 1.5px solid #e2cfa9;
      background: #fffdf9;
      color: #2f2014;
      font-size: 13.5px;
      line-height: 1.45;
      font-weight: 600;
      word-break: break-word;
    }
    .gq-opt:hover:not(:disabled) {
      border-color: #2f9e6f;
      background: #f2fbf6;
    }
    .gq-opt:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }
    .gq-opt:disabled { cursor: default; }
    .gq-opt-key {
      flex: none;
      width: 22px;
      height: 22px;
      border-radius: 999px;
      background: #f4e6d0;
      color: #5a432e;
      font-size: 12px;
      font-weight: 800;
      display: grid;
      place-items: center;
    }
    .gq-opt.is-wrong {
      border-color: #ef4444;
      background: #fef2f2;
      color: #991b1b;
    }
    .gq-opt.is-wrong .gq-opt-key {
      background: #ef4444;
      color: #ffffff;
    }
    .gq-opt.is-correct {
      border-color: #16a34a;
      background: #ecfdf5;
      color: #14532d;
    }
    .gq-opt.is-correct .gq-opt-key {
      background: #16a34a;
      color: #ffffff;
    }
    .gq-takeaway {
      background: linear-gradient(135deg, #ecfdf5, #fffbeb);
      border: 1.5px solid #86efac;
      border-radius: 14px;
      padding: 12px 13px;
      margin: 0 0 12px;
    }
    .gq-takeaway-head {
      font-size: 14px;
      font-weight: 800;
      color: #15803d;
      margin: 0 0 6px;
    }
    .gq-explain {
      font-size: 13px;
      line-height: 1.6;
      color: #374151;
      margin: 0 0 8px;
    }
    .gq-tip-box {
      background: #ffffff;
      border-left: 4px solid #f59e0b;
      border-radius: 8px;
      padding: 8px 10px;
      font-size: 13px;
      line-height: 1.6;
      color: #78350f;
      white-space: pre-line;
    }
    .gq-tip-box strong {
      display: block;
      color: #b45309;
      margin-bottom: 2px;
    }
    .gq-footer {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      padding-top: 8px;
      border-top: 1px solid #f1e4cf;
    }
    .gn-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin: 10px 0 12px;
    }
    .gn-item {
      border: 1.5px solid #edd9b8;
      border-radius: 14px;
      background: #ffffff;
      padding: 12px;
    }
    .gn-item-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 6px;
    }
    .gn-item-head strong { font-size: 14.5px; color: #2b1d12; }
    .gn-mini-svg svg {
      width: 100%;
      height: auto;
      max-height: 112px;
      display: block;
      margin-bottom: 8px;
    }
    .gn-empty {
      text-align: center;
      padding: 24px 12px;
      color: #6e5740;
      font-size: 14px;
    }
    @media (max-width: 520px) {
      .gq-options { grid-template-columns: 1fr; }
      .gq-tabs.gn-tabs { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .g-card.gq-card { padding: 14px 13px 16px; }
      .gq-title { font-size: 16.5px; }
    }
    #guardian-dialog,
    #guardian-quiz-dialog,
    #guardian-notebook-dialog {
      margin: auto;
      padding: 0;
      border: 2px solid #e7c188;
      border-radius: 18px;
      background: #fffdf8;
      color: #352618;
      width: min(500px, 95vw);
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.35);
      font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
      z-index: 2147483001;
    }
    #guardian-quiz-dialog,
    #guardian-notebook-dialog {
      width: min(560px, 95vw);
    }
    #guardian-dialog::backdrop,
    #guardian-quiz-dialog::backdrop,
    #guardian-notebook-dialog::backdrop {
      background: rgba(25, 18, 10, 0.55);
    }
    .gd-body {
      padding: 18px 20px;
    }
    .gd-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }
    .gd-head h2 { margin: 0; font-size: 19px; color: #2b1d12; }
    .gd-note { font-size: 12px; color: #6e5740; line-height: 1.5; margin: 0 0 12px; }
    .gd-warn-tip {
      background: #fff7ed;
      border: 1px solid #fdba74;
      border-radius: 10px;
      padding: 8px 10px;
      font-size: 12.5px;
      color: #9a3412;
      margin: 0 0 10px;
    }
    .gd-error { font-size: 13px; color: #c62828; min-height: 18px; margin: 6px 0; }
    .gd-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 8px 0;
      border-bottom: 1px solid #f1e4cf;
      font-size: 14px;
    }
    .gd-row input[type="number"],
    .gd-row input[type="time"],
    .gd-row input[type="password"],
    .gd-row input[type="text"],
    .gd-row select,
    .gd-gate input {
      padding: 6px 10px;
      border: 1px solid #d5bc97;
      border-radius: 8px;
      background: #ffffff;
      color: #2b1d12;
      font-size: 14px;
      min-width: 112px;
      max-width: 190px;
    }
    .gd-gate {
      background: #fff6e6;
      border: 1px solid #efd6ad;
      border-radius: 12px;
      padding: 14px;
      margin-bottom: 12px;
    }
    .gd-gate p { margin: 0 0 10px; font-size: 14px; color: #3d2c1e; }
    .gd-gate-line { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .gd-quick { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
    .gd-table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      font-size: 12px;
    }
    .gd-table th, .gd-table td {
      text-align: left;
      padding: 6px 6px;
      border-bottom: 1px solid #f0e3ce;
    }
    .gd-table th { color: #7a6045; font-weight: 600; }
    .gd-audit {
      list-style: none;
      margin: 6px 0 0;
      padding: 8px 10px;
      background: #fffaf0;
      border: 1px solid #f0dec2;
      border-radius: 10px;
      font-size: 12px;
      color: #5a432e;
    }
    .gd-audit li { padding: 3px 0; }
    .gd-foot {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 14px;
    }
  `;

  let pillEl;
  let pillTextEl;
  let overlayEl;
  let dialogEl;
  let quizDialogEl;
  let notebookDialogEl;

  function onStudyDialogClosed() {
    stopSpeech();
    if (modalPaused && !anyStudyModalOpen()) {
      modalPaused = false;
      if (!isLocked) {
        window.dispatchEvent(new CustomEvent('guardian:resume'));
      }
    }
    refreshUi();
  }

  function ensureDom() {
    if (pillEl) return;
    document.head.appendChild(styleEl);

    pillEl = document.createElement('div');
    pillEl.id = 'guardian-pill';
    pillEl.hidden = true;
    pillEl.setAttribute('role', 'status');
    pillTextEl = document.createElement('span');
    const closePillBtn = document.createElement('button');
    closePillBtn.type = 'button';
    closePillBtn.textContent = '收起';
    closePillBtn.setAttribute('aria-label', '收起提醒');
    closePillBtn.addEventListener('click', () => {
      pillDismissed = true;
      pillEl.hidden = true;
    });
    pillEl.append(pillTextEl, closePillBtn);

    overlayEl = document.createElement('div');
    overlayEl.id = 'guardian-overlay';
    overlayEl.hidden = true;
    overlayEl.setAttribute('role', 'dialog');
    overlayEl.setAttribute('aria-modal', 'true');
    overlayEl.setAttribute('aria-label', '护眼与趣味闯关提醒');

    dialogEl = document.createElement('dialog');
    dialogEl.id = 'guardian-dialog';
    dialogEl.setAttribute('aria-label', '家长设置');

    quizDialogEl = document.createElement('dialog');
    quizDialogEl.id = 'guardian-quiz-dialog';
    quizDialogEl.setAttribute('aria-label', '趣味知识小课堂');
    quizDialogEl.addEventListener('close', onStudyDialogClosed);

    notebookDialogEl = document.createElement('dialog');
    notebookDialogEl.id = 'guardian-notebook-dialog';
    notebookDialogEl.setAttribute('aria-label', '我的知识手账');
    notebookDialogEl.addEventListener('close', onStudyDialogClosed);

    document.body.append(pillEl, overlayEl, dialogEl, quizDialogEl, notebookDialogEl);
  }

  function createQuizState(mode, preferredSubject) {
    if (!Quiz) return null;
    const now = Date.now();
    const data = readData(now);
    const ev = effectiveEval(data, now);
    const bonusSubjects = ['math', 'chinese', 'english'];
    const subject = mode === 'bonus'
      ? bonusSubjects[0]
      : (Quiz.VALID_SUBJECTS.includes(preferredSubject)
          ? preferredSubject
          : Quiz.recommendSubject(ev.quizSubjects));
    const seenIds = (data.quiz && data.quiz.seenIds) || [];
    const mistakeIds = (data.quiz && data.quiz.mistakeIds) || [];
    const question = Quiz.pickQuestion({ subject, seenIds, mistakeIds, dynamic: true, shuffle: true });
    return {
      mode,
      subject,
      question,
      answered: false,
      wrongTries: 0,
      wrongIndexes: new Set(),
      hintOpen: false,
      cooldownUntil: 0,
      feedback: '',
      bonusStep: 0,
      bonusSubjects,
    };
  }

  function switchQuizQuestion(state, nextSubject, excludeCurrent) {
    if (!Quiz || !state) return;
    stopSpeech();
    const data = readData(Date.now());
    const seenIds = (data.quiz && data.quiz.seenIds) || [];
    const mistakeIds = (data.quiz && data.quiz.mistakeIds) || [];
    const targetSubject = Quiz.VALID_SUBJECTS.includes(nextSubject) ? nextSubject : state.subject;
    state.subject = targetSubject;
    state.question = Quiz.pickQuestion({
      subject: targetSubject,
      seenIds,
      mistakeIds,
      excludeId: excludeCurrent && state.question ? (state.question.baseId || state.question.id) : null,
      dynamic: true,
      shuffle: true,
    });
    state.answered = false;
    state.wrongTries = 0;
    state.wrongIndexes = new Set();
    state.hintOpen = false;
    state.cooldownUntil = 0;
    state.feedback = '';
  }

  function renderQuizCard(container, state) {
    if (!Quiz || !state || !state.question) return;
    const now = Date.now();
    const data = readData(now);
    const ev = effectiveEval(data, now);
    const q = state.question;
    const qs = ev.quizSubjects || { math: 0, chinese: 0, english: 0 };
    const isBonus = state.mode === 'bonus';
    const isGate = state.mode === 'gate';
    const isPractice = state.mode === 'practice';
    const remainingNeed = Math.max(0, ev.puzzleGoal - ev.puzzlesSolved);

    let badgeText = `🎓 趣味知识小课堂 · 今日已学 ${ev.quizSolved} 题`;
    if (isGate) {
      badgeText = remainingNeed > 0
        ? `🧠 每日脑力热身 · 已完成 ${ev.puzzlesSolved}/${ev.puzzleGoal} 题`
        : `🎉 今日 ${ev.puzzleGoal} 题热身已完成！`;
    } else if (isBonus) {
      badgeText = `⚡ 知识充电加时 · 第 ${state.bonusStep + 1}/3 题（奖励 +${ev.studyBonusMinutes} 分钟）`;
    }

    const tabsHtml = Quiz.SUBJECTS.map((sub, idx) => {
      const active = sub.id === state.subject;
      const doneMark = isBonus
        ? (idx < state.bonusStep || (idx === state.bonusStep && state.answered) ? ' ✓' : '')
        : (qs[sub.id] > 0 ? ` (${qs[sub.id]})` : '');
      const disabledAttr = isBonus ? 'disabled' : '';
      return `<button type="button" class="gq-tab${active ? ' is-active' : ''}" data-subject="${sub.id}" ${disabledAttr}>${sub.icon} ${sub.shortLabel}${doneMark}</button>`;
    }).join('');

    const letters = ['A', 'B', 'C', 'D'];
    const inCooldown = now < state.cooldownUntil;
    const optionsHtml = q.options.map((opt, idx) => {
      let cls = 'gq-opt';
      if (state.answered && idx === q.answerIndex) cls += ' is-correct';
      else if (state.wrongIndexes.has(idx)) cls += ' is-wrong';
      const disabled = state.answered || state.wrongIndexes.has(idx) || inCooldown;
      return `<button type="button" class="${cls}" data-opt="${idx}"${disabled ? ' disabled' : ''}>` +
        `<span class="gq-opt-key">${letters[idx] || idx + 1}</span>` +
        `<span>${escapeHtml(opt)}</span>` +
        `</button>`;
    }).join('');

    let takeawayHtml = '';
    if (state.answered) {
      let nextBtnHtml = '';
      if (isGate) {
        nextBtnHtml = remainingNeed > 0
          ? `<button type="button" class="g-btn g-primary" id="gq-next">学会啦，下一题（还差 ${remainingNeed} 题解锁） →</button>`
          : `<button type="button" class="g-btn g-primary" id="gq-finish-gate">🎉 闯关完成，开始游戏！</button>`;
      } else if (isBonus) {
        nextBtnHtml = state.bonusStep < 2
          ? `<button type="button" class="g-btn g-primary" id="gq-next">太棒了，第 ${state.bonusStep + 2}/3 题 →</button>`
          : `<button type="button" class="g-btn g-primary" id="gq-claim-bonus">🎉 领取 +${ev.studyBonusMinutes} 分钟奖励，继续游戏！</button>`;
      } else {
        nextBtnHtml = `<button type="button" class="g-btn g-primary" id="gq-next">学会啦，再来一题 →</button>`;
      }
      takeawayHtml = `
        <div class="gq-takeaway" role="status">
          <div class="gq-takeaway-head">🌟 答对啦！已收入知识手账！</div>
          <div class="gq-explain">${escapeHtml(q.explanation)}</div>
          <div class="gq-tip-box"><strong>📌 ${escapeHtml(q.takeawayTitle)}</strong>${escapeHtml(q.takeawayText)}</div>
        </div>
        <div class="g-actions" style="margin-bottom:10px;">${nextBtnHtml}</div>`;
    }

    const speakBtn = canSpeak() && q.speechText
      ? `<button type="button" class="g-btn g-sm" id="gq-speak" aria-label="朗读题目">🔊 朗读</button>`
      : '';
    const swapBtn = !state.answered
      ? `<button type="button" class="g-btn g-sm" id="gq-swap">换一题 ↻</button>`
      : '';
    const reviewTag = q.isReview
      ? '<span class="gq-review-badge">🔄 错题温故知新</span>'
      : '';

    let footerHtml = '';
    if (isPractice) {
      footerHtml = `
        <span style="font-size:12px;color:#6e5740;">今日：数${qs.math}·语${qs.chinese}·英${qs.english}（不扣时长）</span>
        <div style="display:flex;gap:6px;">
          <button type="button" class="g-btn g-sm" id="gq-open-notebook">📚 知识手账</button>
          <button type="button" class="g-btn g-sm" id="gq-close-practice">完成学习</button>
        </div>`;
    } else if (isBonus) {
      footerHtml = `
        <button type="button" class="g-btn g-sm" id="gq-back-daily">返回休息页</button>
        <button type="button" class="g-btn g-sm" id="g-parent-open">家长解锁</button>`;
    } else {
      const portalTip = ev.puzzleGateScope === 'arcade'
        ? `<a class="g-btn g-sm" href="${portalHref}">去玩益智游戏</a>`
        : `<a class="g-btn g-sm" href="${portalHref}">返回大厅</a>`;
      footerHtml = `
        ${portalTip}
        <button type="button" class="g-btn g-sm" id="g-parent-open">家长设置</button>`;
    }

    const wrapperClass = isPractice ? 'gd-body' : 'g-card gq-card';
    container.innerHTML = `
      <div class="${wrapperClass}">
        <div class="gq-topbar">
          <span class="gq-progress-pill">${badgeText}</span>
          ${isPractice ? '<button type="button" class="g-btn g-sm" id="gq-close-top">关闭</button>' : ''}
        </div>
        <div class="gq-tabs" role="tablist" aria-label="学科选择">${tabsHtml}</div>
        <div class="gq-meta">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span class="gq-cat">${escapeHtml(q.category)}</span>
            ${reviewTag}
          </div>
          <div class="gq-tools">${speakBtn}${swapBtn}</div>
        </div>
        <h2 class="gq-title">${escapeHtml(q.title)}</h2>
        <div class="gq-figure">${q.svg}</div>
        <div class="gq-context">${escapeHtml(q.storyOrContext)}</div>
        <div class="gq-prompt">${escapeHtml(q.prompt)}</div>
        <div class="gq-hint-bar">
          <button type="button" class="g-btn g-sm" id="gq-hint-toggle">${state.hintOpen ? '💡 收起提示' : '💡 启发小提示'}</button>
          <span class="gq-feedback" role="alert">${escapeHtml(state.feedback)}</span>
        </div>
        ${state.hintOpen ? `<div class="gq-hint">💡 <strong>巧思提示：</strong>${escapeHtml(q.hint)}</div>` : ''}
        <div class="gq-options">${optionsHtml}</div>
        ${takeawayHtml}
        <div class="gq-footer">${footerHtml}</div>
      </div>`;

    container.querySelectorAll('.gq-tab[data-subject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isBonus) return;
        const sub = btn.dataset.subject;
        if (sub === state.subject && !state.answered) return;
        switchQuizQuestion(state, sub, false);
        renderQuizCard(container, state);
      });
    });

    const speakEl = container.querySelector('#gq-speak');
    if (speakEl) speakEl.addEventListener('click', () => speakText(q.speechText, q.speechLang));

    const swapEl = container.querySelector('#gq-swap');
    if (swapEl) {
      swapEl.addEventListener('click', () => {
        switchQuizQuestion(state, state.subject, true);
        renderQuizCard(container, state);
      });
    }

    const hintEl = container.querySelector('#gq-hint-toggle');
    if (hintEl) {
      hintEl.addEventListener('click', () => {
        state.hintOpen = !state.hintOpen;
        renderQuizCard(container, state);
      });
    }

    container.querySelectorAll('.gq-opt[data-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.answered || Date.now() < state.cooldownUntil) return;
        const idx = Number(btn.dataset.opt);
        const res = Quiz.checkAnswer(q, idx);
        const nowClick = Date.now();
        if (res.correct) {
          stopSpeech();
          state.answered = true;
          state.feedback = '';
          const updated = Core.recordQuizSolve(
            readData(nowClick),
            { questionId: q.baseId || q.id, subject: q.subject, wrongTries: state.wrongTries },
            nowClick
          );
          writeData(updated);
          window.dispatchEvent(new CustomEvent('guardian:quiz-solved', { detail: { questionId: q.baseId || q.id, subject: q.subject } }));
          if (isGate || isBonus) {
            awaitingGateDismiss = true;
          }
          renderQuizCard(container, state);
          const primaryBtn = container.querySelector('#gq-finish-gate, #gq-claim-bonus, #gq-next');
          if (primaryBtn) primaryBtn.focus();
        } else {
          state.wrongTries += 1;
          state.wrongIndexes.add(idx);
          state.hintOpen = true;
          state.cooldownUntil = nowClick + 800;
          state.feedback = '再想一想，看看插图和巧思提示，你能做出来！';
          writeData(Core.recordQuizMistake(readData(nowClick), q.baseId || q.id, nowClick));
          renderQuizCard(container, state);
          setTimeout(() => {
            if (!state.answered && container.isConnected) {
              state.cooldownUntil = 0;
              renderQuizCard(container, state);
            }
          }, 820);
        }
      });
    });

    const nextEl = container.querySelector('#gq-next');
    if (nextEl) {
      nextEl.addEventListener('click', () => {
        const freshEv = effectiveEval(readData(Date.now()), Date.now());
        if (isBonus) {
          state.bonusStep = Math.min(2, state.bonusStep + 1);
          switchQuizQuestion(state, state.bonusSubjects[state.bonusStep], true);
        } else {
          const nextSub = isPractice ? state.subject : Quiz.recommendSubject(freshEv.quizSubjects);
          switchQuizQuestion(state, nextSub, true);
        }
        renderQuizCard(container, state);
      });
    }

    const finishGateEl = container.querySelector('#gq-finish-gate');
    if (finishGateEl) {
      finishGateEl.addEventListener('click', () => {
        stopSpeech();
        awaitingGateDismiss = false;
        overlayQuizMode = null;
        quizState = null;
        refreshUi();
      });
    }

    const claimBonusEl = container.querySelector('#gq-claim-bonus');
    if (claimBonusEl) {
      claimBonusEl.addEventListener('click', () => {
        stopSpeech();
        const nowClaim = Date.now();
        writeData(Core.claimStudyBonus(readData(nowClaim), nowClaim));
        awaitingGateDismiss = false;
        overlayQuizMode = null;
        quizState = null;
        refreshUi();
      });
    }

    const backDailyEl = container.querySelector('#gq-back-daily');
    if (backDailyEl) {
      backDailyEl.addEventListener('click', () => {
        stopSpeech();
        awaitingGateDismiss = false;
        overlayQuizMode = null;
        quizState = null;
        const nowBack = Date.now();
        const d = readData(nowBack);
        renderOverlay(d, effectiveEval(d, nowBack), nowBack);
      });
    }

    const nbBtn = container.querySelector('#gq-open-notebook');
    if (nbBtn) {
      nbBtn.addEventListener('click', () => {
        if (quizDialogEl && quizDialogEl.open) quizDialogEl.close();
        openNotebook();
      });
    }

    const closePractice = () => {
      stopSpeech();
      if (quizDialogEl && quizDialogEl.open) quizDialogEl.close();
    };
    const closeTop = container.querySelector('#gq-close-top');
    const closeFoot = container.querySelector('#gq-close-practice');
    if (closeTop) closeTop.addEventListener('click', closePractice);
    if (closeFoot) closeFoot.addEventListener('click', closePractice);

    const parentBtn = container.querySelector('#g-parent-open');
    if (parentBtn) parentBtn.addEventListener('click', openParent);
  }

  function renderNotebookDialog() {
    if (!Quiz) return;
    ensureDom();
    const data = readData(Date.now());
    const quizInfo = data.quiz || { unlockedIds: [], mistakeIds: [] };
    const unlockedSet = new Set(quizInfo.unlockedIds || []);
    const mistakeSet = new Set(quizInfo.mistakeIds || []);

    const tabs = [
      { id: 'all', label: `全部 (${unlockedSet.size})` },
      { id: 'math', label: '🧮 数学' },
      { id: 'chinese', label: '📖 语文' },
      { id: 'english', label: '🔤 KET' },
      { id: 'mistakes', label: `🔄 错题 (${mistakeSet.size})` },
    ];

    let items = [];
    if (notebookTab === 'mistakes') {
      items = Quiz.QUESTIONS.filter((q) => mistakeSet.has(q.id));
    } else {
      items = Quiz.QUESTIONS.filter((q) => unlockedSet.has(q.id) && (notebookTab === 'all' || q.subject === notebookTab));
    }

    const tabsHtml = tabs.map((t) =>
      `<button type="button" class="gq-tab${notebookTab === t.id ? ' is-active' : ''}" data-nb-tab="${t.id}">${t.label}</button>`
    ).join('');

    const listHtml = items.length
      ? items.map((q) => `
          <article class="gn-item">
            <div class="gn-item-head">
              <strong>${escapeHtml(q.title)}</strong>
              <span class="gq-cat">${escapeHtml(q.category)}</span>
            </div>
            <div class="gn-mini-svg">${q.svg}</div>
            <div class="gq-tip-box"><strong>📌 ${escapeHtml(q.takeawayTitle)}</strong>${escapeHtml(q.takeawayText)}</div>
            <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">
              ${canSpeak() && q.speechText ? `<button type="button" class="g-btn g-sm" data-nb-speak="${q.id}">🔊 朗读</button>` : ''}
              ${mistakeSet.has(q.id) ? `<button type="button" class="g-btn g-sm g-primary" data-nb-practice="${q.subject}">去巩固这题 →</button>` : ''}
            </div>
          </article>`).join('')
      : `<div class="gn-empty">
           <p>${notebookTab === 'mistakes' ? '太棒啦！目前没有待巩固错题 🎉' : '还没有收集到这一类的知识卡，去小课堂闯关就能点亮哦！'}</p>
           <button type="button" class="g-btn g-primary" id="gn-go-quiz">🎓 去小课堂闯关</button>
         </div>`;

    notebookDialogEl.innerHTML = `
      <div class="gd-body">
        <div class="gd-head">
          <h2>📚 我的知识手账（已收集 ${unlockedSet.size} / ${Quiz.QUESTIONS.length}）</h2>
          <button type="button" class="g-btn g-sm" id="gn-close">关闭</button>
        </div>
        <div class="gq-tabs gn-tabs">${tabsHtml}</div>
        <div class="gn-list">${listHtml}</div>
      </div>`;

    notebookDialogEl.querySelector('#gn-close').addEventListener('click', () => notebookDialogEl.close());
    notebookDialogEl.querySelectorAll('[data-nb-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        notebookTab = btn.dataset.nbTab;
        renderNotebookDialog();
      });
    });
    notebookDialogEl.querySelectorAll('[data-nb-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = Quiz.getQuestionById(btn.dataset.nbSpeak);
        if (q) speakText(q.speechText, q.speechLang);
      });
    });
    notebookDialogEl.querySelectorAll('[data-nb-practice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = btn.dataset.nbPractice;
        notebookDialogEl.close();
        openQuiz(sub);
      });
    });
    const goQuiz = notebookDialogEl.querySelector('#gn-go-quiz');
    if (goQuiz) {
      goQuiz.addEventListener('click', () => {
        notebookDialogEl.close();
        openQuiz(Quiz.VALID_SUBJECTS.includes(notebookTab) ? notebookTab : undefined);
      });
    }
  }

  function openNotebook(initialTab) {
    if (!Quiz) return;
    ensureDom();
    if (initialTab) notebookTab = initialTab;
    renderNotebookDialog();
    if (!notebookDialogEl.open) {
      if (!isLocked && !modalPaused) {
        modalPaused = true;
        window.dispatchEvent(new CustomEvent('guardian:pause'));
      }
      notebookDialogEl.showModal();
    }
  }

  function renderOverlay(data, ev, now) {
    ensureDom();
    const key = Core.localDateKey(now);
    const day = data.days[key] || { usedMs: 0, games: {} };
    const usedMin = Math.round(day.usedMs / 60000);
    const gameList = Object.entries(day.games || {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([id, ms]) => `${id}（${Math.max(1, Math.round(ms / 60000))}分）`)
      .join('、');

    if (ev.status === 'clock') {
      overlayQuizMode = null;
      overlayEl.innerHTML = `
        <div class="g-card">
          <span class="g-badge">时间校准提醒</span>
          <h2>⏰ 检测到设备时间被调慢啦</h2>
          <p>请先把系统日期和时间恢复准确，或请家长验证后校准同步计时。</p>
          <div class="g-actions">
            <button type="button" class="g-btn g-primary" id="g-parent-open">家长解锁校准</button>
          </div>
        </div>`;
    } else if (ev.status === 'break') {
      overlayQuizMode = null;
      const listenBtn = canSpeak() && Quiz
        ? '<button type="button" class="g-btn g-primary" id="g-listen-story">🎧 闭眼听成语/历史小故事</button>'
        : '';
      overlayEl.innerHTML = `
        <div class="g-card">
          <span class="g-badge">护眼休息时间</span>
          <h2>休息一下，眼睛看看远处</h2>
          <p>🔔 请放心离开屏幕远眺 6 米外，<strong>休息结束时会自动响铃叫你回来</strong>，不用盯着倒计时看哦！</p>
          <div class="g-breath" id="g-countdown">${formatCountdown(ev.breakRemainingMs)}</div>
          <div class="g-actions">
            ${listenBtn}
            <button type="button" class="g-btn" id="g-parent-open">家长解锁</button>
          </div>
        </div>`;
    } else if (ev.status === 'daily') {
      if (overlayQuizMode === 'bonus' && Quiz && quizState) {
        renderQuizCard(overlayEl, quizState);
        return;
      }
      const studyBonusBtn = ev.canStudyBonus && Quiz
        ? `<button type="button" class="g-btn g-amber" id="g-study-bonus">🎓 语数英闯关 3 题 · 奖励 +${ev.studyBonusMinutes} 分钟</button>`
        : '';
      const graceBtn = ev.canGrace
        ? `<button type="button" class="g-btn g-primary" id="g-grace">打完这一关（+${data.settings.graceMinutes} 分钟）</button>`
        : '';
      overlayEl.innerHTML = `
        <div class="g-card">
          <span class="g-badge">今日时间到啦</span>
          <h2>今天的游戏时间用完啦</h2>
          <p>今天已经认真玩了 ${usedMin} 分钟，明天再继续挑战吧！${ev.canStudyBonus && Quiz ? '完成语数英趣味小课堂还可获得一次学习加时奖励哦。' : ''}</p>
          <div class="g-summary">今日游玩：${gameList || '刚刚完成探索'}</div>
          <div class="g-actions">
            ${studyBonusBtn}
            ${graceBtn}
            <button type="button" class="g-btn" id="g-parent-open">家长解锁</button>
          </div>
        </div>`;
    } else if (ev.status === 'curfew') {
      overlayQuizMode = null;
      overlayEl.innerHTML = `
        <div class="g-card">
          <span class="g-badge">游乐场打烊啦</span>
          <h2>晚安，明天再来玩吧</h2>
          <p>现在是晚间休息时段（${data.settings.curfewStart} – ${data.settings.curfewEnd}），早点睡觉身体棒、脑子更聪明哦。</p>
          <div class="g-actions">
            <button type="button" class="g-btn" id="g-parent-open">家长解锁</button>
          </div>
        </div>`;
    } else if (ev.status === 'puzzle_gate') {
      if (Quiz) {
        overlayQuizMode = 'gate';
        if (!quizState || quizState.mode !== 'gate') {
          quizState = createQuizState('gate');
        }
        renderQuizCard(overlayEl, quizState);
        return;
      }
      const need = Math.max(1, ev.puzzleGoal - ev.puzzlesSolved);
      overlayEl.innerHTML = `
        <div class="g-card">
          <span class="g-badge">先益智 · 后畅玩</span>
          <h2>先做 ${need} 道脑力小挑战吧！</h2>
          <p>今日已完成 ${ev.puzzlesSolved}/${ev.puzzleGoal} 关。先去完成益智挑战，游戏就会自动解锁哦！</p>
          <div class="g-actions">
            <a class="g-btn g-primary" href="${portalHref}">去挑选益智游戏</a>
            <button type="button" class="g-btn" id="g-parent-open">家长设置</button>
          </div>
        </div>`;
    }

    const listenEl = overlayEl.querySelector('#g-listen-story');
    if (listenEl && Quiz) {
      listenEl.addEventListener('click', () => {
        const stories = Quiz.getQuestionsBySubject('chinese');
        const pick = stories[Math.floor(Math.random() * stories.length)];
        if (pick) {
          speakText(`${pick.title}。${pick.storyOrContext}。${pick.takeawayText}`, 'zh-CN');
        }
      });
    }
    const studyBonusEl = overlayEl.querySelector('#g-study-bonus');
    if (studyBonusEl && Quiz) {
      studyBonusEl.addEventListener('click', () => {
        overlayQuizMode = 'bonus';
        quizState = createQuizState('bonus');
        renderQuizCard(overlayEl, quizState);
      });
    }
    const graceEl = overlayEl.querySelector('#g-grace');
    if (graceEl) {
      graceEl.addEventListener('click', () => {
        const fresh = readData(Date.now());
        writeData(Core.useGrace(fresh, Date.now()));
        refreshUi();
      });
    }
    const parentBtn = overlayEl.querySelector('#g-parent-open');
    if (parentBtn) {
      parentBtn.addEventListener('click', openParent);
    }
  }

  function updateCountdownOnly(ev) {
    const el = overlayEl && overlayEl.querySelector('#g-countdown');
    if (el && ev.status === 'break') {
      el.textContent = formatCountdown(ev.breakRemainingMs);
    }
  }

  function setLocked(locked) {
    if (locked === isLocked) return;
    isLocked = locked;
    if (locked) {
      window.dispatchEvent(new CustomEvent('guardian:pause'));
      const firstFocusable = overlayEl && overlayEl.querySelector('a[href], button:not([disabled])');
      if (firstFocusable) firstFocusable.focus();
    } else {
      stopSpeech();
      if (!anyStudyModalOpen()) {
        window.dispatchEvent(new CustomEvent('guardian:resume'));
      }
    }
  }

  // Capture-phase keyboard interceptor: ONLY active while locked (never swallows keys when unlocked).
  window.addEventListener('keydown', (event) => {
    if (!isLocked) return;
    const insideParentDialog = dialogEl && dialogEl.open && dialogEl.contains(event.target);
    const insideQuizDialog = quizDialogEl && quizDialogEl.open && quizDialogEl.contains(event.target);
    const insideNotebookDialog = notebookDialogEl && notebookDialogEl.open && notebookDialogEl.contains(event.target);
    if (insideParentDialog || insideQuizDialog || insideNotebookDialog) return;

    const insideOverlay = overlayEl && !overlayEl.hidden && overlayEl.contains(event.target);
    if (insideOverlay && (event.key === 'Tab' || event.key === 'Enter' || event.key === ' ')) {
      if (event.key === 'Tab') {
        const focusables = [...overlayEl.querySelectorAll('a[href], button:not([disabled])')];
        if (focusables.length) {
          const idx = focusables.indexOf(document.activeElement);
          const nextIdx = event.shiftKey
            ? (idx <= 0 ? focusables.length - 1 : idx - 1)
            : (idx + 1) % focusables.length;
          event.preventDefault();
          focusables[nextIdx].focus();
        }
      }
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  function renderParentDialog() {
    ensureDom();
    const now = Date.now();
    const data = readData(now);
    const ev = effectiveEval(data, now);
    const s = data.settings;

    if (!parentAuthed) {
      const hasPin = Boolean(s.pinHash && s.pinSalt);
      const lockSec = Math.ceil((ev.authLockRemainingMs || 0) / 1000);
      const authLocked = lockSec > 0;
      if (!hasPin && !currentGate) {
        currentGate = Core.makeGateQuestion();
      }
      const gatePrompt = hasPin
        ? '请输入 4 位家长密码（PIN）进入设置：'
        : `家长验证：请计算 ${currentGate.prompt} = ?`;
      const inputType = hasPin ? 'password' : 'number';
      const placeholder = hasPin ? '4 位数字' : '输入结果';

      dialogEl.innerHTML = `
        <div class="gd-body">
          <div class="gd-head">
            <h2>家长设置与防沉迷</h2>
            <button type="button" class="g-btn" id="gd-close">关闭</button>
          </div>
          <p class="gd-note">本功能用于帮助 8 岁儿童合理安排护眼休息、每日时长与语数英图文启蒙闯关。设置保存在当前浏览器本地存储中。</p>
          <div class="gd-gate">
            <p>${gatePrompt}</p>
            <div class="gd-gate-line">
              <input id="gd-auth-input" type="${inputType}" inputmode="numeric" placeholder="${placeholder}" autocomplete="off"${authLocked ? ' disabled' : ''}>
              <button type="button" class="g-btn g-primary" id="gd-auth-submit"${authLocked ? ' disabled' : ''}>验证进入</button>
            </div>
            <div class="gd-error" id="gd-auth-err" role="alert">${authLocked ? `连续验证失败次数过多，请等待 ${lockSec} 秒后再试。` : ''}</div>
          </div>
          ${hasPin ? '<p class="gd-note">🔒 已启用 4 位家长 PIN 保护。修改或清除密码请先验证进入控制中心操作。</p>' : ''}
        </div>`;

      const inputEl = dialogEl.querySelector('#gd-auth-input');
      const errEl = dialogEl.querySelector('#gd-auth-err');
      const submitAuth = () => {
        const nowTry = Date.now();
        const latest = readData(nowTry);
        const latestEv = effectiveEval(latest, nowTry);
        if (latestEv.authLockRemainingMs > 0) {
          renderParentDialog();
          return;
        }
        const val = inputEl.value.trim();
        const ok = hasPin
          ? Core.checkPin(latest, val)
          : (/^\d+$/.test(val) && Number(val) === currentGate.answer);
        if (ok) {
          const cleared = Core.syncClock(Core.clearAuthFailures(latest), nowTry);
          writeData(cleared);
          parentAuthed = true;
          currentGate = null;
          refreshUi();
          renderParentDialog();
        } else {
          const failed = Core.recordAuthFailure(latest, nowTry);
          writeData(failed);
          const nextEv = effectiveEval(failed, nowTry);
          if (nextEv.authLockRemainingMs > 0) {
            renderParentDialog();
          } else {
            const left = Math.max(1, 3 - (failed.session.authFailures || 0));
            errEl.textContent = hasPin
              ? `密码不正确（还可再试 ${left} 次）。`
              : `答案不对，请再算一次（还可再试 ${left} 次）。`;
          }
        }
      };

      dialogEl.querySelector('#gd-auth-submit').addEventListener('click', submitAuth);
      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submitAuth();
        }
      });
      dialogEl.querySelector('#gd-close').addEventListener('click', () => dialogEl.close());
      if (!authLocked) {
        setTimeout(() => inputEl.focus(), 20);
      }
      return;
    }

    const report = Core.weeklyReport(data, now);
    const rowsHtml = report.slice().reverse().map((r) => {
      const games = r.topGames.length
        ? r.topGames.map((g) => `${g.id} ${g.minutes}分`).join(' / ')
        : '—';
      const qs = r.quizSubjects || { math: 0, chinese: 0, english: 0 };
      const subjectSummary = r.quizSolved > 0
        ? `数${qs.math}·语${qs.chinese}·英${qs.english}`
        : `${r.puzzlesSolved || 0} 关`;
      return `<tr><td>${r.date}</td><td>${r.minutes}分</td><td>${subjectSummary}</td><td>${games}</td></tr>`;
    }).join('');

    const auditItems = (data.auditLog || []).slice(-6).reverse();
    const auditHtml = auditItems.length
      ? `<h3 style="font-size:14px;margin:12px 0 4px;color:#3d2c1e;">🛡️ 近期家长操作记录</h3>
         <ul class="gd-audit">${auditItems.map((item) => `<li>${escapeHtml(formatAuditTime(item.at))} · ${escapeHtml(item.action)}</li>`).join('')}</ul>`
      : '';

    dialogEl.innerHTML = `
      <div class="gd-body">
        <div class="gd-head">
          <h2>家长控制中心</h2>
          <button type="button" class="g-btn" id="gd-close">完成</button>
        </div>
        <p class="gd-error" id="gd-storage-warning" ${storageAvailable ? 'hidden' : ''}>${storageWarning}</p>
        ${!s.pinHash ? '<p class="gd-warn-tip">💡 建议设置 4 位家长 PIN，防止学会速算技巧的小朋友自行算题进入家长设置。</p>' : ''}
        <div class="gd-row">
          <label for="gd-enabled">启用全站防沉迷（取消勾选即关闭）</label>
          <input type="checkbox" id="gd-enabled" ${s.enabled ? 'checked' : ''}>
        </div>
        <div class="gd-row">
          <label for="gd-session">单次连续游玩提醒（分钟，5–60）</label>
          <input type="number" id="gd-session" min="5" max="60" value="${s.sessionMinutes}">
        </div>
        <div class="gd-row">
          <label for="gd-break">护眼休息时长（分钟，1–15）</label>
          <input type="number" id="gd-break" min="1" max="15" value="${s.breakMinutes}">
        </div>
        <div class="gd-row">
          <label for="gd-weekday">工作日每日上限（分钟，10–180）</label>
          <input type="number" id="gd-weekday" min="10" max="180" value="${s.weekdayMinutes}">
        </div>
        <div class="gd-row">
          <label for="gd-weekend">周末每日上限（分钟，10–180）</label>
          <input type="number" id="gd-weekend" min="10" max="180" value="${s.weekendMinutes}">
        </div>
        <div class="gd-row">
          <label for="gd-grace">收尾缓冲时长（分钟，0–5）</label>
          <input type="number" id="gd-grace" min="0" max="5" value="${s.graceMinutes}">
        </div>
        <div class="gd-row">
          <label for="gd-cstart">晚间宵禁开始</label>
          <input type="time" id="gd-cstart" value="${s.curfewStart}">
        </div>
        <div class="gd-row">
          <label for="gd-cend">晚间宵禁结束</label>
          <input type="time" id="gd-cend" value="${s.curfewEnd}">
        </div>
        <div class="gd-row">
          <label for="gd-puzzle-first">启用每日课前趣味闯关（语数英图文题）</label>
          <input type="checkbox" id="gd-puzzle-first" ${s.puzzleFirstEnabled ? 'checked' : ''}>
        </div>
        <div class="gd-row">
          <label for="gd-gate-scope">课前闯关拦截范围</label>
          <select id="gd-gate-scope">
            <option value="all" ${s.puzzleGateScope !== 'arcade' ? 'selected' : ''}>全部游戏（推荐）</option>
            <option value="arcade" ${s.puzzleGateScope === 'arcade' ? 'selected' : ''}>仅街机游戏</option>
          </select>
        </div>
        <div class="gd-row">
          <label for="gd-puzzle-goal">每日解锁需答对题数（1–5）</label>
          <input type="number" id="gd-puzzle-goal" min="1" max="5" value="${s.puzzleGoal || 3}">
        </div>
        <div class="gd-row">
          <label for="gd-study-bonus">时间到后答题奖励时长（0–15 分，0 关闭）</label>
          <input type="number" id="gd-study-bonus" min="0" max="15" value="${s.studyBonusMinutes != null ? s.studyBonusMinutes : 5}">
        </div>
        <div class="gd-row">
          <label for="gd-pin">${s.pinHash ? '修改 4 位 PIN（留空不变）' : '设置 4 位家长 PIN（强烈建议）'}</label>
          <input type="password" id="gd-pin" inputmode="numeric" maxlength="4" placeholder="4 位数字">
        </div>

        <div class="gd-quick">
          <button type="button" class="g-btn g-primary" id="gd-grant">今天 +10 分钟</button>
          <button type="button" class="g-btn" id="gd-end-break">结束当前休息</button>
          <button type="button" class="g-btn" id="gd-bypass-curfew">本次忽略宵禁(30分)</button>
          ${Quiz ? '<button type="button" class="g-btn g-amber" id="gd-preview-quiz">🎓 预览图文题库</button>' : ''}
          ${Quiz ? '<button type="button" class="g-btn" id="gd-open-notebook">📚 查看知识手账</button>' : ''}
          ${s.pinHash ? '<button type="button" class="g-btn" id="gd-reset-pin">清除 PIN</button>' : ''}
        </div>
        <div class="gd-error" id="gd-msg" role="status" style="color:#1b6e49;"></div>

        <h3 style="font-size:14px;margin:12px 0 4px;color:#3d2c1e;">最近 7 天游玩与学习统计</h3>
        <table class="gd-table">
          <thead><tr><th>日期</th><th>时长</th><th>语数英/益智</th><th>常玩游戏</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        ${auditHtml}

        <div class="gd-foot">
          <button type="button" class="g-btn g-primary" id="gd-save">保存设置</button>
          <button type="button" class="g-btn" id="gd-done">关闭</button>
        </div>
      </div>`;

    const msgEl = dialogEl.querySelector('#gd-msg');
    function saveParentChange(updated, message, auditAction) {
      const nowAction = Date.now();
      const withAudit = auditAction ? Core.appendAudit(Core.syncClock(updated, nowAction), auditAction, nowAction) : updated;
      const saved = writeData(withAudit);
      const warnEl = dialogEl.querySelector('#gd-storage-warning');
      if (warnEl) warnEl.hidden = saved;
      msgEl.style.color = saved ? '#1b6e49' : '#c62828';
      msgEl.textContent = saved ? message : '更改已在本页生效，未保存到浏览器。';
      refreshUi();
    }

    dialogEl.querySelector('#gd-save').addEventListener('click', () => {
      const nowSave = Date.now();
      const enabledChecked = dialogEl.querySelector('#gd-enabled').checked;
      let updated = readData(nowSave);
      updated = Core.normalize({
        ...updated,
        settings: {
          ...updated.settings,
          enabled: enabledChecked,
          sessionMinutes: Number(dialogEl.querySelector('#gd-session').value),
          breakMinutes: Number(dialogEl.querySelector('#gd-break').value),
          weekdayMinutes: Number(dialogEl.querySelector('#gd-weekday').value),
          weekendMinutes: Number(dialogEl.querySelector('#gd-weekend').value),
          graceMinutes: Number(dialogEl.querySelector('#gd-grace').value),
          curfewStart: dialogEl.querySelector('#gd-cstart').value,
          curfewEnd: dialogEl.querySelector('#gd-cend').value,
          puzzleFirstEnabled: dialogEl.querySelector('#gd-puzzle-first').checked,
          puzzleGateScope: dialogEl.querySelector('#gd-gate-scope').value,
          puzzleGoal: Number(dialogEl.querySelector('#gd-puzzle-goal').value),
          studyBonusMinutes: Number(dialogEl.querySelector('#gd-study-bonus').value),
          quizSchemaVersion: 2,
        },
      }, nowSave);

      const newPin = dialogEl.querySelector('#gd-pin').value.trim();
      let auditText = enabledChecked ? '保存了防沉迷设置' : '关闭了全站防沉迷总开关';
      if (newPin) {
        const withPin = Core.setPin(updated, newPin);
        if (!withPin) {
          msgEl.style.color = '#c62828';
          msgEl.textContent = 'PIN 必须是 4 位数字。';
          return;
        }
        updated = withPin;
        auditText = '更新了设置与 4 位家长 PIN';
      }

      awaitingGateDismiss = false;
      overlayQuizMode = null;
      quizState = null;
      saveParentChange(updated, '设置已保存。', auditText);
    });

    dialogEl.querySelector('#gd-grant').addEventListener('click', () => {
      const nowGrant = Date.now();
      awaitingGateDismiss = false;
      overlayQuizMode = null;
      saveParentChange(Core.parentGrant(readData(nowGrant), nowGrant, 10), '已为今天增加 10 分钟额度。', '今日临时加时 +10 分钟');
    });

    dialogEl.querySelector('#gd-end-break').addEventListener('click', () => {
      saveParentChange(Core.endBreak(readData(Date.now())), '已结束当前护眼休息。', '提前结束了护眼休息');
    });

    dialogEl.querySelector('#gd-bypass-curfew').addEventListener('click', () => {
      const nowBypass = Date.now();
      curfewBypassUntil = nowBypass + 30 * 60000;
      saveParentChange(Core.bypassCurfew(readData(nowBypass), nowBypass, 30), '已全站临时放行宵禁 30 分钟。', '开启了 30 分钟宵禁临时放行');
    });

    const previewQuizBtn = dialogEl.querySelector('#gd-preview-quiz');
    if (previewQuizBtn) {
      previewQuizBtn.addEventListener('click', () => {
        dialogEl.close();
        openQuiz();
      });
    }

    const openNbBtn = dialogEl.querySelector('#gd-open-notebook');
    if (openNbBtn) {
      openNbBtn.addEventListener('click', () => {
        dialogEl.close();
        openNotebook('all');
      });
    }

    const resetPinBtn = dialogEl.querySelector('#gd-reset-pin');
    if (resetPinBtn) {
      resetPinBtn.addEventListener('click', () => {
        const nowClear = Date.now();
        writeData(Core.appendAudit(Core.clearPin(readData(nowClear)), '清除了家长 PIN', nowClear));
        renderParentDialog();
      });
    }

    const closeAll = () => dialogEl.close();
    dialogEl.querySelector('#gd-close').addEventListener('click', closeAll);
    dialogEl.querySelector('#gd-done').addEventListener('click', closeAll);
  }

  function openParent() {
    ensureDom();
    stopSpeech();
    parentAuthed = false;
    currentGate = null;
    renderParentDialog();
    if (!dialogEl.open) {
      dialogEl.showModal();
    }
  }

  function openQuiz(preferredSubject) {
    if (!Quiz) return;
    ensureDom();
    const practiceState = createQuizState('practice', preferredSubject);
    renderQuizCard(quizDialogEl, practiceState);
    if (!quizDialogEl.open) {
      if (!isLocked && !modalPaused) {
        modalPaused = true;
        window.dispatchEvent(new CustomEvent('guardian:pause'));
      }
      quizDialogEl.showModal();
    }
  }

  function refreshUi() {
    ensureDom();
    const now = Date.now();
    const data = readData(now);
    const ev = effectiveEval(data, now);
    const prevStatus = currentStatus;
    const rawLocked =
      ev.status === 'clock' ||
      ev.status === 'break' ||
      ev.status === 'daily' ||
      ev.status === 'curfew' ||
      ev.status === 'puzzle_gate';

    // Keep celebratory takeaway visible until the child clicks "闯关完成，开始游戏！" or "领取奖励"
    if (awaitingGateDismiss && (ev.status === 'ok' || ev.status === 'warn' || ev.status === 'daily')) {
      overlayEl.hidden = false;
      pillEl.hidden = true;
      setLocked(true);
      return;
    }

    if (rawLocked) {
      pillEl.hidden = true;
      if (overlayEl.hidden || currentStatus !== ev.status) {
        awaitingGateDismiss = false;
        if (ev.status !== 'puzzle_gate' && ev.status !== 'daily') {
          overlayQuizMode = null;
          quizState = null;
        }
        renderOverlay(data, ev, now);
        overlayEl.hidden = false;
        if (ev.status === 'break' && prevStatus !== 'break') {
          playChime('start');
        }
      } else {
        updateCountdownOnly(ev);
      }
      setLocked(true);
    } else {
      if (prevStatus === 'break') {
        playChime('end');
      }
      awaitingGateDismiss = false;
      overlayQuizMode = null;
      quizState = null;
      overlayEl.hidden = true;
      setLocked(false);
      const minRem = Math.min(ev.remainingDailyMs, ev.remainingSessionMs);
      const urgentCountdown = ev.status === 'warn' && minRem <= 15000 && minRem > 0;
      if (ev.status === 'warn' && (urgentCountdown || !pillDismissed)) {
        if (urgentCountdown) {
          const sec = Math.max(1, Math.ceil(minRem / 1000));
          pillTextEl.textContent = ev.remainingSessionMs < ev.remainingDailyMs
            ? `⏳ 还有 ${sec} 秒进入护眼休息，准备收尾啦`
            : `⏳ 今日时间还有 ${sec} 秒结束`;
        } else {
          pillTextEl.textContent = ev.remainingSessionMs < ev.remainingDailyMs
            ? `再玩 ${formatMinutes(ev.remainingSessionMs)} 分钟就要休息啦`
            : `今天还能玩 ${formatMinutes(ev.remainingDailyMs)} 分钟`;
        }
        pillEl.hidden = false;
      } else {
        pillEl.hidden = true;
      }
    }
    currentStatus = ev.status;
  }

  function pollGamepadInput(now) {
    if (!root.navigator || typeof root.navigator.getGamepads !== 'function') return;
    try {
      const pads = root.navigator.getGamepads() || [];
      for (const pad of pads) {
        if (!pad) continue;
        if (pad.buttons && pad.buttons.some((b) => b && b.pressed)) {
          lastInputAt = now;
          return;
        }
        if (pad.axes && pad.axes.some((a) => Math.abs(a) > 0.25)) {
          lastInputAt = now;
          return;
        }
      }
    } catch {
      // ignore gamepad errors
    }
  }

  function flushActiveTick(minDeltaMs = 100) {
    const now = Date.now();
    const deltaMs = now - lastTickAt;
    if (deltaMs < minDeltaMs) return;
    lastTickAt = now;

    const data = readData(now);
    const preEval = effectiveEval(data, now);
    const preLocked =
      preEval.status === 'clock' ||
      preEval.status === 'break' ||
      preEval.status === 'daily' ||
      preEval.status === 'curfew' ||
      preEval.status === 'puzzle_gate' ||
      awaitingGateDismiss ||
      anyStudyModalOpen();

    if (isGamePage && !preLocked && document.visibilityState === 'visible') {
      const hasLease = acquireOrRenewLease(now);
      const active = now - lastInputAt < 60000;
      if (hasLease && active) {
        const updated = Core.tick(data, { now, deltaMs, gameId, active: true });
        writeData(updated);
      }
    }
  }

  function loopTick() {
    const now = Date.now();
    const deltaMs = now - lastTickAt;
    lastTickAt = now;
    pollGamepadInput(now);

    let data = readData(now);
    let preEval = effectiveEval(data, now);

    // Monotonic clock guard: jumping OS wall clock forward while open cannot skip an active break.
    if (lastMonoAt !== null && root.performance && typeof root.performance.now === 'function') {
      const nowMono = root.performance.now();
      const monoDelta = nowMono - lastMonoAt;
      lastMonoAt = nowMono;
      if (preEval.status === 'break' && deltaMs - monoDelta > 60000) {
        data = Core.shiftBreakUntil(data, deltaMs - monoDelta);
        writeData(data);
        preEval = effectiveEval(data, now);
      }
    }

    const preLocked =
      preEval.status === 'clock' ||
      preEval.status === 'break' ||
      preEval.status === 'daily' ||
      preEval.status === 'curfew' ||
      preEval.status === 'puzzle_gate' ||
      awaitingGateDismiss ||
      anyStudyModalOpen();

    if (isGamePage && !preLocked && document.visibilityState === 'visible') {
      const hasLease = acquireOrRenewLease(now);
      const active = now - lastInputAt < 60000;
      if (hasLease && active) {
        const updated = Core.tick(data, { now, deltaMs, gameId, active: true });
        writeData(updated);
      }
    }

    refreshUi();
  }

  function markInput() {
    lastInputAt = Date.now();
  }

  for (const evt of ['pointerdown', 'keydown', 'touchstart', 'wheel']) {
    window.addEventListener(evt, markInput, { passive: true });
  }

  window.addEventListener('pointermove', (event) => {
    const now = Date.now();
    if (now - lastMoveMarkAt < 1500) return;
    const x = event && typeof event.clientX === 'number' ? event.clientX : null;
    const y = event && typeof event.clientY === 'number' ? event.clientY : null;
    if (x !== null && y !== null && lastMoveX !== null && Math.abs(x - lastMoveX) + Math.abs(y - lastMoveY) < 4) {
      return;
    }
    lastMoveX = x;
    lastMoveY = y;
    lastMoveMarkAt = now;
    lastInputAt = now;
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushActiveTick(100);
      stopSpeech();
      releaseLease();
    } else {
      lastTickAt = Date.now();
      if (root.performance && typeof root.performance.now === 'function') {
        lastMonoAt = root.performance.now();
      }
      refreshUi();
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === Core.STORAGE_KEY || event.key === null) {
      refreshUi();
    }
    if (event.key === THEME_KEY) {
      applyTheme(readTheme());
    }
  });

  window.addEventListener('pagehide', () => {
    flushActiveTick(100);
    stopSpeech();
    releaseLease();
  });

  window.addEventListener('beforeunload', () => {
    flushActiveTick(100);
    stopSpeech();
    releaseLease();
  });

  // Mount quick classroom/notebook/theme tools in topbar on game pages without overflowing 320px viewports
  function mountInlineHeaderTools() {
    if (!isGamePage || !Quiz || typeof document.querySelector !== 'function') return;
    const header = document.querySelector('.page-topbar, .circus-topbar');
    if (!header || typeof header.appendChild !== 'function') return;
    const wrap = document.createElement('span');
    wrap.className = 'g-inline-tools';

    const quizBtn = document.createElement('button');
    quizBtn.type = 'button';
    quizBtn.className = 'g-inline-btn';
    quizBtn.textContent = '🎓 小课堂';
    quizBtn.addEventListener('click', () => openQuiz());

    const nbBtn = document.createElement('button');
    nbBtn.type = 'button';
    nbBtn.className = 'g-inline-btn';
    nbBtn.textContent = '📚 手账';
    nbBtn.addEventListener('click', () => openNotebook('all'));

    const themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.className = 'g-inline-btn g-inline-theme';
    themeBtn.addEventListener('click', toggleTheme);

    wrap.append(quizBtn, nbBtn, themeBtn);
    header.appendChild(wrap);
  }

  // Wire portal buttons if present
  const portalParentBtn = document.getElementById('guardian-parent');
  if (portalParentBtn) {
    portalParentBtn.hidden = false;
    portalParentBtn.addEventListener('click', openParent);
  }
  const portalQuizBtn = document.getElementById('guardian-quiz-open');
  if (portalQuizBtn && Quiz) {
    portalQuizBtn.hidden = false;
    portalQuizBtn.addEventListener('click', () => openQuiz());
  }
  const portalNotebookBtn = document.getElementById('guardian-notebook-open');
  if (portalNotebookBtn && Quiz) {
    portalNotebookBtn.hidden = false;
    portalNotebookBtn.addEventListener('click', () => openNotebook('all'));
  }
  const portalThemeBtn = document.getElementById('guardian-theme-toggle');
  if (portalThemeBtn) {
    portalThemeBtn.hidden = false;
    portalThemeBtn.addEventListener('click', toggleTheme);
  }

  function recordSolve(solvedId = gameId) {
    const now = Date.now();
    const updated = Core.recordPuzzleSolve(readData(now), solvedId, now);
    writeData(updated);
    refreshUi();
    return updated;
  }

  window.addEventListener('library:solve', (event) => {
    const id = event && event.detail && event.detail.id ? event.detail.id : gameId;
    recordSolve(id);
  });

  root.Guardian = {
    status: () => effectiveEval(readData(Date.now()), Date.now()),
    today: () => {
      const now = Date.now();
      const d = readData(now);
      return d.days[Core.localDateKey(now)] || {
        usedMs: 0,
        puzzlesSolved: 0,
        solvedGames: [],
        quizSolved: 0,
        quizSubjects: { math: 0, chinese: 0, english: 0 },
      };
    },
    mistakeKetWords: () => {
      if (!Quiz || typeof Quiz.getMistakeKetWords !== 'function') return [];
      const d = readData(Date.now());
      return Quiz.getMistakeKetWords((d.quiz && d.quiz.mistakeIds) || []);
    },
    recordSolve,
    openParent,
    openQuiz,
    openNotebook,
    toggleTheme,
  };

  mountInlineHeaderTools();
  applyTheme(readTheme());
  refreshUi();
  setInterval(loopTick, 1000);
})(globalThis);
