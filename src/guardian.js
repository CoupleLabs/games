/* global GuardianCore, GuardianQuiz */
(function (root) {
  'use strict';

  if (!root.GuardianCore || typeof document === 'undefined') return;
  const Core = root.GuardianCore;
  const Quiz = root.GuardianQuiz || null;

  const gameScript = document.querySelector('script[data-game]');
  const gameId = gameScript ? gameScript.dataset.game : 'portal';
  const isGamePage = gameId !== 'portal';
  const guardianScript = document.currentScript || document.querySelector('script[src$="src/guardian.js"]');
  const portalHref = guardianScript && guardianScript.getAttribute('src')
    ? guardianScript.getAttribute('src').replace(/src\/guardian\.js(?:\?.*)?$/, 'index.html')
    : '../../index.html';
  const tabId = 'tab-' + Math.random().toString(36).slice(2, 10);

  let memData = Core.normalize(null, Date.now());
  let storageAvailable = true;
  let lastStoredRaw;
  const storageWarning = '浏览器暂时无法保存，计时和更改仅在本页生效。';
  let lastInputAt = Date.now();
  let lastTickAt = Date.now();
  let pillDismissed = false;
  let isLocked = false;
  let quizModalPaused = false;
  let currentStatus = 'ok';
  let currentGate = null;
  let parentAuthed = false;
  let curfewBypassUntil = 0;

  let overlayQuizMode = null; // null | 'gate' | 'bonus'
  let awaitingGateDismiss = false;
  let quizState = null;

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
      font-size: 12.5px;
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
    @media (max-width: 520px) {
      .gq-options { grid-template-columns: 1fr; }
      .g-card.gq-card { padding: 14px 13px 16px; }
      .gq-title { font-size: 16.5px; }
    }
    #guardian-dialog,
    #guardian-quiz-dialog {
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
    #guardian-quiz-dialog {
      width: min(560px, 95vw);
    }
    #guardian-dialog::backdrop,
    #guardian-quiz-dialog::backdrop {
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
    quizDialogEl.addEventListener('close', () => {
      stopSpeech();
      if (quizModalPaused) {
        quizModalPaused = false;
        if (!isLocked) {
          window.dispatchEvent(new CustomEvent('guardian:resume'));
        }
      }
      refreshUi();
    });

    document.body.append(pillEl, overlayEl, dialogEl, quizDialogEl);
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
    const question = Quiz.pickQuestion({ subject, seenIds });
    return {
      mode,
      subject,
      question,
      answered: false,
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
    const targetSubject = Quiz.VALID_SUBJECTS.includes(nextSubject) ? nextSubject : state.subject;
    state.subject = targetSubject;
    state.question = Quiz.pickQuestion({
      subject: targetSubject,
      seenIds,
      excludeId: excludeCurrent && state.question ? state.question.id : null,
    });
    state.answered = false;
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
          <div class="gq-takeaway-head">🌟 答对啦！真会动脑筋！</div>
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

    let footerHtml = '';
    if (isPractice) {
      footerHtml = `
        <span style="font-size:12px;color:#6e5740;">今日进度：数 ${qs.math} · 语 ${qs.chinese} · 英 ${qs.english}（不扣游戏时长）</span>
        <button type="button" class="g-btn g-sm" id="gq-close-practice">完成学习</button>`;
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
          <span class="gq-cat">${escapeHtml(q.category)}</span>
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

    // Bind subject tabs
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
    if (speakEl) {
      speakEl.addEventListener('click', () => speakText(q.speechText, q.speechLang));
    }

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

    // Bind option choices
    container.querySelectorAll('.gq-opt[data-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.answered || Date.now() < state.cooldownUntil) return;
        const idx = Number(btn.dataset.opt);
        const res = Quiz.checkAnswer(q.id, idx);
        if (res.correct) {
          stopSpeech();
          state.answered = true;
          state.feedback = '';
          const nowSolve = Date.now();
          const updated = Core.recordQuizSolve(readData(nowSolve), { questionId: q.id, subject: q.subject }, nowSolve);
          writeData(updated);
          window.dispatchEvent(new CustomEvent('guardian:quiz-solved', { detail: { questionId: q.id, subject: q.subject } }));
          if (isGate || isBonus) {
            awaitingGateDismiss = true;
          }
          renderQuizCard(container, state);
          const primaryBtn = container.querySelector('#gq-finish-gate, #gq-claim-bonus, #gq-next');
          if (primaryBtn) primaryBtn.focus();
        } else {
          state.wrongIndexes.add(idx);
          state.hintOpen = true;
          state.cooldownUntil = Date.now() + 800;
          state.feedback = '再想一想，看看插图和巧思提示，你能做出来！';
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

    if (ev.status === 'break') {
      overlayQuizMode = null;
      overlayEl.innerHTML = `
        <div class="g-card">
          <span class="g-badge">护眼休息时间</span>
          <h2>休息一下，眼睛看看远处</h2>
          <p>已经连续玩了一会儿啦，起身活动一下，看看 6 米外的远处，保护亮晶晶的眼睛。</p>
          <div class="g-breath" id="g-countdown">${formatCountdown(ev.breakRemainingMs)}</div>
          <div class="g-actions">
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
      if (!(quizDialogEl && quizDialogEl.open)) {
        window.dispatchEvent(new CustomEvent('guardian:resume'));
      }
    }
  }

  // Capture-phase keyboard interceptor: ONLY active while locked (never swallows keys when unlocked).
  window.addEventListener('keydown', (event) => {
    if (!isLocked) return;
    const insideParentDialog = dialogEl && dialogEl.open && dialogEl.contains(event.target);
    const insideQuizDialog = quizDialogEl && quizDialogEl.open && quizDialogEl.contains(event.target);
    if (insideParentDialog || insideQuizDialog) return;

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
    const s = data.settings;

    if (!parentAuthed) {
      const hasPin = Boolean(s.pinHash && s.pinSalt);
      if (!hasPin && !currentGate) {
        currentGate = Core.makeGateQuestion();
      }
      const gatePrompt = hasPin
        ? '请输入 4 位家长密码（PIN）进入设置：'
        : `家长验证：请计算 ${currentGate.a} × ${currentGate.b} = ?`;
      const inputType = hasPin ? 'password' : 'number';
      const placeholder = hasPin ? '4 位数字' : '输入乘积';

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
              <input id="gd-auth-input" type="${inputType}" inputmode="numeric" placeholder="${placeholder}" autocomplete="off">
              <button type="button" class="g-btn g-primary" id="gd-auth-submit">验证进入</button>
            </div>
            <div class="gd-error" id="gd-auth-err" role="alert"></div>
          </div>
          ${hasPin ? '<p class="gd-note">忘记密码？可使用 <button type="button" class="g-btn" id="gd-forgot">乘法题重设</button></p>' : ''}
        </div>`;

      const inputEl = dialogEl.querySelector('#gd-auth-input');
      const errEl = dialogEl.querySelector('#gd-auth-err');
      const submitAuth = () => {
        const val = inputEl.value.trim();
        if (hasPin) {
          if (Core.checkPin(data, val)) {
            parentAuthed = true;
            renderParentDialog();
          } else {
            errEl.textContent = '密码不正确，请重试。';
          }
        } else if (Number(val) === currentGate.answer) {
          parentAuthed = true;
          currentGate = null;
          renderParentDialog();
        } else {
          errEl.textContent = '答案不对，请再算一次。';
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
      const forgotBtn = dialogEl.querySelector('#gd-forgot');
      if (forgotBtn) {
        forgotBtn.addEventListener('click', () => {
          currentGate = Core.makeGateQuestion();
          dialogEl.querySelector('.gd-gate p').textContent = `找回密码验证：请计算 ${currentGate.a} × ${currentGate.b} = ?`;
          inputEl.type = 'number';
          inputEl.placeholder = '输入乘积';
          inputEl.value = '';
          errEl.textContent = '';
          const oldBtn = dialogEl.querySelector('#gd-auth-submit');
          const newBtn = oldBtn.cloneNode(true);
          oldBtn.replaceWith(newBtn);
          newBtn.addEventListener('click', () => {
            if (Number(inputEl.value.trim()) === currentGate.answer) {
              writeData(Core.clearPin(readData(Date.now())));
              parentAuthed = true;
              currentGate = null;
              renderParentDialog();
            } else {
              errEl.textContent = '答案不对，请再算一次。';
            }
          });
        });
      }
      setTimeout(() => inputEl.focus(), 20);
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

    dialogEl.innerHTML = `
      <div class="gd-body">
        <div class="gd-head">
          <h2>家长控制中心</h2>
          <button type="button" class="g-btn" id="gd-close">完成</button>
        </div>
        <p class="gd-error" id="gd-storage-warning" ${storageAvailable ? 'hidden' : ''}>${storageWarning}</p>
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
          <label for="gd-pin">${s.pinHash ? '修改 4 位 PIN（留空不变）' : '设置 4 位家长 PIN（可选）'}</label>
          <input type="password" id="gd-pin" inputmode="numeric" maxlength="4" placeholder="4 位数字">
        </div>

        <div class="gd-quick">
          <button type="button" class="g-btn g-primary" id="gd-grant">今天 +10 分钟</button>
          <button type="button" class="g-btn" id="gd-end-break">结束当前休息</button>
          <button type="button" class="g-btn" id="gd-bypass-curfew">本次忽略宵禁(30分)</button>
          ${Quiz ? '<button type="button" class="g-btn g-amber" id="gd-preview-quiz">🎓 预览图文题库</button>' : ''}
          ${s.pinHash ? '<button type="button" class="g-btn" id="gd-reset-pin">清除 PIN</button>' : ''}
        </div>
        <div class="gd-error" id="gd-msg" role="status" style="color:#1b6e49;"></div>

        <h3 style="font-size:14px;margin:12px 0 4px;color:#3d2c1e;">最近 7 天游玩与学习统计</h3>
        <table class="gd-table">
          <thead><tr><th>日期</th><th>时长</th><th>语数英/益智</th><th>常玩游戏</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div class="gd-foot">
          <button type="button" class="g-btn g-primary" id="gd-save">保存设置</button>
          <button type="button" class="g-btn" id="gd-done">关闭</button>
        </div>
      </div>`;

    const msgEl = dialogEl.querySelector('#gd-msg');
    function saveParentChange(updated, message) {
      const saved = writeData(updated);
      const warnEl = dialogEl.querySelector('#gd-storage-warning');
      if (warnEl) warnEl.hidden = saved;
      msgEl.style.color = saved ? '#1b6e49' : '#c62828';
      msgEl.textContent = saved ? message : '更改已在本页生效，未保存到浏览器。';
      refreshUi();
    }

    dialogEl.querySelector('#gd-save').addEventListener('click', () => {
      const nowSave = Date.now();
      let updated = readData(nowSave);
      updated = Core.normalize({
        ...updated,
        settings: {
          ...updated.settings,
          enabled: dialogEl.querySelector('#gd-enabled').checked,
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
      if (newPin) {
        const withPin = Core.setPin(updated, newPin);
        if (!withPin) {
          msgEl.style.color = '#c62828';
          msgEl.textContent = 'PIN 必须是 4 位数字。';
          return;
        }
        updated = withPin;
      }

      awaitingGateDismiss = false;
      overlayQuizMode = null;
      quizState = null;
      saveParentChange(updated, '设置已保存。');
    });

    dialogEl.querySelector('#gd-grant').addEventListener('click', () => {
      const nowGrant = Date.now();
      awaitingGateDismiss = false;
      overlayQuizMode = null;
      saveParentChange(Core.parentGrant(readData(nowGrant), nowGrant, 10), '已为今天增加 10 分钟额度。');
    });

    dialogEl.querySelector('#gd-end-break').addEventListener('click', () => {
      saveParentChange(Core.endBreak(readData(Date.now())), '已结束当前护眼休息。');
    });

    dialogEl.querySelector('#gd-bypass-curfew').addEventListener('click', () => {
      const nowBypass = Date.now();
      curfewBypassUntil = nowBypass + 30 * 60000;
      saveParentChange(Core.bypassCurfew(readData(nowBypass), nowBypass, 30), '已全站临时放行宵禁 30 分钟。');
    });

    const previewQuizBtn = dialogEl.querySelector('#gd-preview-quiz');
    if (previewQuizBtn) {
      previewQuizBtn.addEventListener('click', () => {
        dialogEl.close();
        openQuiz();
      });
    }

    const resetPinBtn = dialogEl.querySelector('#gd-reset-pin');
    if (resetPinBtn) {
      resetPinBtn.addEventListener('click', () => {
        writeData(Core.clearPin(readData(Date.now())));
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
      if (!isLocked) {
        quizModalPaused = true;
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
    const rawLocked =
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
      } else {
        updateCountdownOnly(ev);
      }
      setLocked(true);
    } else {
      awaitingGateDismiss = false;
      overlayQuizMode = null;
      quizState = null;
      overlayEl.hidden = true;
      setLocked(false);
      if (ev.status === 'warn' && !pillDismissed) {
        pillTextEl.textContent = ev.remainingSessionMs < ev.remainingDailyMs
          ? `再玩 ${formatMinutes(ev.remainingSessionMs)} 分钟就要休息啦`
          : `今天还能玩 ${formatMinutes(ev.remainingDailyMs)} 分钟`;
        pillEl.hidden = false;
      } else {
        pillEl.hidden = true;
      }
    }
    currentStatus = ev.status;
  }

  function loopTick() {
    const now = Date.now();
    const deltaMs = now - lastTickAt;
    lastTickAt = now;

    const data = readData(now);
    const preEval = effectiveEval(data, now);
    const preLocked =
      preEval.status === 'break' ||
      preEval.status === 'daily' ||
      preEval.status === 'curfew' ||
      preEval.status === 'puzzle_gate' ||
      awaitingGateDismiss ||
      Boolean(quizDialogEl && quizDialogEl.open);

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

  document.addEventListener('visibilitychange', () => {
    lastTickAt = Date.now();
    if (document.visibilityState === 'hidden') {
      stopSpeech();
      releaseLease();
    } else {
      refreshUi();
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key === Core.STORAGE_KEY || event.key === null) {
      refreshUi();
    }
  });

  window.addEventListener('beforeunload', () => {
    stopSpeech();
    releaseLease();
  });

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
    recordSolve,
    openParent,
    openQuiz,
  };

  refreshUi();
  setInterval(loopTick, 1000);
})(globalThis);
