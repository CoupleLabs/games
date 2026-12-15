/* global PongCore */
(function () {
  const {
    VIEW_W,
    VIEW_H,
    PADDLE_W,
    LEFT_FACE,
    RIGHT_FACE,
    LEVELS,
    createGame,
    step,
    predictPath,
  } = PongCore;

  const PREFS_KEY = "mini-games:pong:prefs:v1";
  const WINS_KEY = "mini-games:pong:ai-wins:v1";
  const LEVEL_KEYS = Object.keys(LEVELS);
  const LEVEL_NAMES = { easy: "轻松", normal: "标准", hard: "高手" };
  const SCALE = 2;
  const FIXED_DT = 1 / 120;

  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const levelRow = document.getElementById("level-row");
  const scoreLeftEl = document.getElementById("score-left");
  const scoreRightEl = document.getElementById("score-right");
  const rightLabelEl = document.getElementById("right-label");
  const statusEl = document.getElementById("status");
  const angleEl = document.getElementById("angle");
  const startEl = document.getElementById("start");
  const upEl = document.getElementById("up");
  const downEl = document.getElementById("down");
  const resetEl = document.getElementById("reset");
  const soundEl = document.getElementById("sound");
  const trophiesEl = document.getElementById("trophies");
  const coachEl = document.getElementById("coach");
  const modeBtns = Array.from(document.querySelectorAll("[data-mode]"));
  const levelBtns = Array.from(document.querySelectorAll("[data-level]"));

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
  let mode = savedPrefs.mode === "duo" ? "duo" : "ai";
  let level = LEVEL_KEYS.includes(savedPrefs.level) ? savedPrefs.level : "easy";
  let muted = Boolean(savedPrefs.muted);
  let wins = (Array.isArray(readJson(WINS_KEY, [])) ? readJson(WINS_KEY, []) : []).filter((l) =>
    LEVEL_KEYS.includes(l)
  );
  wins = Array.from(new Set(wins));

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

  function savePrefs() {
    writeJson(PREFS_KEY, { mode, level, muted });
  }

  let state = createGame({ mode, level });
  let running = false;
  let paused = false;
  let guardianPaused = false;
  let coachText = "";
  let guideTimer = 0;
  let guidePoints = [];
  let guideAngle = 0;
  let guideSide = "left";
  let wallHintShownThisRally = false;

  const keys = { w: false, s: false, up: false, down: false };
  const btnHeld = { up: false, down: false };
  const pointerSide = new Map();
  let leftTarget = null;
  let rightTarget = null;

  function renderTrophies() {
    const parts = LEVEL_KEYS.map((lv) => `${LEVEL_NAMES[lv]} ${wins.includes(lv) ? "⭐" : "☆"}`);
    trophiesEl.textContent = `打败电脑：${parts.join(" ")}`;
  }

  function renderHud() {
    for (const btn of modeBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode));
    }
    for (const btn of levelBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.level === level));
    }
    levelRow.hidden = mode !== "ai";
    rightLabelEl.textContent = mode === "ai" ? "电脑" : "右方";
    scoreLeftEl.textContent = String(state.scoreL);
    scoreRightEl.textContent = String(state.scoreR);
    angleEl.textContent = state.lastAngle === null ? "—" : `${state.lastAngle}°`;

    if (state.phase === "won") {
      if (mode === "ai") {
        statusEl.textContent = state.winner === "left" ? "你赢了！" : "电脑赢了";
      } else {
        statusEl.textContent = state.winner === "left" ? "左方获胜" : "右方获胜";
      }
    } else if (!running) {
      statusEl.textContent = "准备";
    } else if (paused) {
      statusEl.textContent = "暂停";
    } else {
      statusEl.textContent = "进行中";
    }

    startEl.textContent = !running ? "开始" : paused ? "继续" : "暂停";
    startEl.disabled = state.phase === "won";
    soundEl.textContent = muted ? "🔇 声音关" : "🔊 声音开";
    coachEl.textContent = coachText;
    renderTrophies();
  }

  function resetMatch(autoStart = false) {
    state = createGame({ mode, level });
    running = autoStart;
    paused = false;
    coachText = mode === "duo" ? "双人模式：左方 W/S，右方 ↑/↓（或分屏拖动）" : "";
    guideTimer = 0;
    guidePoints = [];
    wallHintShownThisRally = false;
    renderHud();
  }

  function handleEvents(events) {
    for (const ev of events) {
      if (ev.type === "paddle") {
        beep(440, 0.06, "square", 0.05);
        guideTimer = 0.7;
        guidePoints = predictPath(state.ball, 1);
        guideAngle = ev.angle;
        guideSide = ev.side;
      } else if (ev.type === "wall") {
        beep(320, 0.04, "triangle", 0.04);
        if (!wallHintShownThisRally) {
          wallHintShownThisRally = true;
          coachText = "撞墙：入射角 = 反射角";
        }
      } else if (ev.type === "point") {
        wallHintShownThisRally = false;
        guideTimer = 0;
        if (ev.side === "left") {
          playDouble(660, 880);
        } else {
          beep(180, 0.14, "sawtooth", 0.05);
        }
      } else if (ev.type === "win") {
        if (mode === "ai" && ev.winner === "left") {
          playWin();
          if (!wins.includes(level)) {
            wins = wins.concat(level);
            writeJson(WINS_KEY, wins);
          }
          coachText = `🎉 你打败了「${LEVEL_NAMES[level]}」电脑！`;
          if (window.GameLibrary && typeof window.GameLibrary.report === "function") {
            window.GameLibrary.report("pong", { completed: wins.length, total: 3 });
          }
        } else if (mode === "ai") {
          beep(120, 0.25, "sawtooth", 0.06);
          coachText = "电脑赢了，多用球拍边缘打出大角度试试！";
        } else {
          playWin();
          coachText = ev.winner === "left" ? "🎉 左方获胜！" : "🎉 右方获胜！";
        }
      }
    }
  }

  function draw() {
    // Table background
    ctx.fillStyle = "#0b241c";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Table outline
    ctx.strokeStyle = "rgba(167, 243, 208, 0.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, VIEW_W - 8, VIEW_H - 8);

    // Center dashed net
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(VIEW_W / 2, 10);
    ctx.lineTo(VIEW_W / 2, VIEW_H - 10);
    ctx.stroke();
    ctx.restore();

    // Top scores
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    ctx.font = "bold 28px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(String(state.scoreL), VIEW_W * 0.28, 16);
    ctx.fillText(String(state.scoreR), VIEW_W * 0.72, 16);

    // Predicted path guide after paddle hit
    if (guideTimer > 0 && guidePoints.length >= 2) {
      ctx.save();
      ctx.strokeStyle = "rgba(250, 204, 21, 0.72)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(guidePoints[0].x, guidePoints[0].y);
      for (let i = 1; i < guidePoints.length; i += 1) {
        ctx.lineTo(guidePoints[i].x, guidePoints[i].y);
      }
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#fde047";
      ctx.font = "bold 12px monospace";
      ctx.textAlign = guideSide === "left" ? "left" : "right";
      ctx.textBaseline = "middle";
      const tx = guideSide === "left" ? LEFT_FACE + 14 : RIGHT_FACE - 14;
      const ty = Math.max(24, Math.min(VIEW_H - 24, guidePoints[0].y - 16));
      ctx.fillText(`反弹角 ${guideAngle}°`, tx, ty);
    }

    // Left paddle
    ctx.fillStyle = "#34d399";
    ctx.beginPath();
    ctx.roundRect(LEFT_FACE - PADDLE_W, state.left.y - state.left.h / 2, PADDLE_W, state.left.h, 4);
    ctx.fill();

    // Right paddle
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(RIGHT_FACE, state.right.y - state.right.h / 2, PADDLE_W, state.right.h, 4);
    ctx.fill();

    // Ball
    ctx.beginPath();
    ctx.fillStyle = "#fbbf24";
    ctx.arc(state.ball.x, state.ball.y, state.ball.r, 0, Math.PI * 2);
    ctx.fill();

    // Ready overlay
    if (!running && state.phase !== "won") {
      ctx.fillStyle = "rgba(7, 22, 17, 0.72)";
      ctx.beginPath();
      ctx.roundRect(100, 128, VIEW_W - 200, 44, 10);
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("按空格 / 点「开始」发球", VIEW_W / 2, 150);
    }

    // Win overlay
    if (state.phase === "won") {
      ctx.fillStyle = "rgba(7, 22, 17, 0.78)";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 30px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const title =
        mode === "ai"
          ? state.winner === "left"
            ? "你赢了！"
            : "电脑赢了"
          : state.winner === "left"
            ? "左方获胜"
            : "右方获胜";
      ctx.fillText(title, VIEW_W / 2, VIEW_H / 2 - 12);
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "15px monospace";
      ctx.fillText(`${state.scoreL} : ${state.scoreR}`, VIEW_W / 2, VIEW_H / 2 + 24);
    }
  }

  function toggleStartPause() {
    if (state.phase === "won") return;
    if (!running) {
      running = true;
      paused = false;
    } else {
      paused = !paused;
    }
    renderHud();
  }

  function logicalCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * VIEW_W) / rect.width,
      y: ((e.clientY - rect.top) * VIEW_H) / rect.height,
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (!running && state.phase !== "won") {
      running = true;
      paused = false;
      renderHud();
    }
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const pt = logicalCoords(e);
    const side = mode === "duo" && pt.x >= VIEW_W / 2 ? "right" : "left";
    pointerSide.set(e.pointerId, side);
    if (side === "left") leftTarget = pt.y;
    else rightTarget = pt.y;
  });

  canvas.addEventListener("pointermove", (e) => {
    const side = pointerSide.get(e.pointerId);
    if (!side) return;
    const pt = logicalCoords(e);
    if (side === "left") leftTarget = pt.y;
    else rightTarget = pt.y;
  });

  function releasePointer(e) {
    const side = pointerSide.get(e.pointerId);
    if (!side) return;
    pointerSide.delete(e.pointerId);
    if (side === "left") leftTarget = null;
    else rightTarget = null;
  }
  canvas.addEventListener("pointerup", releasePointer);
  canvas.addEventListener("pointercancel", releasePointer);

  function bindHold(el, key) {
    const down = (e) => {
      e.preventDefault();
      if (!running && state.phase !== "won") {
        running = true;
        paused = false;
        renderHud();
      }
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
  bindHold(upEl, "up");
  bindHold(downEl, "down");

  window.addEventListener("keydown", (e) => {
    if (document.querySelector("dialog[open]")) return;
    if (e.key === " ") {
      e.preventDefault();
      toggleStartPause();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      keys.up = true;
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      keys.down = true;
    } else if (e.key === "w" || e.key === "W") {
      keys.w = true;
    } else if (e.key === "s" || e.key === "S") {
      keys.s = true;
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowUp") keys.up = false;
    if (e.key === "ArrowDown") keys.down = false;
    if (e.key === "w" || e.key === "W") keys.w = false;
    if (e.key === "s" || e.key === "S") keys.s = false;
  });

  for (const btn of modeBtns) {
    btn.addEventListener("click", () => {
      const nextMode = btn.dataset.mode === "duo" ? "duo" : "ai";
      if (nextMode === mode) return;
      mode = nextMode;
      savePrefs();
      resetMatch(false);
    });
  }

  for (const btn of levelBtns) {
    btn.addEventListener("click", () => {
      const nextLv = btn.dataset.level;
      if (!LEVEL_KEYS.includes(nextLv) || nextLv === level) return;
      level = nextLv;
      savePrefs();
      resetMatch(false);
    });
  }

  startEl.addEventListener("click", toggleStartPause);
  resetEl.addEventListener("click", () => resetMatch(true));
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

  function getDirs() {
    if (mode === "duo") {
      const leftDir = (keys.s || btnHeld.down ? 1 : 0) - (keys.w || btnHeld.up ? 1 : 0);
      const rightDir = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      return { leftDir, rightDir };
    }
    const leftDir =
      (keys.s || keys.down || btnHeld.down ? 1 : 0) - (keys.w || keys.up || btnHeld.up ? 1 : 0);
    return { leftDir, rightDir: 0 };
  }

  function frame(now) {
    const elapsed = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    if (running && !paused && !guardianPaused && !document.hidden) {
      accumulator += elapsed;
      while (accumulator >= FIXED_DT) {
        if (guideTimer > 0) guideTimer = Math.max(0, guideTimer - FIXED_DT);
        const { leftDir, rightDir } = getDirs();
        const prevScoreL = state.scoreL;
        const prevScoreR = state.scoreR;
        const prevPhase = state.phase;
        const prevAngle = state.lastAngle;
        state = step(
          state,
          { leftDir, rightDir, leftTarget, rightTarget },
          FIXED_DT
        );
        if (state.events.length > 0) {
          handleEvents(state.events);
        }
        if (
          state.scoreL !== prevScoreL ||
          state.scoreR !== prevScoreR ||
          state.phase !== prevPhase ||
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

  renderHud();
  draw();
  requestAnimationFrame(frame);
})();
