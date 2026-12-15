/* global SnakeCore */
(function () {
  const { createInitialState, queueDirection, stepGame, togglePause, restart } = SnakeCore;

  const rows = 16;
  const cols = 16;
  const speedMs = { slow: 200, normal: 130, fast: 90 };
  const best = {};
  const scoreKey = (speed) => "mini-games:snake:best:v1:" + speed;
  let speed = "normal";
  let timer;
  let ready = true;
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
  const pauseBtn = document.getElementById("pause");
  const restartBtn = document.getElementById("restart");
  const overlayEl = document.getElementById("overlay");
  const overlayTitleEl = document.getElementById("overlay-title");
  const overlayActionEl = document.getElementById("overlay-action");
  const controlButtons = document.querySelectorAll("[data-dir]");

  let state = createInitialState({ rows, cols });

  boardEl.style.setProperty("--cols", String(cols));

  function positionKey(point) {
    return `${point.x}:${point.y}`;
  }

  function renderBoard() {
    const snakePositions = new Set(state.snake.map(positionKey));
    const head = state.snake[0];
    const foodKey = state.food ? positionKey(state.food) : null;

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
        if (foodKey === key) {
          cell.classList.add("food");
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
    const status = state.won ? "满分通关" : state.gameOver ? "结束" : ready ? "准备" : state.paused ? "暂停" : "进行中";
    if (statusEl.textContent !== status) statusEl.textContent = status;
    overlayEl.hidden = !state.gameOver;
    if (state.gameOver) {
      overlayTitleEl.textContent = (state.won ? "满分通关！· " : "本局结束 · ") + state.score + " 分";
    }
    renderBoard();
  }

  function tick() {
    state = stepGame(state);
    if (state.score > best[speed]) {
      best[speed] = state.score;
      try {
        localStorage.setItem(scoreKey(speed), String(state.score));
      } catch {
        // Keep the in-memory best.
      }
    }
    if (state.gameOver) clearInterval(timer);
    render();
  }

  function syncTimer() {
    clearInterval(timer);
    if (!ready && !state.paused && !state.gameOver) timer = setInterval(tick, speedMs[speed]);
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

  function restartGame() {
    state = restart(state);
    ready = false;
    syncTimer();
  }

  const speeds = document.querySelectorAll("[data-speed]");
  for (const button of speeds) {
    button.onclick = () => {
      if (button.dataset.speed === speed) return;
      speed = button.dataset.speed;
      for (const item of speeds) item.setAttribute("aria-pressed", String(item === button));
      state = restart(state);
      ready = true;
      syncTimer();
    };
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

  restartBtn.addEventListener("click", restartGame);
  overlayActionEl.addEventListener("click", restartGame);

  window.addEventListener("guardian:pause", () => {
    if (!ready && !state.paused && !state.gameOver) {
      state = togglePause(state);
      syncTimer();
    }
  });

  render();
})();
