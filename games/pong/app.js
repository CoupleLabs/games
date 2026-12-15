/* global PongCore */
(function () {
  const { createGame, movePlayer, stepGame } = PongCore;

  const boardEl = document.getElementById("board");
  const playerEl = document.getElementById("player-score");
  const cpuEl = document.getElementById("cpu-score");
  const statusEl = document.getElementById("status");
  const startEl = document.getElementById("start");
  const resetEl = document.getElementById("reset");
  const upEl = document.getElementById("up");
  const downEl = document.getElementById("down");
  const diffButtons = document.querySelectorAll("[data-diff]");

  let difficulty = "easy";
  let game = createGame({ difficulty });
  let intervalId = null;
  let ready = true;
  let paused = false;
  let guardianPaused = false;

  function isPaddle(row, col) {
    const left = col === 1 && row >= game.playerY && row < game.playerY + game.paddleHeight;
    const right = col === game.width - 2 && row >= game.cpuY && row < game.cpuY + game.paddleHeight;
    return left || right;
  }

  function renderBoard() {
    boardEl.innerHTML = "";
    boardEl.style.setProperty("--cols", String(game.width));
    for (let row = 0; row < game.height; row += 1) {
      for (let col = 0; col < game.width; col += 1) {
        const cell = document.createElement("div");
        cell.className = "cell";
        if (game.ball.x === col && game.ball.y === row) {
          cell.classList.add("ball");
        } else if (isPaddle(row, col)) {
          cell.classList.add("paddle");
        } else if (col === Math.floor(game.width / 2) && row % 2 === 0) {
          cell.classList.add("net");
        }
        boardEl.appendChild(cell);
      }
    }
  }

  function render() {
    playerEl.textContent = String(game.playerScore);
    cpuEl.textContent = String(game.cpuScore);
    if (game.status === "won") {
      statusEl.textContent = "你赢啦！";
    } else if (game.status === "lost") {
      statusEl.textContent = "电脑获胜";
    } else if (ready) {
      statusEl.textContent = "准备";
    } else if (paused) {
      statusEl.textContent = "暂停";
    } else {
      statusEl.textContent = "对战中";
    }
    startEl.textContent = ready ? "开始" : paused ? "继续" : "暂停";
    startEl.disabled = game.status !== "playing";
    renderBoard();
  }

  function stopLoop() {
    if (intervalId) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function tick() {
    game = stepGame(game);
    render();
    if (game.status !== "playing") {
      stopLoop();
    }
  }

  function startLoop() {
    stopLoop();
    if (!ready && !paused && game.status === "playing") {
      intervalId = setInterval(tick, 95);
    }
  }

  function toggleStartPause() {
    if (game.status !== "playing") return;
    if (ready) {
      ready = false;
      paused = false;
    } else {
      paused = !paused;
    }
    startLoop();
    render();
  }

  function move(delta) {
    if (ready && game.status === "playing") {
      ready = false;
      paused = false;
      startLoop();
    }
    if (paused) return;
    game = movePlayer(game, delta);
    render();
  }

  diffButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      difficulty = btn.dataset.diff || "easy";
      diffButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === btn)));
      stopLoop();
      game = createGame({ difficulty });
      ready = true;
      paused = false;
      render();
    });
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === " ") {
      event.preventDefault();
      toggleStartPause();
    } else if (event.key === "ArrowUp" || event.key === "w" || event.key === "W") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") {
      event.preventDefault();
      move(1);
    }
  });

  startEl.addEventListener("click", toggleStartPause);
  upEl.addEventListener("click", () => move(-1));
  downEl.addEventListener("click", () => move(1));
  resetEl.addEventListener("click", () => {
    game = createGame({ difficulty });
    ready = false;
    paused = false;
    guardianPaused = false;
    startLoop();
    render();
  });

  window.addEventListener("guardian:pause", () => {
    if (intervalId) {
      stopLoop();
      guardianPaused = true;
    }
  });
  window.addEventListener("guardian:resume", () => {
    if (guardianPaused && !ready && !paused && game.status === "playing") {
      guardianPaused = false;
      startLoop();
    }
  });

  render();
})();
