/* global CircusCore, CircusLevels */
(function () {
  'use strict';

  const {
    VIEW_WIDTH,
    VIEW_HEIGHT,
    GROUND_Y,
    PIXELS_PER_METER,
    START_X,
    PODIUM_HALF_WIDTH,
    PODIUM_HEIGHT,
    getStageConfig,
    createGame,
    selectStage,
    startGame,
    togglePause,
    restartGame,
    stepGame,
    getRemainingMeters,
  } = CircusCore;

  const { STAGES } = CircusLevels;

  const BEST_KEY = 'mini-games:circus:best:v1';
  const CLEARED_KEY = 'mini-games:circus:cleared:v1';

  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const stageEl = document.getElementById('stage');
  const stageSubtitleEl = document.getElementById('stage-subtitle');
  const timerEl = document.getElementById('timer');
  const distanceEl = document.getElementById('distance');
  const livesEl = document.getElementById('lives');
  const pauseBtn = document.getElementById('pause-btn');
  const restartBtn = document.getElementById('restart-btn');
  const practiceBtn = document.getElementById('practice-btn');
  const sfxBtn = document.getElementById('sfx-btn');
  const bgmBtn = document.getElementById('bgm-btn');
  const overlayEl = document.getElementById('overlay');
  const overlayBadgeEl = document.getElementById('overlay-badge');
  const overlayTitleEl = document.getElementById('overlay-title');
  const overlayDescEl = document.getElementById('overlay-desc');
  const overlayActionEl = document.getElementById('overlay-action');
  const stagePickerEl = document.getElementById('stage-picker');
  const padButtons = document.querySelectorAll('[data-control]');

  // Crisp 2x HiDPI backing store
  const SCALE = 2;
  canvas.width = VIEW_WIDTH * SCALE;
  canvas.height = VIEW_HEIGHT * SCALE;
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);

  let bestScore = loadBest();
  let clearedStages = loadClearedStages();
  let selectedStage = 1;
  let practiceMode = false;
  let state = createGame({ stage: selectedStage, practiceMode });
  let prevState = state;
  let stageBannerTimer = 0;

  // Input tracking (keyboard + multi-touch pointer with jump-hold tracking for variable jump height)
  const keyState = { left: false, right: false, jumpHeld: false };
  const activePointers = new Map();
  let queuedJump = false;

  // Retro 8-bit WebAudio synthesizer
  let audioCtx = null;
  let sfxEnabled = true;
  let bgmEnabled = false;
  let bgmTimer = null;
  let bgmStep = 0;

  const CIRCUS_MELODY = [
    523, 659, 784, 659, 880, 784, 659, 523,
    587, 698, 880, 698, 784, 659, 587, 0,
    523, 659, 784, 880, 1046, 880, 784, 659,
    587, 784, 659, 587, 523, 0, 523, 0,
  ];

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function loadBest() {
    try {
      const value = Number(localStorage.getItem(BEST_KEY));
      return Number.isSafeInteger(value) && value > 0 ? value : 0;
    } catch {
      return 0;
    }
  }

  function saveBest(value) {
    if (value <= bestScore) return;
    bestScore = value;
    try {
      localStorage.setItem(BEST_KEY, String(bestScore));
    } catch {
      // Keep in-memory best when storage is blocked.
    }
  }

  function loadClearedStages() {
    try {
      const raw = JSON.parse(localStorage.getItem(CLEARED_KEY) || '[]');
      if (!Array.isArray(raw)) return new Set();
      return new Set(raw.filter((n) => Number.isInteger(n) && n >= 1));
    } catch {
      return new Set();
    }
  }

  function markStageCleared(stageNum) {
    if (clearedStages.has(stageNum)) return;
    clearedStages.add(stageNum);
    try {
      localStorage.setItem(CLEARED_KEY, JSON.stringify([...clearedStages]));
    } catch {
      // Keep in-memory cleared set when storage is blocked.
    }
    reportCircusProgress();
    renderStagePicker();
  }

  function reportCircusProgress() {
    if (window.GameLibrary && typeof window.GameLibrary.report === 'function') {
      const completed = [...clearedStages].filter((n) => n >= 1 && n <= STAGES.length).length;
      window.GameLibrary.report('circus', {
        completed,
        total: STAGES.length,
        best: bestScore,
        stars: completed * 3,
      });
    }
  }

  function ensureAudio() {
    if (!audioCtx) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) {
        try {
          audioCtx = new AudioCtor();
        } catch {
          audioCtx = null;
        }
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type, volume, delay, endFreq) {
    const ac = ensureAudio();
    if (!ac || !freq) return;
    const now = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(volume || 0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  function playSound(ev) {
    if (!sfxEnabled) return;
    switch (ev.type) {
      case 'jump':
        playTone(255, 0.13, 'square', 0.06, 0, 610);
        break;
      case 'land':
        playTone(115, 0.05, 'triangle', 0.045 * (ev.impact || 0.6), 0, 72);
        break;
      case 'clearRing': {
        const lift = Math.min(6, (ev.streak || 1) - 1) * 35;
        playTone(659 + lift, 0.075, 'square', 0.065, 0);
        playTone(880 + lift, 0.12, 'square', 0.065, 0.065);
        break;
      }
      case 'bonus':
        playTone(784, 0.065, 'square', 0.065, 0);
        playTone(988, 0.065, 'square', 0.065, 0.055);
        playTone(1175, 0.075, 'square', 0.065, 0.11);
        playTone(1568, 0.14, 'square', 0.07, 0.17);
        break;
      case 'clearPot':
        playTone(587, 0.07, 'triangle', 0.075, 0);
        playTone(784, 0.09, 'square', 0.055, 0.06);
        break;
      case 'hurt':
        playTone(300, 0.16, 'sawtooth', 0.08, 0, 95);
        playTone(145, 0.18, 'square', 0.06, 0.1, 70);
        break;
      case 'stageClear':
        playTone(523, 0.1, 'square', 0.075, 0);
        playTone(659, 0.1, 'square', 0.075, 0.1);
        playTone(784, 0.1, 'square', 0.075, 0.2);
        playTone(1046, 0.28, 'square', 0.08, 0.3);
        break;
      case 'gameOver':
        playTone(440, 0.14, 'square', 0.065, 0);
        playTone(392, 0.14, 'square', 0.065, 0.15);
        playTone(349, 0.16, 'square', 0.065, 0.3);
        playTone(262, 0.32, 'square', 0.07, 0.48);
        break;
      default:
        break;
    }
  }

  function syncBgm() {
    clearInterval(bgmTimer);
    bgmTimer = null;
    if (!bgmEnabled) return;
    bgmTimer = setInterval(() => {
      if (state.status !== 'playing') return;
      const note = CIRCUS_MELODY[bgmStep % CIRCUS_MELODY.length];
      bgmStep += 1;
      if (note > 0) {
        playTone(note, 0.11, 'triangle', 0.04, 0);
      }
    }, 150);
  }

  function renderStagePicker() {
    stagePickerEl.innerHTML = '';
    for (const stageCfg of STAGES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stage-chip';
      btn.setAttribute('aria-pressed', String(stageCfg.stage === selectedStage));
      const clearedMark = clearedStages.has(stageCfg.stage) ? ' ✓' : '';
      const stars = '★'.repeat(stageCfg.stars);
      btn.innerHTML = `<span>第${stageCfg.stage}关${clearedMark}</span><small>${stars}</small>`;
      btn.addEventListener('click', () => {
        ensureAudio();
        selectedStage = stageCfg.stage;
        state = selectStage(selectedStage, false, practiceMode);
        prevState = state;
        renderStagePicker();
        updateHud();
        btn.blur();
      });
      stagePickerEl.appendChild(btn);
    }
  }

  function getPointerControls() {
    let left = false;
    let right = false;
    let jumpHeld = false;
    for (const control of activePointers.values()) {
      if (control === 'left') left = true;
      if (control === 'right') right = true;
      if (control === 'jump') jumpHeld = true;
    }
    return { left, right, jumpHeld };
  }

  function updatePadVisuals() {
    const pointer = getPointerControls();
    for (const btn of padButtons) {
      const control = btn.dataset.control;
      const active =
        (control === 'left' && (keyState.left || pointer.left)) ||
        (control === 'right' && (keyState.right || pointer.right)) ||
        (control === 'jump' && (keyState.jumpHeld || pointer.jumpHeld));
      btn.classList.toggle('pressed', active);
    }
  }

  function beginSelectedStage() {
    ensureAudio();
    if (state.status === 'ready') {
      state = startGame(state);
      stageBannerTimer = 1.7;
    } else if (state.status === 'paused') {
      state = togglePause(state);
    } else if (state.status === 'gameOver') {
      state = restartGame(selectedStage, practiceMode);
      stageBannerTimer = 1.7;
    }
    prevState = state;
    updateHud();
  }

  function triggerJump() {
    ensureAudio();
    if (state.status === 'ready') {
      state = startGame(state);
      prevState = state;
      stageBannerTimer = 1.5;
      updateHud();
    } else if (state.status === 'gameOver') {
      state = restartGame(selectedStage, practiceMode);
      prevState = state;
      stageBannerTimer = 1.5;
      updateHud();
      return;
    }
    queuedJump = true;
  }

  function handleStartOrPause() {
    ensureAudio();
    if (state.status === 'ready' || state.status === 'gameOver') {
      beginSelectedStage();
    } else if (state.status === 'playing' || state.status === 'paused') {
      state = togglePause(state);
      prevState = state;
      updateHud();
    }
    pauseBtn.blur();
  }

  function handleRestart() {
    ensureAudio();
    state = restartGame(state.stage, practiceMode);
    selectedStage = Math.min(STAGES.length, state.stage);
    prevState = state;
    queuedJump = false;
    stageBannerTimer = 1.7;
    restartBtn.blur();
    renderStagePicker();
    updateHud();
  }

  // Unlock audio on first touch for iOS Safari / WeChat / Lark WebView
  window.addEventListener('touchstart', ensureAudio, { passive: true, once: true });

  // Keyboard bindings
  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      event.preventDefault();
      ensureAudio();
      keyState.left = true;
      updatePadVisuals();
      return;
    }
    if (key === 'ArrowRight' || key === 'd' || key === 'D') {
      event.preventDefault();
      ensureAudio();
      keyState.right = true;
      updatePadVisuals();
      return;
    }
    if (key === 'ArrowDown') {
      event.preventDefault();
      return;
    }
    if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'W' || key === 'z' || key === 'Z') {
      event.preventDefault();
      keyState.jumpHeld = true;
      if (!event.repeat) {
        triggerJump();
      }
      updatePadVisuals();
      return;
    }
    if (key === 'p' || key === 'P') {
      event.preventDefault();
      handleStartOrPause();
      return;
    }
    if (key === 'r' || key === 'R') {
      event.preventDefault();
      handleRestart();
    }
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key;
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      keyState.left = false;
      updatePadVisuals();
    } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
      keyState.right = false;
      updatePadVisuals();
    } else if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'W' || key === 'z' || key === 'Z') {
      keyState.jumpHeld = false;
      updatePadVisuals();
    }
  });

  window.addEventListener('blur', () => {
    keyState.left = false;
    keyState.right = false;
    keyState.jumpHeld = false;
    activePointers.clear();
    updatePadVisuals();
  });

  // Multi-touch pointer bindings for mobile gamepad
  for (const btn of padButtons) {
    const control = btn.dataset.control;

    btn.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      ensureAudio();
      activePointers.set(event.pointerId, control);
      if (btn.setPointerCapture) {
        try {
          btn.setPointerCapture(event.pointerId);
        } catch {
          // Ignore unsupported capture environments
        }
      }
      if (control === 'jump') {
        triggerJump();
      } else if (state.status === 'ready') {
        state = startGame(state);
        prevState = state;
        stageBannerTimer = 1.5;
        updateHud();
      }
      updatePadVisuals();
    });

    const releasePointer = (event) => {
      if (activePointers.delete(event.pointerId)) {
        updatePadVisuals();
      }
    };

    btn.addEventListener('pointerup', releasePointer);
    btn.addEventListener('pointercancel', releasePointer);
    btn.addEventListener('lostpointercapture', releasePointer);
    btn.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  pauseBtn.addEventListener('click', handleStartOrPause);
  restartBtn.addEventListener('click', handleRestart);
  overlayActionEl.addEventListener('click', () => {
    beginSelectedStage();
    overlayActionEl.blur();
  });

    if (practiceBtn) {
      practiceBtn.addEventListener('click', () => {
        practiceMode = !practiceMode;
        practiceBtn.setAttribute('aria-pressed', String(practiceMode));
        practiceBtn.textContent = practiceMode ? '🎓 练习: 开' : '🎓 练习: 关';
        state = { ...state, practiceMode };
        prevState = state;
        updateHud();
        practiceBtn.blur();
      });
    }

  sfxBtn.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    sfxBtn.setAttribute('aria-pressed', String(sfxEnabled));
    sfxBtn.textContent = sfxEnabled ? '音效: 开' : '音效: 关';
    sfxBtn.blur();
    if (sfxEnabled) playSound({ type: 'clearPot' });
  });

  bgmBtn.addEventListener('click', () => {
    bgmEnabled = !bgmEnabled;
    ensureAudio();
    bgmBtn.setAttribute('aria-pressed', String(bgmEnabled));
    bgmBtn.textContent = bgmEnabled ? '音乐: 开' : '音乐: 关';
    bgmBtn.blur();
    syncBgm();
  });

  // --- HUD ---
  function updateHud() {
    const cfg = getStageConfig(state.stage);
    const secLeft = Math.ceil(state.timeLeft);

    scoreEl.textContent = String(state.score);
    bestEl.textContent = String(bestScore);
    stageEl.textContent = `第 ${state.stage} 关`;
    stageSubtitleEl.textContent = `第 ${state.stage} 关 · ${cfg.name}（${'★'.repeat(cfg.stars)}）— ${cfg.subtitle}`;
    timerEl.textContent = state.practiceMode ? '∞' : `${secLeft}s`;
    timerEl.classList.toggle('urgent', !state.practiceMode && secLeft <= 15 && state.status === 'playing');
    distanceEl.textContent = `${getRemainingMeters(state)}m`;
    livesEl.textContent = state.practiceMode ? '♥ ∞' : state.lives > 0 ? '♥'.repeat(state.lives) : '—';

    if (state.status === 'ready') {
      pauseBtn.textContent = '开始';
      overlayEl.hidden = false;
      stagePickerEl.hidden = false;
      overlayBadgeEl.textContent = `第 ${cfg.stage} 关 · ${'★'.repeat(cfg.stars)} · ${cfg.meters}M / ${cfg.timeLimit}S`;
      overlayTitleEl.textContent = cfg.name;
      overlayDescEl.textContent = `${cfg.subtitle}。助跑保持抛物线惯性，短按小跳、长按高跳！`;
      overlayActionEl.textContent = `开始第 ${cfg.stage} 关`;
    } else if (state.status === 'paused') {
      pauseBtn.textContent = '继续';
      overlayEl.hidden = false;
      stagePickerEl.hidden = true;
      overlayBadgeEl.textContent = `第 ${state.stage} 关 · ${cfg.name}`;
      overlayTitleEl.textContent = '表演暂停';
      overlayDescEl.textContent = `当前得分 ${state.score} · 已钻过 ${state.ringsCleared} 个火圈 · 最高连跳 ${state.bestStreak}`;
      overlayActionEl.textContent = '继续表演';
    } else if (state.status === 'gameOver') {
      pauseBtn.textContent = '重开';
      overlayEl.hidden = false;
      stagePickerEl.hidden = false;
      overlayBadgeEl.textContent = `最高分 ${bestScore} · 最高连跳 ${state.bestStreak}`;
      overlayTitleEl.textContent = `演出结束 · ${state.score} 分`;
      overlayDescEl.textContent = `止步第 ${state.stage} 关「${cfg.name}」，钻过 ${state.ringsCleared} 个火圈。可选关卡再次挑战！`;
      overlayActionEl.textContent = `重玩第 ${selectedStage} 关`;
    } else {
      pauseBtn.textContent = '暂停';
      overlayEl.hidden = true;
    }
  }

  // --- Calm, High-Contrast Stage-Themed Retro Renderer ---
  function drawSkyAndFairground(camX, t, theme) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    skyGrad.addColorStop(0, theme.skyTop);
    skyGrad.addColorStop(0.58, theme.skyMid);
    skyGrad.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y);

    // Subtle ambient spotlights
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.fillStyle = theme.bulb;
    ctx.beginPath();
    ctx.moveTo(110, 190);
    ctx.lineTo(155, 22);
    ctx.lineTo(225, 22);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#7bdff2';
    ctx.beginPath();
    ctx.moveTo(370, 190);
    ctx.lineTo(295, 22);
    ctx.lineTo(360, 22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Distant amusement park Ferris wheel
    const wheelSpan = 560;
    const baseWheelX = 365 - ((camX * 0.1) % wheelSpan);
    for (const offset of [0, wheelSpan]) {
      const fx = baseWheelX + offset;
      if (fx < -80 || fx > VIEW_WIDTH + 80) continue;
      const fy = 100;
      const r = 42;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 214, 130, 0.2)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i += 1) {
        const angle = t * 0.22 + (i * Math.PI) / 4;
        const gx = fx + Math.cos(angle) * r;
        const gy = fy + Math.sin(angle) * r;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(gx, gy);
        ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 118, 108, 0.5)' : 'rgba(255, 209, 102, 0.5)';
        ctx.fillRect(gx - 2.5, gy - 2, 5, 4);
      }
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx - 24, 152);
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 24, 152);
      ctx.stroke();
      ctx.restore();
    }

    // Stage-themed striped big-top tent awning
    const stripeW = 24;
    const awningShift = -((camX * 0.25) % (stripeW * 2));
    for (let i = -2; i < Math.ceil(VIEW_WIDTH / stripeW) + 4; i += 1) {
      const x = awningShift + i * stripeW;
      ctx.fillStyle = ((i % 2) + 2) % 2 === 0 ? theme.tentRed : theme.tentCream;
      ctx.fillRect(x, 0, stripeW + 0.5, 22);
      ctx.beginPath();
      ctx.arc(x + stripeW / 2, 22, stripeW / 2, 0, Math.PI);
      ctx.fill();
    }

    // Warm festoon bulbs
    const bulbSpan = 32;
    const bulbShift = -((camX * 0.25) % bulbSpan);
    ctx.strokeStyle = 'rgba(255, 214, 128, 0.32)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(VIEW_WIDTH, 34);
    ctx.stroke();
    for (let x = bulbShift - bulbSpan; x < VIEW_WIDTH + bulbSpan; x += bulbSpan) {
      ctx.fillStyle = theme.bulb;
      ctx.beginPath();
      ctx.arc(x, 36, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBleachersAndBarrier(camX, t, celebrating, theme) {
    ctx.fillStyle = '#181e3b';
    ctx.fillRect(0, 146, VIEW_WIDTH, 46);

    for (let row = 0; row < 2; row += 1) {
      const y = 156 + row * 17;
      ctx.fillStyle = row === 0 ? '#20284d' : '#1b2242';
      ctx.fillRect(0, y, VIEW_WIDTH, 13);
    }

    const seatW = 22;
    const scroll = camX * 0.45;
    const firstSeat = Math.floor(scroll / seatW) - 1;
    const mutedShirts = ['#52487a', '#3d5a80', '#6d4c68', '#3c6e71', '#77495e'];

    for (let row = 0; row < 2; row += 1) {
      const baseY = 152 + row * 17;
      for (let i = firstSeat; i < firstSeat + Math.ceil(VIEW_WIDTH / seatW) + 3; i += 1) {
        if (Math.abs(i * 19 + row * 7) % 7 === 0) continue;
        const sx = i * seatW - scroll + row * 9;
        const hop = celebrating ? Math.abs(Math.sin(t * 10 + i)) * 4 : 0;
        const sy = baseY - hop;
        ctx.fillStyle = '#8e7b8b';
        ctx.fillRect(sx + 5, sy, 5, 5);
        ctx.fillStyle = mutedShirts[Math.abs(i + row) % mutedShirts.length];
        ctx.fillRect(sx + 3, sy + 5, 9, 8);
      }
    }

    // Circus barrier wall
    ctx.fillStyle = theme.wall;
    ctx.fillRect(0, 192, VIEW_WIDTH, 56);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(0, 192, VIEW_WIDTH, 3);
    ctx.fillStyle = theme.wallDark;
    ctx.fillRect(0, 240, VIEW_WIDTH, 8);

    // Distance plaques every 10 meters
    for (let meter = 0; meter <= state.stageMeters; meter += 10) {
      const worldX = START_X + meter * PIXELS_PER_METER;
      const sx = worldX - camX;
      if (sx < -40 || sx > VIEW_WIDTH + 40) continue;
      const remaining = state.stageMeters - meter;
      const label = remaining === 0 ? 'GOAL' : `${remaining}M`;

      ctx.fillStyle = '#fff5d6';
      ctx.fillRect(sx - 20, 204, 40, 18);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx - 20, 204, 40, 18);

      ctx.fillStyle = remaining === 0 ? '#c9182b' : '#1b1b3a';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, sx, 213);
    }
  }

  function drawArenaFloor(camX) {
    ctx.fillStyle = '#257d46';
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);

    ctx.fillStyle = '#cf6d31';
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 32);

    ctx.fillStyle = '#f2aa61';
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 3.5);

    const dashStep = 40;
    const offset = -(camX % dashStep);
    ctx.fillStyle = '#ab521c';
    for (let x = offset - dashStep; x < VIEW_WIDTH + dashStep; x += dashStep) {
      ctx.fillRect(x, GROUND_Y + 14, 18, 3.5);
    }
  }

  function drawFirePot(pot, camX, t) {
    const sx = pot.x - camX;
    if (sx < -45 || sx > VIEW_WIDTH + 45) return;

    const baseY = GROUND_Y;
    const isWide = pot.kind === 'wide';
    const hw = isWide ? 24 : 11;

    // Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.fillRect(sx - hw - 2, baseY + 1, (hw + 2) * 2, 4);

    // Iron cauldron / wide fire trough
    ctx.fillStyle = '#212333';
    ctx.fillRect(sx - hw, baseY - 12, hw * 2, 12);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(sx - hw - 2, baseY - 14, (hw + 2) * 2, 3);
    ctx.fillStyle = '#ff6b35';
    ctx.fillRect(sx - hw + 3, baseY - 8, hw * 2 - 6, 2);

    // Flames (twin roaring peaks for wide fire trough!)
    const peaks = isWide ? [-13, 0, 13] : [0];
    for (let idx = 0; idx < peaks.length; idx += 1) {
      const px = sx + peaks[idx];
      const flicker = Math.sin(t * 14 + pot.id + idx * 1.7) * 2.5;
      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.moveTo(px - 10, baseY - 14);
      ctx.lineTo(px - 4, baseY - 26 - flicker);
      ctx.lineTo(px, baseY - 19);
      ctx.lineTo(px + 5, baseY - 28 + flicker);
      ctx.lineTo(px + 10, baseY - 14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ff9800';
      ctx.beginPath();
      ctx.moveTo(px - 7, baseY - 14);
      ctx.lineTo(px, baseY - 25 - flicker * 0.6);
      ctx.lineTo(px + 7, baseY - 14);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fff176';
      ctx.fillRect(px - 3.5, baseY - 19, 7, 5);
    }
  }

  function drawPodium(podiumX, camX, t, showHint) {
    const sx = podiumX - camX;
    if (sx < -60 || sx > VIEW_WIDTH + 60) return;

    const topY = GROUND_Y - PODIUM_HEIGHT;
    const width = PODIUM_HALF_WIDTH * 2;

    ctx.fillStyle = '#d92b3a';
    ctx.fillRect(sx - PODIUM_HALF_WIDTH, topY, width, PODIUM_HEIGHT);
    ctx.fillStyle = '#fff5d6';
    for (let x = -PODIUM_HALF_WIDTH + 6; x < PODIUM_HALF_WIDTH - 4; x += 14) {
      ctx.fillRect(sx + x, topY + 4, 6, PODIUM_HEIGHT - 4);
    }
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(sx - PODIUM_HALF_WIDTH - 3, topY - 2, width + 6, 5);

    ctx.fillStyle = '#ffd166';
    ctx.fillRect(sx + PODIUM_HALF_WIDTH - 4, topY - 34, 3, 34);
    ctx.fillStyle = '#53e9ac';
    ctx.beginPath();
    ctx.moveTo(sx + PODIUM_HALF_WIDTH - 1, topY - 34);
    ctx.lineTo(sx + PODIUM_HALF_WIDTH + 18, topY - 27 + Math.sin(t * 5) * 1.5);
    ctx.lineTo(sx + PODIUM_HALF_WIDTH - 1, topY - 20);
    ctx.closePath();
    ctx.fill();

    if (showHint) {
      const bounce = Math.sin(t * 7) * 2.5;
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('助跑跳上领奖台!', sx, topY - 42 + bounce);
    }
  }

  function drawFireRingHalf(ring, ringX, ringCenterY, camX, t, half) {
    const sx = ringX - camX;
    if (sx < -50 || sx > VIEW_WIDTH + 50) return;

    const cy = GROUND_Y - ringCenterY;
    const rx = ring.radiusX;
    const ry = ring.radiusY;
    const startAngle = half === 'back' ? -Math.PI / 2 : Math.PI / 2;
    const endAngle = half === 'back' ? Math.PI / 2 : (Math.PI * 3) / 2;
    const isBobbing = ring.kind === 'bobbing';

    ctx.save();
    ctx.globalAlpha = ring.alpha != null ? ring.alpha : 1;

    // Suspension chain (and visible brass pulley wheel for bobbing rings!)
    if (half === 'back') {
      ctx.strokeStyle = isBobbing ? 'rgba(255, 209, 102, 0.72)' : 'rgba(220, 228, 244, 0.45)';
      ctx.lineWidth = isBobbing ? 2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, 22);
      ctx.lineTo(sx, cy - ry - 4);
      ctx.stroke();

      if (isBobbing) {
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(sx, 26, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3b2410';
        ctx.beginPath();
        ctx.arc(sx, 26, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Outer fire halo
    ctx.strokeStyle = ring.clearGlow > 0 ? '#53e9ac' : isBobbing ? '#e03165' : '#d92626';
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.ellipse(sx, cy, rx, ry, 0, startAngle, endAngle);
    ctx.stroke();

    // Mid flame ring
    ctx.strokeStyle = ring.clearGlow > 0 ? '#ffd166' : isBobbing ? '#ff922b' : '#ff8c1a';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(sx, cy, rx, ry, 0, startAngle, endAngle);
    ctx.stroke();

    // Bright yellow core
    ctx.strokeStyle = '#fff59d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(sx, cy, rx, ry, 0, startAngle, endAngle);
    ctx.stroke();

    // Animated flame tongues
    const tongueCount = ring.kind === 'small' ? 7 : 9;
    for (let i = 0; i <= tongueCount; i += 1) {
      const angle = startAngle + (i / tongueCount) * Math.PI;
      const px = sx + Math.cos(angle) * rx;
      const py = cy + Math.sin(angle) * ry;
      const flameH = 4.5 + Math.abs(Math.sin(t * 12 + i * 1.9 + ring.id)) * 3;
      ctx.fillStyle = i % 2 === 0 ? '#ff5722' : '#ffca28';
      ctx.fillRect(px - 1.8, py - flameH, 3.6, flameH + 1.5);
    }

    // Bonus hanging coin pouch inside small fire rings
    if (half === 'back' && ring.hasBonus && !ring.bonusCollected) {
      const swing = Math.sin(t * 5 + ring.id) * 1.8;
      const bx = sx + swing;
      const by = cy - ry + 15;
      ctx.fillStyle = '#ffe082';
      ctx.fillRect(bx - 1, cy - ry + 4, 2, 11);
      ctx.fillStyle = '#ffb703';
      ctx.fillRect(bx - 6, by, 12, 11);
      ctx.strokeStyle = '#7c4d00';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 6, by, 12, 11);
      ctx.fillStyle = '#fff8c4';
      ctx.fillRect(bx - 2, by + 3, 4, 5);
    }

    ctx.restore();
  }

  function drawClownOnUnicycle(clownView, camX, t, status) {
    if (clownView.invulnerable > 0 && Math.floor(t * 14) % 2 === 0) {
      return;
    }

    const sx = clownView.x - camX;
    const baseY = GROUND_Y - clownView.y;

    // Ground contact shadow scales physically with height above floor
    const shadowScale = Math.max(0.32, 1 - clownView.y / 135);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(sx, GROUND_Y + 2, 14 * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(sx, baseY);

    // Physical squash/stretch on takeoff & landing suspension
    const sq = clownView.squash || 0;
    ctx.scale(1 - sq * 0.45, 1 + sq);

    // Physical pitch tilt: leans into acceleration on ground, follows parabola tangent in midair
    const airTilt = Math.max(-0.14, Math.min(0.14, -clownView.vy / 3400)) * clownView.facing;
    const tilt =
      status === 'hurt'
        ? -clownView.facing * 0.18
        : !clownView.grounded
          ? airTilt
          : (clownView.vx / 220) * 0.08;
    ctx.rotate(tilt);

    // --- Unicycle ---
    const wheelR = 10;
    const wheelCy = -wheelR;

    ctx.strokeStyle = '#141522';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, wheelCy, wheelR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#f3f4f6';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, wheelCy, wheelR - 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i += 1) {
      const a = clownView.wheelAngle + (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (wheelR - 2), wheelCy + Math.sin(a) * (wheelR - 2));
      ctx.lineTo(-Math.cos(a) * (wheelR - 2), wheelCy - Math.sin(a) * (wheelR - 2));
      ctx.stroke();
    }

    ctx.fillStyle = '#e53935';
    ctx.fillRect(-2, wheelCy - 2, 4, 4);

    // Fork & saddle
    ctx.fillStyle = '#d1d5db';
    ctx.fillRect(-1.5, -24, 3, 14);
    ctx.fillStyle = '#e53935';
    ctx.fillRect(-6, -26, 12, 4);

    // Pedals & shoes
    const pedalX = Math.cos(clownView.wheelAngle) * 5;
    const pedalY = Math.sin(clownView.wheelAngle) * 5;

    ctx.strokeStyle = '#00c2e8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-2, -25);
    ctx.lineTo(pedalX, wheelCy + pedalY);
    ctx.moveTo(2, -25);
    ctx.lineTo(-pedalX, wheelCy - pedalY);
    ctx.stroke();

    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(pedalX - 4, wheelCy + pedalY - 2, 8, 4);
    ctx.fillRect(-pedalX - 4, wheelCy - pedalY - 2, 8, 4);

    // --- Clown Body ---
    ctx.fillStyle = '#0e1326';
    ctx.fillRect(-8, -43, 16, 19);

    ctx.fillStyle = '#00c2e8';
    ctx.fillRect(-7, -42, 14, 17);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-4, -39, 3, 3);
    ctx.fillRect(2, -34, 3, 3);
    ctx.fillRect(-3, -30, 3, 3);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-8, -43, 16, 3);

    const armLift = status === 'stageClear' ? -11 : !clownView.grounded ? -8 : Math.sin(t * 6) * 2;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-7, -39);
    ctx.lineTo(-14, -36 + armLift);
    ctx.moveTo(7, -39);
    ctx.lineTo(14, -36 + (status === 'stageClear' || !clownView.grounded ? armLift : -armLift));
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-16, -38 + armLift, 4, 4);
    ctx.fillRect(12, -38 + (status === 'stageClear' || !clownView.grounded ? armLift : -armLift), 4, 4);

    // --- Clown Head ---
    ctx.fillStyle = '#ef233c';
    ctx.fillRect(-10, -54, 5, 8);
    ctx.fillRect(5, -54, 5, 8);
    ctx.fillRect(-7, -56, 14, 4);

    ctx.fillStyle = '#fff9f0';
    ctx.fillRect(-6, -54, 12, 11);

    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(-4, -55);
    ctx.lineTo(4, -55);
    ctx.lineTo(1, -63);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(-1, -65, 3, 3);

    const faceShift = clownView.facing >= 0 ? 1 : -1;
    ctx.fillStyle = '#111827';
    if (status === 'hurt') {
      ctx.fillRect(-4 + faceShift, -51, 3, 2);
      ctx.fillRect(1 + faceShift, -51, 3, 2);
    } else {
      ctx.fillRect(-3 + faceShift, -52, 2, 3);
      ctx.fillRect(2 + faceShift, -52, 2, 3);
    }

    ctx.fillStyle = '#ff2a2a';
    ctx.fillRect(-1 + faceShift * 2, -49, 4, 3);

    ctx.fillStyle = '#d92626';
    if (!clownView.grounded || status === 'stageClear') {
      ctx.fillRect(-1 + faceShift, -45, 3, 2);
    } else {
      ctx.fillRect(-3 + faceShift, -45, 6, 1.5);
    }

    ctx.restore();
  }

  function drawParticles(particles, camX) {
    for (const p of particles) {
      const sx = p.x - camX;
      const sy = GROUND_Y - p.y;
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.ttl / p.maxTtl);
      ctx.fillStyle = p.color;
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
      ctx.restore();
    }
  }

  function drawFireworks(podiumX, camX, t) {
    const sx = podiumX - camX;
    const colors = ['#ffd166', '#ff595e', '#53e9ac', '#4cc9f0'];
    for (let burst = 0; burst < 3; burst += 1) {
      const bx = sx + (burst - 1) * 58;
      const by = 78 + (burst % 2) * 24;
      const phase = (t * 1.5 + burst * 0.37) % 1;
      const radius = 8 + phase * 32;
      ctx.save();
      ctx.globalAlpha = 1 - phase * 0.7;
      ctx.fillStyle = colors[burst % colors.length];
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        ctx.fillRect(bx + Math.cos(a) * radius - 2, by + Math.sin(a) * radius - 2, 4, 4);
      }
      ctx.restore();
    }
  }

  function drawPopups(popups, camX) {
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const popup of popups) {
      const sx = popup.x - camX;
      const sy = GROUND_Y - popup.y;
      const alpha = Math.min(1, popup.ttl / (popup.maxTtl * 0.45));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#0b0d1c';
      ctx.fillText(popup.text, sx + 1, sy + 1);
      ctx.fillStyle =
        popup.tone === 'danger'
          ? '#ff6b6b'
          : popup.tone === 'bonus'
            ? '#53e9ac'
            : popup.tone === 'stage'
              ? '#72efdd'
              : '#ffd166';
      ctx.fillText(popup.text, sx, sy);
      ctx.restore();
    }
  }

  function drawTopCanvasBanner() {
    if (state.status === 'stageClear') {
      ctx.fillStyle = 'rgba(12, 16, 36, 0.82)';
      ctx.fillRect(VIEW_WIDTH / 2 - 144, 50, 288, 44);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.strokeRect(VIEW_WIDTH / 2 - 144, 50, 288, 44);
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`第 ${state.stage} 关「${state.stageName}」通过!`, VIEW_WIDTH / 2, 72);
      return;
    }

    if (stageBannerTimer > 0 && state.status === 'playing') {
      const alpha = Math.min(1, stageBannerTimer / 0.45);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(12, 16, 36, 0.78)';
      ctx.fillRect(VIEW_WIDTH / 2 - 134, 48, 268, 40);
      ctx.strokeStyle = '#53e9ac';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(VIEW_WIDTH / 2 - 134, 48, 268, 40);
      ctx.fillStyle = '#edf6f1';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`第 ${state.stage} 关 · ${state.stageName}`, VIEW_WIDTH / 2, 68);
      ctx.restore();
    }
  }

  function render(alpha) {
    const cfg = getStageConfig(state.stage);
    const sameStage = prevState && prevState.stage === state.stage && state.status === 'playing';
    const a = sameStage ? alpha : 1;

    const camX = sameStage ? lerp(prevState.cameraX, state.cameraX, a) : state.cameraX;
    const t = sameStage ? lerp(prevState.time, state.time, a) : state.time;

    const clownView = sameStage
      ? {
          ...state.clown,
          x: lerp(prevState.clown.x, state.clown.x, a),
          y: lerp(prevState.clown.y, state.clown.y, a),
          wheelAngle: lerp(prevState.clown.wheelAngle, state.clown.wheelAngle, a),
          squash: lerp(prevState.clown.squash || 0, state.clown.squash || 0, a),
        }
      : state.clown;

    const prevRingMap = new Map();
    if (sameStage) {
      for (const r of prevState.rings) {
        prevRingMap.set(r.id, r);
      }
    }

    const ringDrawList = state.rings.map((ring) => {
      const prev = prevRingMap.get(ring.id);
      return {
        ring,
        x: prev ? lerp(prev.x, ring.x, a) : ring.x,
        centerY: prev ? lerp(prev.centerY, ring.centerY, a) : ring.centerY,
      };
    });

    drawSkyAndFairground(camX, t, cfg.theme);
    drawBleachersAndBarrier(camX, t, state.status === 'stageClear', cfg.theme);
    drawArenaFloor(camX);

    drawPodium(state.podiumX, camX, t, state.atPodiumFront);
    for (const pot of state.pots) {
      drawFirePot(pot, camX, t);
    }

    for (const item of ringDrawList) {
      drawFireRingHalf(item.ring, item.x, item.centerY, camX, t, 'back');
    }

    drawClownOnUnicycle(clownView, camX, t, state.status);

    for (const item of ringDrawList) {
      drawFireRingHalf(item.ring, item.x, item.centerY, camX, t, 'front');
    }

    drawParticles(state.particles, camX);

    if (state.status === 'stageClear') {
      drawFireworks(state.podiumX, camX, t);
    }

    drawPopups(state.popups, camX);
    drawTopCanvasBanner();
  }

  // --- Main loop ---
  let lastTimestamp = 0;
  let accumulator = 0;
  const FIXED_DT = 1 / 60;

  function frame(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const elapsed = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;
    accumulator += elapsed;

    let hudDirty = false;
    while (accumulator >= FIXED_DT) {
      const pointer = getPointerControls();
      const input = {
        left: keyState.left || pointer.left,
        right: keyState.right || pointer.right,
        jumpPressed: queuedJump,
        jumpHeld: keyState.jumpHeld || pointer.jumpHeld,
      };
      queuedJump = false;

      const prevStatus = state.status;
      const prevScore = state.score;
      const prevLives = state.lives;
      const prevStage = state.stage;
      const prevSec = Math.ceil(state.timeLeft);
      const prevMeters = getRemainingMeters(state);

      prevState = state;
      state = stepGame(state, input, FIXED_DT);

      if (stageBannerTimer > 0) {
        stageBannerTimer = Math.max(0, stageBannerTimer - FIXED_DT);
      }

      if (state.stage !== prevStage) {
        selectedStage = Math.min(STAGES.length, state.stage);
        stageBannerTimer = 1.8;
        renderStagePicker();
      }

      if (state.score > bestScore) {
        saveBest(state.score);
        hudDirty = true;
      }

      for (const ev of state.events) {
        if (ev.type === 'stageClear') {
          markStageCleared(ev.stage);
        }
        playSound(ev);
      }

      if (
        state.status !== prevStatus ||
        state.score !== prevScore ||
        state.lives !== prevLives ||
        state.stage !== prevStage ||
        Math.ceil(state.timeLeft) !== prevSec ||
        getRemainingMeters(state) !== prevMeters
      ) {
        hudDirty = true;
      }

      accumulator -= FIXED_DT;
    }

    if (hudDirty) {
      updateHud();
    }

    render(accumulator / FIXED_DT);
    requestAnimationFrame(frame);
  }

  window.addEventListener('guardian:pause', () => {
    keyState.left = false;
    keyState.right = false;
    keyState.jumpHeld = false;
    activePointers.clear();
    updatePadVisuals();
    if (state.status === 'playing') {
      state = togglePause(state);
      prevState = state;
      updateHud();
    }
  });

  reportCircusProgress();
  renderStagePicker();
  updateHud();
  render(1);
  requestAnimationFrame(frame);
})();
