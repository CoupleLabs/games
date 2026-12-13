/* global CircusCore */
(function () {
  'use strict';

  const {
    VIEW_WIDTH,
    VIEW_HEIGHT,
    GROUND_Y,
    PIXELS_PER_METER,
    STAGE_METERS,
    START_X,
    PODIUM_HALF_WIDTH,
    PODIUM_HEIGHT,
    createGame,
    startGame,
    togglePause,
    restartGame,
    stepGame,
    getRemainingMeters,
  } = CircusCore;

  const BEST_KEY = 'mini-games:circus:best:v1';

  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const bestEl = document.getElementById('best');
  const stageEl = document.getElementById('stage');
  const distanceEl = document.getElementById('distance');
  const livesEl = document.getElementById('lives');
  const pauseBtn = document.getElementById('pause-btn');
  const restartBtn = document.getElementById('restart-btn');
  const sfxBtn = document.getElementById('sfx-btn');
  const bgmBtn = document.getElementById('bgm-btn');
  const overlayEl = document.getElementById('overlay');
  const overlayTitleEl = document.getElementById('overlay-title');
  const overlayDescEl = document.getElementById('overlay-desc');
  const overlayActionEl = document.getElementById('overlay-action');
  const padButtons = document.querySelectorAll('[data-control]');

  let bestScore = loadBest();
  let state = createGame();

  // Input tracking (keyboard + multi-touch pointer)
  const keyState = { left: false, right: false };
  const activePointers = new Map(); // pointerId -> 'left' | 'right' | 'jump'
  let queuedJump = false;

  // Retro 8-bit WebAudio engine
  let audioCtx = null;
  let sfxEnabled = true;
  let bgmEnabled = false;
  let bgmTimer = null;
  let bgmStep = 0;

  // Classic upbeat circus march notes (Hz)
  const CIRCUS_MELODY = [
    523, 659, 784, 659, 880, 784, 659, 523,
    587, 698, 880, 698, 784, 659, 587, 0,
    523, 659, 784, 880, 1046, 880, 784, 659,
    587, 784, 659, 587, 523, 0, 523, 0,
  ];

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
    gain.gain.setValueAtTime(volume || 0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  function playSound(eventType) {
    if (!sfxEnabled) return;
    switch (eventType) {
      case 'jump':
        playTone(250, 0.14, 'square', 0.07, 0, 620);
        break;
      case 'clearRing':
        playTone(659, 0.08, 'square', 0.07, 0);
        playTone(880, 0.12, 'square', 0.07, 0.07);
        break;
      case 'bonus':
        playTone(784, 0.07, 'square', 0.07, 0);
        playTone(988, 0.07, 'square', 0.07, 0.06);
        playTone(1175, 0.08, 'square', 0.07, 0.12);
        playTone(1568, 0.14, 'square', 0.08, 0.18);
        break;
      case 'clearPot':
        playTone(587, 0.07, 'triangle', 0.08, 0);
        playTone(784, 0.09, 'square', 0.06, 0.06);
        break;
      case 'hurt':
        playTone(320, 0.18, 'sawtooth', 0.09, 0, 95);
        playTone(150, 0.2, 'square', 0.07, 0.12, 70);
        break;
      case 'stageClear':
        playTone(523, 0.1, 'square', 0.08, 0);
        playTone(659, 0.1, 'square', 0.08, 0.1);
        playTone(784, 0.1, 'square', 0.08, 0.2);
        playTone(1046, 0.28, 'square', 0.09, 0.3);
        break;
      case 'gameOver':
        playTone(440, 0.14, 'square', 0.07, 0);
        playTone(392, 0.14, 'square', 0.07, 0.15);
        playTone(349, 0.16, 'square', 0.07, 0.3);
        playTone(262, 0.35, 'square', 0.08, 0.48);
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
        playTone(note, 0.11, 'triangle', 0.045, 0);
      }
    }, 155);
  }

  function getPointerDirection() {
    let left = false;
    let right = false;
    for (const control of activePointers.values()) {
      if (control === 'left') left = true;
      if (control === 'right') right = true;
    }
    return { left, right };
  }

  function updatePadVisuals() {
    const pointerDirs = getPointerDirection();
    const jumpDown = [...activePointers.values()].includes('jump');
    for (const btn of padButtons) {
      const control = btn.dataset.control;
      const active =
        (control === 'left' && (keyState.left || pointerDirs.left)) ||
        (control === 'right' && (keyState.right || pointerDirs.right)) ||
        (control === 'jump' && jumpDown);
      btn.classList.toggle('pressed', active);
    }
  }

  function triggerJump() {
    ensureAudio();
    if (state.status === 'ready') {
      state = startGame(state);
    } else if (state.status === 'gameOver') {
      state = restartGame();
      return;
    }
    queuedJump = true;
  }

  function handleStartOrPause() {
    ensureAudio();
    if (state.status === 'ready' || state.status === 'gameOver') {
      state = startGame(state);
    } else if (state.status === 'playing' || state.status === 'paused') {
      state = togglePause(state);
    }
    updateHud();
  }

  function handleRestart() {
    ensureAudio();
    state = restartGame();
    queuedJump = false;
    updateHud();
  }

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
    if (key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'W' || key === 'z' || key === 'Z') {
      event.preventDefault();
      if (!event.repeat) {
        triggerJump();
      }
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
    }
  });

  window.addEventListener('blur', () => {
    keyState.left = false;
    keyState.right = false;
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
    ensureAudio();
    if (state.status === 'paused') {
      state = togglePause(state);
    } else if (state.status === 'gameOver') {
      state = restartGame();
    } else {
      state = startGame(state);
    }
    updateHud();
  });

  sfxBtn.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    sfxBtn.setAttribute('aria-pressed', String(sfxEnabled));
    sfxBtn.textContent = sfxEnabled ? '音效: 开' : '音效: 关';
    if (sfxEnabled) playSound('clearPot');
  });

  bgmBtn.addEventListener('click', () => {
    bgmEnabled = !bgmEnabled;
    ensureAudio();
    bgmBtn.setAttribute('aria-pressed', String(bgmEnabled));
    bgmBtn.textContent = bgmEnabled ? '音乐: 开' : '音乐: 关';
    syncBgm();
  });

  // --- HUD ---
  function updateHud() {
    scoreEl.textContent = String(state.score);
    bestEl.textContent = String(bestScore);
    stageEl.textContent = `第 ${state.stage} 关`;
    distanceEl.textContent = `${getRemainingMeters(state)}m`;
    livesEl.textContent = state.lives > 0 ? '♥'.repeat(state.lives) : '—';

    if (state.status === 'ready') {
      pauseBtn.textContent = '开始';
      overlayEl.hidden = false;
      overlayTitleEl.textContent = '小丑独轮车跳火圈';
      overlayDescEl.textContent = '左右来回骑行，起跳钻过燃烧的火圈！穿小火圈可拿额外高分，跳过火盆冲上终点领奖台。';
      overlayActionEl.textContent = '开始表演';
    } else if (state.status === 'paused') {
      pauseBtn.textContent = '继续';
      overlayEl.hidden = false;
      overlayTitleEl.textContent = '表演暂停';
      overlayDescEl.textContent = `当前第 ${state.stage} 关 · 得分 ${state.score} · 已钻过 ${state.ringsCleared} 个火圈`;
      overlayActionEl.textContent = '继续游戏';
    } else if (state.status === 'gameOver') {
      pauseBtn.textContent = '重开';
      overlayEl.hidden = false;
      overlayTitleEl.textContent = `演出结束 · ${state.score} 分`;
      overlayDescEl.textContent = `到达第 ${state.stage} 关，成功钻过 ${state.ringsCleared} 个火圈（历史最高 ${bestScore} 分）。`;
      overlayActionEl.textContent = '再来一局';
    } else {
      pauseBtn.textContent = '暂停';
      overlayEl.hidden = true;
    }
  }

  // --- Retro 8-bit Canvas Renderer ---
  function drawSkyAndFairground(camX, t) {
    // Twilight carnival night sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    skyGrad.addColorStop(0, '#141738');
    skyGrad.addColorStop(0.55, '#25265c');
    skyGrad.addColorStop(1, '#3b2459');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y);

    // Subtle sweeping spotlights
    ctx.save();
    ctx.globalAlpha = 0.09;
    const beamOffset1 = Math.sin(t * 0.9) * 70;
    const beamOffset2 = Math.cos(t * 0.7) * 80;
    ctx.fillStyle = '#ffe58f';
    ctx.beginPath();
    ctx.moveTo(90, GROUND_Y);
    ctx.lineTo(140 + beamOffset1, 20);
    ctx.lineTo(200 + beamOffset1, 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#6ce5ff';
    ctx.beginPath();
    ctx.moveTo(390, GROUND_Y);
    ctx.lineTo(310 + beamOffset2, 20);
    ctx.lineTo(370 + beamOffset2, 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Distant amusement park Ferris wheel (parallax)
    const wheelX = 360 - ((camX * 0.12) % 540);
    for (const offset of [0, 540]) {
      const fx = wheelX + offset;
      const fy = 98;
      const r = 44;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 210, 125, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i += 1) {
        const angle = t * 0.35 + (i * Math.PI) / 4;
        const gx = fx + Math.cos(angle) * r;
        const gy = fy + Math.sin(angle) * r;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(gx, gy);
        ctx.stroke();
        ctx.fillStyle = i % 2 === 0 ? '#ff7066' : '#ffd166';
        ctx.fillRect(Math.round(gx - 3), Math.round(gy - 2), 6, 5);
      }
      // Ferris wheel support legs
      ctx.strokeStyle = 'rgba(255, 210, 125, 0.25)';
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx - 26, 152);
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + 26, 152);
      ctx.stroke();
      ctx.restore();
    }

    // Classic striped circus tent awning at top
    const stripeW = 24;
    const awningOffset = -(Math.floor(camX * 0.35) % (stripeW * 2));
    for (let x = awningOffset - stripeW * 2; x < VIEW_WIDTH + stripeW * 2; x += stripeW) {
      const isRed = Math.floor((x - awningOffset) / stripeW) % 2 === 0;
      ctx.fillStyle = isRed ? '#d92b3a' : '#fff3d6';
      ctx.fillRect(x, 0, stripeW, 24);
      // Scalloped edge
      ctx.beginPath();
      ctx.arc(x + stripeW / 2, 24, stripeW / 2, 0, Math.PI);
      ctx.fill();
    }

    // Festive swaying triangular bunting flags
    const flagColors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#ff924c'];
    const flagSpan = 26;
    const flagScroll = -(Math.floor(camX * 0.5) % (flagSpan * flagColors.length));
    for (let i = -2; i < Math.ceil(VIEW_WIDTH / flagSpan) + 6; i += 1) {
      const x = flagScroll + i * flagSpan;
      const sway = Math.sin(t * 3 + i * 0.6) * 2;
      ctx.fillStyle = flagColors[((i % flagColors.length) + flagColors.length) % flagColors.length];
      ctx.beginPath();
      ctx.moveTo(x, 34);
      ctx.lineTo(x + flagSpan - 4, 34);
      ctx.lineTo(x + (flagSpan - 4) / 2 + sway, 48);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawBleachersAndAudience(camX, t, cheering) {
    // Arena upper back wall & bleachers
    ctx.fillStyle = '#1f2847';
    ctx.fillRect(0, 128, VIEW_WIDTH, 62);

    // Bleacher horizontal rows
    for (let row = 0; row < 3; row += 1) {
      const y = 142 + row * 16;
      ctx.fillStyle = row % 2 === 0 ? '#2b3860' : '#242f52';
      ctx.fillRect(0, y, VIEW_WIDTH, 14);
    }

    // Pixel spectators in the stands
    const seatW = 18;
    const startIdx = Math.floor((camX * 0.65) / seatW) - 1;
    const shirtPalette = ['#ff595e', '#ffd166', '#4cc9f0', '#80ed99', '#ff9f1c', '#f15bb5'];
    for (let row = 0; row < 3; row += 1) {
      const baseY = 140 + row * 16;
      for (let i = startIdx; i < startIdx + Math.ceil(VIEW_WIDTH / seatW) + 3; i += 1) {
        const hash = Math.abs((i * 37 + row * 17) % 13);
        if (hash === 0) continue; // occasional empty seat
        const sx = Math.round(i * seatW - camX * 0.65 + (row % 2) * 8);
        const hop = cheering
          ? Math.abs(Math.sin(t * 14 + i + row)) * 5
          : Math.sin(t * 2.5 + i * 1.3 + row) > 0.85
            ? 2
            : 0;
        const sy = Math.round(baseY - hop);
        // Head
        ctx.fillStyle = '#f8cfa6';
        ctx.fillRect(sx + 4, sy, 6, 6);
        // Shirt
        ctx.fillStyle = shirtPalette[(Math.abs(i + row * 2)) % shirtPalette.length];
        ctx.fillRect(sx + 2, sy + 6, 10, 8);
        // Raised arms when cheering
        if (cheering) {
          ctx.fillStyle = '#f8cfa6';
          ctx.fillRect(sx, sy + 2, 2, 5);
          ctx.fillRect(sx + 12, sy + 2, 2, 5);
        }
      }
    }

    // Circus ring barrier wall with red & gold trim
    ctx.fillStyle = '#b91c2e';
    ctx.fillRect(0, 190, VIEW_WIDTH, 58);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(0, 190, VIEW_WIDTH, 4);
    ctx.fillStyle = '#7f1120';
    ctx.fillRect(0, 240, VIEW_WIDTH, 8);

    // Classic distance markers every 10 meters (100M -> 0M)
    for (let meter = 0; meter <= STAGE_METERS; meter += 10) {
      const worldX = START_X + meter * PIXELS_PER_METER;
      const sx = Math.round(worldX - camX);
      if (sx < -40 || sx > VIEW_WIDTH + 40) continue;
      const remaining = STAGE_METERS - meter;
      const label = remaining === 0 ? 'GOAL' : `${remaining}M`;

      ctx.fillStyle = '#fff5d6';
      ctx.fillRect(sx - 20, 202, 40, 18);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.strokeRect(sx - 20, 202, 40, 18);

      ctx.fillStyle = remaining === 0 ? '#c9182b' : '#1b1b3a';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, sx, 211);
    }
  }

  function drawArenaFloor(camX) {
    // Rich circus sawdust & crimson track floor
    ctx.fillStyle = '#2d9352';
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);

    ctx.fillStyle = '#d97736';
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 32);

    ctx.fillStyle = '#f2a65a';
    ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 4);

    // Scrolling dashed track marks so motion forward/backward is crystal clear
    const dashStep = 36;
    const offset = -(Math.floor(camX) % dashStep);
    ctx.fillStyle = '#b85a20';
    for (let x = offset - dashStep; x < VIEW_WIDTH + dashStep; x += dashStep) {
      ctx.fillRect(x, GROUND_Y + 14, 18, 4);
    }
  }

  function drawFirePot(pot, camX, t) {
    const sx = Math.round(pot.x - camX);
    if (sx < -30 || sx > VIEW_WIDTH + 30) return;

    const baseY = GROUND_Y;
    // Pot shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(sx - 13, baseY + 1, 26, 4);

    // Cauldron body
    ctx.fillStyle = '#252638';
    ctx.fillRect(sx - 11, baseY - 12, 22, 12);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(sx - 13, baseY - 14, 26, 3);
    ctx.fillStyle = '#ff6b35';
    ctx.fillRect(sx - 9, baseY - 8, 18, 2);

    // Flickering pixel flames
    const flicker = Math.sin(t * 22 + pot.id) * 3;
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.moveTo(sx - 11, baseY - 14);
    ctx.lineTo(sx - 5, baseY - 26 - flicker);
    ctx.lineTo(sx, baseY - 19);
    ctx.lineTo(sx + 5, baseY - 29 + flicker);
    ctx.lineTo(sx + 11, baseY - 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ff9800';
    ctx.beginPath();
    ctx.moveTo(sx - 8, baseY - 14);
    ctx.lineTo(sx, baseY - 26 - flicker * 0.7);
    ctx.lineTo(sx + 8, baseY - 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff176';
    ctx.fillRect(sx - 4, baseY - 19, 8, 5);
  }

  function drawPodium(podiumX, camX, t, showHint) {
    const sx = Math.round(podiumX - camX);
    if (sx < -60 || sx > VIEW_WIDTH + 60) return;

    const topY = GROUND_Y - PODIUM_HEIGHT;
    const width = PODIUM_HALF_WIDTH * 2;

    // Podium base with classic red & white circus stripes
    ctx.fillStyle = '#d92b3a';
    ctx.fillRect(sx - PODIUM_HALF_WIDTH, topY, width, PODIUM_HEIGHT);
    ctx.fillStyle = '#fff5d6';
    for (let x = -PODIUM_HALF_WIDTH + 6; x < PODIUM_HALF_WIDTH - 4; x += 14) {
      ctx.fillRect(sx + x, topY + 4, 6, PODIUM_HEIGHT - 4);
    }
    // Golden top cap
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(sx - PODIUM_HALF_WIDTH - 3, topY - 2, width + 6, 5);

    // Small flag on back right of podium
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(sx + PODIUM_HALF_WIDTH - 4, topY - 34, 3, 34);
    ctx.fillStyle = '#53e9ac';
    ctx.beginPath();
    ctx.moveTo(sx + PODIUM_HALF_WIDTH - 1, topY - 34);
    ctx.lineTo(sx + PODIUM_HALF_WIDTH + 18, topY - 27 + Math.sin(t * 7) * 2);
    ctx.lineTo(sx + PODIUM_HALF_WIDTH - 1, topY - 20);
    ctx.closePath();
    ctx.fill();

    if (showHint) {
      const bounce = Math.round(Math.sin(t * 9) * 3);
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('跳上领奖台!', sx, topY - 42 + bounce);
    }
  }

  function drawFireRingHalf(ring, camX, t, half) {
    const sx = Math.round(ring.x - camX);
    if (sx < -50 || sx > VIEW_WIDTH + 50) return;

    const cy = Math.round(GROUND_Y - ring.centerY);
    const rx = ring.radiusX;
    const ry = ring.radiusY;

    // Back half = right side (-PI/2 to PI/2), Front half = left side (PI/2 to 3PI/2)
    const startAngle = half === 'back' ? -Math.PI / 2 : Math.PI / 2;
    const endAngle = half === 'back' ? Math.PI / 2 : (Math.PI * 3) / 2;

    // Outer crimson fire aura
    ctx.save();
    ctx.strokeStyle = '#d92626';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(sx, cy, rx, ry, 0, startAngle, endAngle);
    ctx.stroke();

    // Mid orange flame ring
    ctx.strokeStyle = '#ff8c1a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(sx, cy, rx, ry, 0, startAngle, endAngle);
    ctx.stroke();

    // Inner bright yellow fire core
    ctx.strokeStyle = '#fff275';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(sx, cy, rx, ry, 0, startAngle, endAngle);
    ctx.stroke();

    // Animated flame tongues along the arc
    const tongueCount = ring.kind === 'small' ? 7 : 9;
    for (let i = 0; i <= tongueCount; i += 1) {
      const frac = i / tongueCount;
      const angle = startAngle + frac * Math.PI;
      const px = sx + Math.cos(angle) * rx;
      const py = cy + Math.sin(angle) * ry;
      const wave = Math.sin(t * 20 + i * 2.1 + ring.id) * 3.5;
      const flameH = 5 + Math.abs(wave);

      ctx.fillStyle = i % 2 === 0 ? '#ff5722' : '#ffca28';
      ctx.fillRect(Math.round(px - 2), Math.round(py - flameH), 4, Math.round(flameH + 2));
    }

    // Dangling gold coin pouch inside small bonus rings (drawn on back half so clown overlaps it nicely)
    if (half === 'back' && ring.hasBonus && !ring.bonusCollected) {
      const swing = Math.sin(t * 8 + ring.id) * 2;
      const bx = Math.round(sx + swing);
      const by = Math.round(cy - ry + 14);
      ctx.fillStyle = '#ffe082';
      ctx.fillRect(bx - 1, cy - ry + 4, 2, 10);
      ctx.fillStyle = '#ffb703';
      ctx.fillRect(bx - 6, by, 12, 11);
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(bx - 2, by + 3, 4, 5);
    }

    // Chain holding the fire ring from top of circus tent
    if (half === 'back') {
      ctx.strokeStyle = 'rgba(220, 225, 240, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx, 24);
      ctx.lineTo(sx, cy - ry - 4);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawClownOnUnicycle(clown, camX, t, status) {
    // Invulnerability blink
    if (clown.invulnerable > 0 && Math.floor(t * 16) % 2 === 0) {
      return;
    }

    const sx = Math.round(clown.x - camX);
    const groundOffset = clown.y;
    const baseY = Math.round(GROUND_Y - groundOffset);

    // Shadow on the circus floor (shrinks when jumping higher)
    const shadowScale = Math.max(0.35, 1 - groundOffset / 140);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(sx, GROUND_Y + 2, 14 * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(sx, baseY);

    // Slight comedic tilt when riding or jumping
    const tilt =
      status === 'hurt'
        ? Math.sin(t * 36) * 0.22
        : !clown.grounded
          ? clown.facing * 0.08
          : (clown.vx / 160) * 0.07;
    ctx.rotate(tilt);

    // --- Unicycle ---
    const wheelR = 10;
    const wheelCy = -wheelR;

    // Tire
    ctx.strokeStyle = '#181824';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, wheelCy, wheelR, 0, Math.PI * 2);
    ctx.stroke();

    // Rim
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, wheelCy, wheelR - 2, 0, Math.PI * 2);
    ctx.stroke();

    // Spinning spokes
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 4; i += 1) {
      const a = clown.wheelAngle + (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (wheelR - 2), wheelCy + Math.sin(a) * (wheelR - 2));
      ctx.lineTo(-Math.cos(a) * (wheelR - 2), wheelCy - Math.sin(a) * (wheelR - 2));
      ctx.stroke();
    }

    // Center hub
    ctx.fillStyle = '#e53935';
    ctx.fillRect(-2, wheelCy - 2, 4, 4);

    // Seat post & fork
    ctx.fillStyle = '#d1d5db';
    ctx.fillRect(-1.5, -24, 3, 14);

    // Saddle
    ctx.fillStyle = '#e53935';
    ctx.fillRect(-6, -26, 12, 4);

    // Pedals & clown's feet pumping with wheel angle
    const pedalX = Math.cos(clown.wheelAngle) * 5;
    const pedalY = Math.sin(clown.wheelAngle) * 5;

    // Legs (striped clown pants)
    ctx.strokeStyle = '#00b4d8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-2, -25);
    ctx.lineTo(pedalX, wheelCy + pedalY);
    ctx.moveTo(2, -25);
    ctx.lineTo(-pedalX, wheelCy - pedalY);
    ctx.stroke();

    // Big red clown shoes
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(Math.round(pedalX - 4), Math.round(wheelCy + pedalY - 2), 8, 4);
    ctx.fillRect(Math.round(-pedalX - 4), Math.round(wheelCy - pedalY - 2), 8, 4);

    // --- Clown Body ---
    // Torso (bright carnival blue/cyan suit with yellow polka dots)
    ctx.fillStyle = '#00b4d8';
    ctx.fillRect(-7, -42, 14, 17);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-4, -39, 3, 3);
    ctx.fillRect(2, -34, 3, 3);
    ctx.fillRect(-3, -30, 3, 3);

    // White ruffled collar
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-8, -43, 16, 3);

    // Expressive balancing arms
    const armWave =
      status === 'stageClear'
        ? -12
        : !clown.grounded
          ? -8
          : Math.sin(t * 8) * 3;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-7, -39);
    ctx.lineTo(-14, -36 + armWave);
    ctx.moveTo(7, -39);
    ctx.lineTo(14, -36 - armWave * (status === 'stageClear' || !clown.grounded ? -1 : 1));
    ctx.stroke();

    // White gloves
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-16, Math.round(-38 + armWave), 4, 4);
    ctx.fillRect(12, Math.round(-38 + (status === 'stageClear' || !clown.grounded ? armWave : -armWave)), 4, 4);

    // --- Clown Head ---
    // Curly red afro hair tufts on both sides
    ctx.fillStyle = '#ef233c';
    ctx.fillRect(-10, -54, 5, 8);
    ctx.fillRect(5, -54, 5, 8);
    ctx.fillRect(-7, -56, 14, 4);

    // White clown makeup face
    ctx.fillStyle = '#fff8ee';
    ctx.fillRect(-6, -54, 12, 11);

    // Tiny tilted circus party hat
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(-4, -55);
    ctx.lineTo(4, -55);
    ctx.lineTo(1, -63);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(-1, -65, 3, 3);

    // Eyes & red nose facing direction
    const faceShift = clown.facing >= 0 ? 1 : -1;
    ctx.fillStyle = '#111827';
    if (status === 'hurt') {
      ctx.fillRect(-4 + faceShift, -51, 3, 2);
      ctx.fillRect(1 + faceShift, -51, 3, 2);
    } else {
      ctx.fillRect(-3 + faceShift, -52, 2, 3);
      ctx.fillRect(2 + faceShift, -52, 2, 3);
    }

    // Iconic red clown nose
    ctx.fillStyle = '#ff2a2a';
    ctx.fillRect(-1 + faceShift * 2, -49, 4, 3);

    // Smile / O-mouth when jumping
    ctx.fillStyle = '#d92626';
    if (!clown.grounded || status === 'stageClear') {
      ctx.fillRect(-1 + faceShift, -45, 3, 2);
    } else {
      ctx.fillRect(-3 + faceShift, -45, 6, 1.5);
    }

    ctx.restore();
  }

  function drawFireworks(podiumX, camX, t) {
    const sx = Math.round(podiumX - camX);
    const colors = ['#ffd166', '#ff595e', '#53e9ac', '#4cc9f0'];
    for (let burst = 0; burst < 3; burst += 1) {
      const bx = sx + (burst - 1) * 62;
      const by = 78 + (burst % 2) * 26;
      const phase = ((t * 1.8 + burst * 0.37) % 1);
      const radius = 8 + phase * 34;
      ctx.fillStyle = colors[burst % colors.length];
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        const px = bx + Math.cos(a) * radius;
        const py = by + Math.sin(a) * radius;
        ctx.fillRect(Math.round(px - 2), Math.round(py - 2), 4, 4);
      }
    }
  }

  function drawPopups(popups, camX) {
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const popup of popups) {
      const sx = Math.round(popup.x - camX);
      const sy = Math.round(GROUND_Y - popup.y);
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
      ctx.fillStyle = 'rgba(12, 16, 36, 0.78)';
      ctx.fillRect(VIEW_WIDTH / 2 - 124, 54, 248, 44);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.strokeRect(VIEW_WIDTH / 2 - 124, 54, 248, 44);
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`第 ${state.stage} 关通过! 准备下一关…`, VIEW_WIDTH / 2, 76);
    }
  }

  function render() {
    const camX = state.cameraX;
    const t = state.time;
    const cheering = state.status === 'stageClear' || state.popups.some((p) => p.tone !== 'danger');

    drawSkyAndFairground(camX, t);
    drawBleachersAndAudience(camX, t, cheering);
    drawArenaFloor(camX);

    // Podium & fire pots
    drawPodium(state.podiumX, camX, t, state.atPodiumFront);
    for (const pot of state.pots) {
      drawFirePot(pot, camX, t);
    }

    // Back halves of fire rings (behind the clown)
    for (const ring of state.rings) {
      drawFireRingHalf(ring, camX, t, 'back');
    }

    // Clown on unicycle
    drawClownOnUnicycle(state.clown, camX, t, state.status);

    // Front halves of fire rings (in front of the clown for authentic 3D pass-through)
    for (const ring of state.rings) {
      drawFireRingHalf(ring, camX, t, 'front');
    }

    if (state.status === 'stageClear') {
      drawFireworks(state.podiumX, camX, t);
    }

    drawPopups(state.popups, camX);
    drawTopCanvasBanner();
  }

  // --- Main Loop ---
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
      const pointerDirs = getPointerDirection();
      const input = {
        left: keyState.left || pointerDirs.left,
        right: keyState.right || pointerDirs.right,
        jumpPressed: queuedJump,
      };
      queuedJump = false;

      const prevStatus = state.status;
      const prevScore = state.score;
      const prevLives = state.lives;
      const prevStage = state.stage;
      const prevMeters = getRemainingMeters(state);

      state = stepGame(state, input, FIXED_DT);

      if (state.score > bestScore) {
        saveBest(state.score);
        hudDirty = true;
      }

      for (const ev of state.events) {
        playSound(ev.type);
      }

      if (
        state.status !== prevStatus ||
        state.score !== prevScore ||
        state.lives !== prevLives ||
        state.stage !== prevStage ||
        getRemainingMeters(state) !== prevMeters
      ) {
        hudDirty = true;
      }

      accumulator -= FIXED_DT;
    }

    if (hudDirty) {
      updateHud();
    }

    render();
    requestAnimationFrame(frame);
  }

  updateHud();
  render();
  requestAnimationFrame(frame);
})();
