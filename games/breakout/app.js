/* global BreakoutCore */
(function () {
  const {
    VIEW_W,
    VIEW_H,
    PADDLE_Y,
    PADDLE_H,
    LEVELS,
    createGame,
    step,
    starsFor,
  } = BreakoutCore;

  const PREFS_KEY = "mini-games:breakout:prefs:v1";
  const STARS_KEY = "mini-games:breakout:stars:v1";
  const SCALE = 2;
  const FIXED_DT = 1 / 120;
  const ROW_COLORS = ["#38bdf8", "#34d399", "#fbbf24", "#a78bfa", "#fb7185"];

  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const ruleEl = document.getElementById("rule");
  const levelsEl = document.getElementById("levels");
  const scoreEl = document.getElementById("score");
  const livesEl = document.getElementById("lives");
  const statusEl = document.getElementById("status");
  const angleEl = document.getElementById("angle");
  const startEl = document.getElementById("start");
  const leftEl = document.getElementById("left");
  const rightEl = document.getElementById("right");
  const resetEl = document.getElementById("reset");
  const nextEl = document.getElementById("next");
  const soundEl = document.getElementById("sound");
  const coachEl = document.getElementById("coach");

  canvas.width = VIEW_W * SCALE;
  canvas.height = VIEW_H * SCALE;
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);

  function readJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage errors
    }
  }

  const savedPrefs = readJson(PREFS_KEY, {});
  const savedStarsRaw = readJson(STARS_KEY, []);
  const stars = LEVELS.map((_, i) => {
    const val = Array.isArray(savedStarsRaw) ? Number(savedStarsRaw[i]) : 0;
    return Number.isFinite(val) ? Math.max(0, Math.min(3, Math.floor(val))) : 0;
  });

  let muted = Boolean(savedPrefs.muted);
  let levelIndex =
    Number.isInteger(savedPrefs.levelIndex) &&
    savedPrefs.levelIndex >= 0 &&
    savedPrefs.levelIndex < LEVELS.length &&
    isUnlocked(savedPrefs.levelIndex)
      ? savedPrefs.levelIndex
      : 0;

  let audioCtx = null;
  function beep(freq, dur = 0.08, type = "square", vol = 0.05) {
    if (muted) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      const t = audioCtx.currentTime;
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(audioCtx.destination);
      o.start(t);
      o.stop(t + dur);
    } catch {
      // ignore audio errors
    }
  }

  function playDouble(f1, f2) {
    beep(f1, 0.07, "square", 0.05);
    setTimeout(() => beep(f2, 0.09, "square", 0.05), 60);
  }

  function playWin() {
    beep(523, 0.1, "triangle", 0.06);
    setTimeout(() => beep(659, 0.1, "triangle", 0.06), 90);
    setTimeout(() => beep(784, 0.16, "triangle", 0.07), 180);
  }

  function isUnlocked(idx) {
    return idx === 0 || stars[idx - 1] > 0;
  }

  function savePrefs() {
    writeJson(PREFS_KEY, { levelIndex, muted });
  }

  let state = createGame({ levelIndex });
  let running = true;
  let paused = false;
  let guardianPaused = false;
  let launchQueued = false;
  let coachText = "";
  let lastAngleTipAt = 0;

  const keys = { left: false, right: false };
  const btnHeld = { left: false, right: false };
  let activePointerId = null;
  let pointerTargetX = null;

  function renderLevels() {
    levelsEl.innerHTML = "";
    LEVELS.forEach((lv, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-btn";
      const unlocked = isUnlocked(idx);
      btn.disabled = !unlocked;
      btn.setAttribute("aria-pressed", String(idx === levelIndex));
      const s = stars[idx];
      const badge = unlocked ? "★".repeat(s) + "☆".repeat(3 - s) : "🔒";
      btn.innerHTML = `<span>第${lv.id}关</span><small>${badge}</small>`;
      btn.addEventListener("click", () => {
        if (!unlocked) return;
        loadLevel(idx);
      });
      levelsEl.appendChild(btn);
    });
  }

  function renderHud() {
    const lv = state.level;
    ruleEl.textContent = `第 ${lv.id} 关 · ${lv.ruleText}`;
    scoreEl.textContent = String(state.score);
    livesEl.textContent = state.lives > 0 ? "❤️".repeat(state.lives) : "0";
    angleEl.textContent = state.lastAngle === null ? "—" : `${state.lastAngle}°`;

    if (state.phase === "won") {
      statusEl.textContent = "过关！";
    } else if (state.phase === "lost") {
      statusEl.textContent = "再试一次";
    } else if (paused) {
      statusEl.textContent = "暂停";
    } else if (state.phase === "serve") {
      statusEl.textContent = "准备";
    } else {
      statusEl.textContent = "进行中";
    }

    if (state.phase === "serve") {
      startEl.textContent = "发球";
    } else if (paused) {
      startEl.textContent = "继续";
    } else {
      startEl.textContent = "暂停";
    }
    startEl.disabled = state.phase === "won" || state.phase === "lost";
    nextEl.hidden = !(state.phase === "won" && levelIndex + 1 < LEVELS.length);
    soundEl.textContent = muted ? "🔇 声音关" : "🔊 声音开";
    coachEl.textContent = coachText;
  }

  function loadLevel(idx) {
    levelIndex = idx;
    savePrefs();
    state = createGame({ levelIndex });
    running = true;
    paused = false;
    launchQueued = false;
    coachText = "";
    renderLevels();
    renderHud();
  }

  function handleEvents(events) {
    const now = performance.now();
    for (const ev of events) {
      if (ev.type === "paddle") {
        beep(440, 0.06, "square", 0.05);
        if (now - lastAngleTipAt >= 3000) {
          lastAngleTipAt = now;
          coachText = `反弹角 ${ev.angle}°：越靠挡板边缘，角度越大`;
        }
      } else if (ev.type === "break") {
        playDouble(660, 880);
      } else if (ev.type === "wrong") {
        beep(180, 0.14, "sawtooth", 0.06);
        coachText = ev.text;
      } else if (ev.type === "lose") {
        beep(120, 0.25, "sawtooth", 0.06);
      } else if (ev.type === "win") {
        playWin();
        const earned = starsFor(state);
        if (earned > stars[levelIndex]) {
          stars[levelIndex] = earned;
          writeJson(STARS_KEY, stars);
        }
        coachText = `过关！获得 ${earned} 颗星`;
        const completed = stars.filter((s) => s > 0).length;
        const totalStars = stars.reduce((sum, s) => sum + s, 0);
        if (window.GameLibrary && typeof window.GameLibrary.report === "function") {
          window.GameLibrary.report("breakout", {
            completed,
            total: LEVELS.length,
            stars: totalStars,
          });
        }
        renderLevels();
      }
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }

  function draw() {
    ctx.fillStyle = "#0b1120";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Top rule banner
    ctx.fillStyle = "#132238";
    roundRect(10, 8, VIEW_W - 20, 36, 8);
    ctx.fillStyle = "#93c5fd";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`第 ${state.level.id} 关：${state.level.ruleText}`, VIEW_W / 2, 26, VIEW_W - 36);

    // Bricks
    for (let i = 0; i < state.bricks.length; i += 1) {
      const b = state.bricks[i];
      if (!b.alive) continue;
      const color = b.flash > 0 ? "#ef4444" : ROW_COLORS[(b.row || 0) % ROW_COLORS.length];
      ctx.fillStyle = color;
      roundRect(b.x, b.y, b.w, b.h, 5);
      ctx.fillStyle = "#0b1120";
      ctx.font = "bold 13px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(b.value), b.x + b.w / 2, b.y + b.h / 2 + 0.5);
    }

    // Paddle
    ctx.fillStyle = "#34d399";
    roundRect(state.paddle.x - state.paddle.w / 2, PADDLE_Y, state.paddle.w, PADDLE_H, 5);

    // Ball
    ctx.beginPath();
    ctx.fillStyle = "#ffffff";
    ctx.arc(state.ball.x, state.ball.y, state.ball.r, 0, Math.PI * 2);
    ctx.fill();

    // Serve prompt
    if (state.phase === "serve" && !paused) {
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      roundRect(54, 290, VIEW_W - 108, 36, 10);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("按空格 / 点「发球」开始", VIEW_W / 2, 308);
    }

    // Win / Lose overlays
    if (state.phase === "won" || state.phase === "lost") {
      ctx.fillStyle = "rgba(11, 17, 32, 0.76)";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = state.phase === "won" ? "#fde047" : "#fca5a5";
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (state.phase === "won") {
        const s = starsFor(state);
        ctx.fillText(`过关！${"★".repeat(s)}${"☆".repeat(3 - s)}`, VIEW_W / 2, VIEW_H / 2 - 14);
      } else {
        ctx.fillText("再试一次", VIEW_W / 2, VIEW_H / 2 - 14);
      }
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "14px sans-serif";
      ctx.fillText(`本关得分：${state.score}`, VIEW_W / 2, VIEW_H / 2 + 22);
    }
  }

  function triggerStartOrPause() {
    if (state.phase === "won" || state.phase === "lost") return;
    if (state.phase === "serve") {
      running = true;
      paused = false;
      launchQueued = true;
    } else {
      paused = !paused;
    }
    renderHud();
  }

  function logicalX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) * VIEW_W) / rect.width;
  }

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    activePointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    pointerTargetX = logicalX(e.clientX);
    if (state.phase === "serve" && !paused) {
      launchQueued = true;
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (activePointerId !== e.pointerId) return;
    pointerTargetX = logicalX(e.clientX);
  });

  function releaseCanvasPointer(e) {
    if (activePointerId === e.pointerId) {
      activePointerId = null;
      pointerTargetX = null;
    }
  }
  canvas.addEventListener("pointerup", releaseCanvasPointer);
  canvas.addEventListener("pointercancel", releaseCanvasPointer);

  function bindHold(el, key) {
    const down = (e) => {
      e.preventDefault();
      btnHeld[key] = true;
    };
    const up = () => {
      btnHeld[key] = false;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", up);
  }
  bindHold(leftEl, "left");
  bindHold(rightEl, "right");

  window.addEventListener("keydown", (e) => {
    if (document.querySelector("dialog[open]")) return;
    if (e.key === " ") {
      e.preventDefault();
      triggerStartOrPause();
    } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      e.preventDefault();
      keys.left = true;
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      e.preventDefault();
      keys.right = true;
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
  });

  startEl.addEventListener("click", triggerStartOrPause);
  resetEl.addEventListener("click", () => loadLevel(levelIndex));
  nextEl.addEventListener("click", () => {
    if (levelIndex + 1 < LEVELS.length) loadLevel(levelIndex + 1);
  });
  soundEl.addEventListener("click", () => {
    muted = !muted;
    savePrefs();
    renderHud();
  });

  let lastTime = performance.now();
  let accumulator = 0;

  window.addEventListener("guardian:pause", () => {
    guardianPaused = true;
  });
  window.addEventListener("guardian:resume", () => {
    guardianPaused = false;
    lastTime = performance.now();
  });

  function frame(now) {
    const elapsed = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    if (running && !paused && !guardianPaused && !document.hidden) {
      accumulator += elapsed;
      while (accumulator >= FIXED_DT) {
        const prevPhase = state.phase;
        const prevScore = state.score;
        const prevLives = state.lives;
        const prevAngle = state.lastAngle;
        const next = step(
          state,
          {
            left: keys.left || btnHeld.left,
            right: keys.right || btnHeld.right,
            targetX: pointerTargetX,
            launch: launchQueued,
          },
          FIXED_DT
        );
        launchQueued = false;
        state = next;
        if (state.events.length > 0) {
          handleEvents(state.events);
        }
        if (
          state.phase !== prevPhase ||
          state.score !== prevScore ||
          state.lives !== prevLives ||
          state.lastAngle !== prevAngle ||
          state.events.length > 0
        ) {
          renderHud();
        }
        accumulator -= FIXED_DT;
      }
    }

    draw();
    requestAnimationFrame(frame);
  }

  renderLevels();
  renderHud();
  draw();
  requestAnimationFrame(frame);
})();
