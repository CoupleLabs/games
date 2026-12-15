/* global InvadersCore */
(function () {
  const {
    VIEW_W,
    VIEW_H,
    SHIP_Y,
    DANGER_Y,
    UFO_R,
    WAVES,
    LEVELS,
    createGame,
    step,
    starsFor,
  } = InvadersCore;

  const PREFS_KEY = "mini-games:invaders:prefs:v1";
  const STARS_KEY = "mini-games:invaders:stars:v1";
  const SCALE = 2;
  const FIXED_DT = 1 / 120;

  const STARS = Array.from({ length: 36 }, (_, i) => ({
    x: ((i * 97 + 23) % VIEW_W),
    y: ((i * 59 + 41) % (VIEW_H - 30)) + 15,
    r: (i % 3) * 0.5 + 0.8,
  }));

  const canvas = document.getElementById("canvas");
  const ctx = canvas.getContext("2d");
  const questionEl = document.getElementById("question");
  const levelsEl = document.getElementById("levels");
  const scoreEl = document.getElementById("score");
  const livesEl = document.getElementById("lives");
  const waveEl = document.getElementById("wave");
  const streakEl = document.getElementById("streak");
  const statusEl = document.getElementById("status");
  const startEl = document.getElementById("start");
  const leftEl = document.getElementById("left");
  const fireEl = document.getElementById("fire");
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

  function isUnlocked(idx) {
    return idx === 0 || stars[idx - 1] > 0;
  }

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

  function savePrefs() {
    writeJson(PREFS_KEY, { levelIndex, muted });
  }

  let state = createGame({ levelIndex });
  let running = false;
  let paused = false;
  let guardianPaused = false;
  let coachText = "";
  let ringFx = null; // { x, y, timer }
  let wrongFx = null; // { x, y, timer }

  const keys = { left: false, right: false, fire: false };
  const btnHeld = { left: false, right: false, fire: false };
  let activePointerId = null;
  let pointerTargetX = null;
  let tapFireQueued = false;

  function renderLevels() {
    levelsEl.innerHTML = "";
    LEVELS.forEach((lv, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "level-btn";
      const unlocked = isUnlocked(idx);
      btn.disabled = !unlocked;
      btn.setAttribute("aria-pressed", String(idx === levelIndex));
      btn.title = lv.name;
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
    questionEl.textContent = state.question.text;
    scoreEl.textContent = String(state.score);
    livesEl.textContent = state.lives > 0 ? "❤️".repeat(state.lives) : "0";
    waveEl.textContent = `${state.wave}/${WAVES}`;
    streakEl.textContent = String(state.streak);

    if (state.phase === "won") {
      statusEl.textContent = "通关！";
    } else if (state.phase === "lost") {
      statusEl.textContent = "防线失守";
    } else if (!running) {
      statusEl.textContent = "准备";
    } else if (paused) {
      statusEl.textContent = "暂停";
    } else {
      statusEl.textContent = "进行中";
    }

    startEl.textContent = !running ? "开始" : paused ? "继续" : "暂停";
    startEl.disabled = state.phase === "won" || state.phase === "lost";
    nextEl.hidden = !(state.phase === "won" && levelIndex + 1 < LEVELS.length);
    soundEl.textContent = muted ? "🔇 声音关" : "🔊 声音开";
    coachEl.textContent = coachText;
  }

  function loadLevel(idx, autoStart = false) {
    levelIndex = idx;
    savePrefs();
    state = createGame({ levelIndex });
    running = autoStart;
    paused = false;
    coachText = `第 ${state.level.id} 关：${state.level.name}`;
    ringFx = null;
    wrongFx = null;
    renderLevels();
    renderHud();
  }

  function handleEvents(events) {
    for (const ev of events) {
      if (ev.type === "fire") {
        beep(440, 0.05, "square", 0.04);
      } else if (ev.type === "correct") {
        playDouble(660, 880);
        ringFx = { x: ev.x, y: ev.y, timer: 0.45 };
        if (state.streak >= 3) {
          coachText = `连对 ${state.streak} 题！`;
        } else {
          coachText = `答对啦！答案就是 ${ev.value}`;
        }
      } else if (ev.type === "wrong") {
        beep(180, 0.14, "sawtooth", 0.06);
        wrongFx = { x: ev.x, y: ev.y, timer: 0.5 };
        coachText = `${ev.text} 再想想～`;
      } else if (ev.type === "breach") {
        beep(120, 0.25, "sawtooth", 0.06);
        coachText = `飞碟突破防线！正确答案是 ${ev.answer}`;
      } else if (ev.type === "win") {
        playWin();
        const earned = starsFor(state);
        if (earned > stars[levelIndex]) {
          stars[levelIndex] = earned;
          writeJson(STARS_KEY, stars);
        }
        coachText = `防线守住啦！获得 ${earned} 颗星`;
        const completed = stars.filter((s) => s > 0).length;
        const totalStars = stars.reduce((sum, s) => sum + s, 0);
        if (window.GameLibrary && typeof window.GameLibrary.report === "function") {
          window.GameLibrary.report("invaders", {
            completed,
            total: LEVELS.length,
            stars: totalStars,
          });
        }
        renderLevels();
      }
    }
  }

  function draw() {
    ctx.fillStyle = "#090d1f";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Stars
    ctx.fillStyle = "rgba(226, 232, 240, 0.55)";
    for (const s of STARS) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Question box
    ctx.fillStyle = "#17203d";
    ctx.beginPath();
    ctx.roundRect(14, 8, VIEW_W - 28, 38, 10);
    ctx.fill();
    ctx.strokeStyle = "#3b4c7a";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 22px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.question.text, VIEW_W / 2, 28);

    // Danger line
    ctx.save();
    ctx.strokeStyle = "rgba(239, 68, 68, 0.75)";
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(8, DANGER_Y);
    ctx.lineTo(VIEW_W - 8, DANGER_Y);
    ctx.stroke();
    ctx.restore();

    // UFOs
    for (const u of state.ufos) {
      if (!u.alive) continue;
      // Dome
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(u.x, u.y - 6, UFO_R * 0.55, Math.PI, 0);
      ctx.fill();
      // Body ellipse
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + 2, UFO_R, UFO_R * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      // Number
      ctx.fillStyle = "#090d1f";
      ctx.font = "bold 16px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(u.value), u.x, u.y + 3);
    }

    // Shots
    ctx.fillStyle = "#facc15";
    for (const s of state.shots) {
      ctx.beginPath();
      ctx.roundRect(s.x - 2.5, s.y - 8, 5, 14, 2.5);
      ctx.fill();
    }

    // Ship triangle
    const sx = state.ship.x;
    ctx.fillStyle = "#34d399";
    ctx.beginPath();
    ctx.moveTo(sx, SHIP_Y - 16);
    ctx.lineTo(sx - state.ship.w / 2, SHIP_Y + 12);
    ctx.lineTo(sx + state.ship.w / 2, SHIP_Y + 12);
    ctx.closePath();
    ctx.fill();

    // Effects
    if (ringFx && ringFx.timer > 0) {
      const p = 1 - ringFx.timer / 0.45;
      ctx.strokeStyle = `rgba(52, 211, 153, ${1 - p})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ringFx.x, ringFx.y, UFO_R + p * 34, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (wrongFx && wrongFx.timer > 0) {
      ctx.fillStyle = "#ef4444";
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("✗", wrongFx.x, wrongFx.y);
    }

    // Ready overlay
    if (!running && state.phase === "play") {
      ctx.fillStyle = "rgba(9, 13, 31, 0.72)";
      ctx.beginPath();
      ctx.roundRect(52, 230, VIEW_W - 104, 42, 10);
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("按空格 / 点「开始」守卫防线", VIEW_W / 2, 251);
    }

    // Win / Lose overlays
    if (state.phase === "won" || state.phase === "lost") {
      ctx.fillStyle = "rgba(9, 13, 31, 0.78)";
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.fillStyle = state.phase === "won" ? "#fde047" : "#fca5a5";
      ctx.font = "bold 28px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      if (state.phase === "won") {
        const s = starsFor(state);
        ctx.fillText(`通关！${"★".repeat(s)}${"☆".repeat(3 - s)}`, VIEW_W / 2, VIEW_H / 2 - 14);
      } else {
        ctx.fillText("防线失守", VIEW_W / 2, VIEW_H / 2 - 14);
      }
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "14px sans-serif";
      ctx.fillText(`答对 ${state.correct}/${WAVES} 题 · 得分 ${state.score}`, VIEW_W / 2, VIEW_H / 2 + 22);
    }
  }

  function toggleStartPause() {
    if (state.phase === "won" || state.phase === "lost") return;
    if (!running) {
      running = true;
      paused = false;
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
    if (!running && state.phase === "play") {
      running = true;
      paused = false;
      renderHud();
    }
    activePointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    pointerTargetX = logicalX(e.clientX);
    tapFireQueued = true;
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
      if (!running && state.phase === "play") {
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
  bindHold(leftEl, "left");
  bindHold(rightEl, "right");
  bindHold(fireEl, "fire");

  window.addEventListener("keydown", (e) => {
    if (document.querySelector("dialog[open]")) return;
    if (e.key === " ") {
      e.preventDefault();
      if (!running || paused) {
        running = true;
        paused = false;
        renderHud();
      } else {
        keys.fire = true;
      }
    } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
      e.preventDefault();
      keys.fire = true;
    } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      e.preventDefault();
      keys.left = true;
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      e.preventDefault();
      keys.right = true;
    } else if (e.key === "p" || e.key === "P") {
      toggleStartPause();
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") keys.fire = false;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keys.left = false;
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keys.right = false;
  });

  startEl.addEventListener("click", toggleStartPause);
  resetEl.addEventListener("click", () => loadLevel(levelIndex, true));
  nextEl.addEventListener("click", () => {
    if (levelIndex + 1 < LEVELS.length) loadLevel(levelIndex + 1, false);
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
        if (ringFx) ringFx.timer = Math.max(0, ringFx.timer - FIXED_DT);
        if (wrongFx) wrongFx.timer = Math.max(0, wrongFx.timer - FIXED_DT);

        const prevQ = state.question.text;
        const prevWave = state.wave;
        const prevScore = state.score;
        const prevLives = state.lives;
        const prevPhase = state.phase;
        const next = step(
          state,
          {
            left: keys.left || btnHeld.left,
            right: keys.right || btnHeld.right,
            targetX: pointerTargetX,
            fire: keys.fire || btnHeld.fire || tapFireQueued,
          },
          FIXED_DT
        );
        tapFireQueued = false;
        state = next;
        if (state.events.length > 0) {
          handleEvents(state.events);
        }
        if (
          state.question.text !== prevQ ||
          state.wave !== prevWave ||
          state.score !== prevScore ||
          state.lives !== prevLives ||
          state.phase !== prevPhase ||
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

  coachText = `第 ${state.level.id} 关：${state.level.name}`;
  renderLevels();
  renderHud();
  draw();
  requestAnimationFrame(frame);
})();
