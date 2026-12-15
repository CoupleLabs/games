/* global SnakeCore */
(function () {
  const { createInitialState, queueDirection, stepGame, togglePause, restart } =
    SnakeCore;

  const rows = 16;
  const cols = 16;
  const speedMs = { slow: 200, normal: 130, fast: 90 };
  const best = {};
  const scoreKey = (spd) => "mini-games:snake:best:v1:" + spd;
  let speed = "normal";
  let mode = "classic";
  let wrapWalls = false;
  let timer;
  let ready = true;
  let feedbackOverride = "";

  for (const name of Object.keys(speedMs)) {
    best[name] = 0;
    try {
      const score = Number(localStorage.getItem(scoreKey(name)));
      if (Number.isSafeInteger(score) && score > 0) best[name] = score;
    } catch {
      // Keep scores for this page when storage is unavailable.
    }
  }

  const boardEl = document.getElementById("board");
  const scoreEl = document.getElementById("score");
  const statusEl = document.getElementById("status");
  const mathBannerEl = document.getElementById("math-banner");
  const pauseBtn = document.getElementById("pause");
  const restartBtn = document.getElementById("restart");
  const wrapBtn = document.getElementById("wrap-toggle");
  const overlayEl = document.getElementById("overlay");
  const overlayTitleEl = document.getElementById("overlay-title");
  const overlayActionEl = document.getElementById("overlay-action");
  const controlButtons = document.querySelectorAll("[data-dir]");

  let state = createInitialState({ rows, cols, mode, wrapWalls });
  boardEl.style.setProperty("--cols", String(cols));

  function positionKey(point) {
    return `${point.x}:${point.y}`;
  }

  function reportSummary() {
    const overallBest = Math.max(best.slow || 0, best.normal || 0, best.fast || 0);
    if (window.KidsShell) {
      window.KidsShell.reportProgress(
        "snake",
        {
          completed: overallBest >= 10 ? 1 : 0,
          total: 1,
          best: overallBest,
          stars: overallBest >= 25 ? 3 : overallBest >= 15 ? 2 : overallBest >= 6 ? 1 : 0,
        },
        false,
      );
    }
  }

  function renderBoard() {
    const snakePositions = new Set(state.snake.map(positionKey));
    const head = state.snake[0];
    const foodMap = new Map();
    if (mode === "classic" && state.food) {
      foodMap.set(positionKey(state.food), { classic: true });
    } else if (Array.isArray(state.foods)) {
      state.foods.forEach((f) => foodMap.set(positionKey(f), f));
    }

    boardEl.innerHTML = "";

    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const key = `${x}:${y}`;
        const cell = document.createElement("div");
        cell.className = "cell";

        if (snakePositions.has(key)) {
          cell.classList.add("snake");
        }
        if (head.x === x && head.y === y) {
          cell.classList.add("head");
        }
        const f = foodMap.get(key);
        if (f) {
          if (f.classic) {
            cell.classList.add("food");
          } else {
            cell.classList.add("num-food");
            cell.textContent = String(f.value);
          }
        }

        boardEl.appendChild(cell);
      }
    }
  }

  function render() {
    scoreEl.textContent = String(state.score);
    document.getElementById("best").textContent = String(best[speed]);
    pauseBtn.disabled = state.gameOver;
    pauseBtn.textContent = ready ? "开始" : state.paused ? "继续" : "暂停";
    const status = state.won
      ? "满分通关"
      : state.gameOver
        ? "结束"
        : ready
          ? "准备"
          : state.paused
            ? "暂停"
            : "进行中";
    if (statusEl.textContent !== status) statusEl.textContent = status;

    if (mathBannerEl) {
      if (mode === "classic") {
        mathBannerEl.textContent = wrapWalls
          ? "🍎 经典模式 · 穿墙保护已开启，放心吃苹果长身体！"
          : "🍎 经典模式 · 小心别撞到四周墙壁和自己的身体！";
      } else {
        mathBannerEl.textContent =
          feedbackOverride || (state.challenge ? state.challenge.prompt : "");
      }
    }

    overlayEl.hidden = !state.gameOver;
    if (state.gameOver) {
      overlayTitleEl.textContent =
        (state.won ? "满分通关！· " : "本局结束 · ") + state.score + " 分";
    }
    renderBoard();
  }

  function tick() {
    state = stepGame(state);
    if (state.lastEvent) {
      if (state.lastEvent.type === "good") {
        feedbackOverride = "";
        if (window.KidsAudio) window.KidsAudio.good();
      } else if (state.lastEvent.type === "wrong") {
        feedbackOverride = state.lastEvent.text || "";
        if (window.KidsAudio) window.KidsAudio.bad();
      }
    }
    if (state.score > best[speed]) {
      best[speed] = state.score;
      try {
        localStorage.setItem(scoreKey(speed), String(state.score));
      } catch {}
      reportSummary();
    }
    if (state.gameOver) {
      clearInterval(timer);
      if (window.KidsAudio) {
        if (state.won) window.KidsAudio.win();
        else window.KidsAudio.bad();
      }
    }
    render();
  }

  function syncTimer() {
    clearInterval(timer);
    if (!ready && !state.paused && !state.gameOver)
      timer = setInterval(tick, speedMs[speed]);
    render();
  }

  function pauseOrStart() {
    if (ready) ready = false;
    else state = togglePause(state);
    syncTimer();
  }

  function queueTurn(direction) {
    state = queueDirection(state, direction);
    if (ready) pauseOrStart();
  }

  function restartGame(stayReady = false) {
    feedbackOverride = "";
    state = createInitialState({ rows, cols, mode, wrapWalls });
    ready = Boolean(stayReady);
    syncTimer();
  }

  document.querySelectorAll("[data-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      document
        .querySelectorAll("[data-mode]")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      if (window.KidsAudio) window.KidsAudio.tap();
      restartGame(true);
    });
  });

  const speeds = document.querySelectorAll("[data-speed]");
  for (const button of speeds) {
    button.onclick = () => {
      if (button.dataset.speed === speed) return;
      speed = button.dataset.speed;
      for (const item of speeds)
        item.setAttribute("aria-pressed", String(item === button));
      if (window.KidsAudio) window.KidsAudio.tap();
      state = restart(state);
      ready = true;
      syncTimer();
    };
  }

  if (wrapBtn) {
    wrapBtn.addEventListener("click", () => {
      wrapWalls = !wrapWalls;
      wrapBtn.setAttribute("aria-pressed", String(wrapWalls));
      state = { ...state, wrapWalls };
      if (window.KidsAudio) window.KidsAudio.tap();
      render();
    });
  }

  function mapKeyToDirection(key) {
    switch (key) {
      case "ArrowUp":
      case "w":
      case "W":
        return "up";
      case "ArrowDown":
      case "s":
      case "S":
        return "down";
      case "ArrowLeft":
      case "a":
      case "A":
        return "left";
      case "ArrowRight":
      case "d":
      case "D":
        return "right";
      default:
        return null;
    }
  }

  window.addEventListener("keydown", (event) => {
    if (event.key === " ") {
      event.preventDefault();
      pauseOrStart();
      return;
    }

    const direction = mapKeyToDirection(event.key);
    if (!direction) {
      return;
    }

    event.preventDefault();
    queueTurn(direction);
  });

  // Touch swipe support on #board
  let touchX = 0;
  let touchY = 0;
  boardEl.addEventListener(
    "touchstart",
    (ev) => {
      const t = ev.changedTouches[0];
      touchX = t.clientX;
      touchY = t.clientY;
    },
    { passive: true },
  );
  boardEl.addEventListener(
    "touchend",
    (ev) => {
      const t = ev.changedTouches[0];
      const dx = t.clientX - touchX;
      const dy = t.clientY - touchY;
      if (Math.abs(dx) < 22 && Math.abs(dy) < 22) return;
      if (Math.abs(dx) > Math.abs(dy)) {
        queueTurn(dx > 0 ? "right" : "left");
      } else {
        queueTurn(dy > 0 ? "down" : "up");
      }
    },
    { passive: true },
  );

  controlButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const direction = button.getAttribute("data-dir");
      if (!direction) {
        return;
      }
      queueTurn(direction);
    });
  });

  pauseBtn.addEventListener("click", pauseOrStart);
  restartBtn.addEventListener("click", () => restartGame(false));
  overlayActionEl.addEventListener("click", () => restartGame(false));

  window.addEventListener("guardian:pause", () => {
    if (!ready && !state.paused && !state.gameOver) {
      state = togglePause(state);
      syncTimer();
    }
  });

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle(document.getElementById("action-row"));
  }
  reportSummary();
  render();
})();
