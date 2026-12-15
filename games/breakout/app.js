/* global BreakoutCore */
(function () {
  const { createGame, movePaddle, stepGame } = BreakoutCore;

  const boardEl = document.getElementById("board");
  const scoreEl = document.getElementById("score");
  const livesEl = document.getElementById("lives");
  const statusEl = document.getElementById("status");
  const startEl = document.getElementById("start");
  const resetEl = document.getElementById("reset");
  const leftEl = document.getElementById("left");
  const rightEl = document.getElementById("right");

  let game = createGame();
  let intervalId = null;
  let ready = true;
  let paused = false;
  let guardianPaused = false;

  function cellClass(row, col) {
    if (game.ball.x === col && game.ball.y === row) {
      return "cell ball";
    }
    if (row === game.rows - 2 && col >= game.paddleX && col < game.paddleX + game.paddleWidth) {
      return "cell paddle";
    }
    if (row < game.bricks.length && game.bricks[row][col]) {
      return `cell brick brick-${row}`;
    }
    return "cell";
  }

  function renderBoard() {
    boardEl.innerHTML = "";
    boardEl.style.setProperty("--cols", String(game.cols));
    for (let row = 0; row < game.rows; row += 1) {
      for (let col = 0; col < game.cols; col += 1) {
        const cell = document.createElement("div");
        cell.className = cellClass(row, col);
        boardEl.appendChild(cell);
      }
    }
  }

  function render() {
    scoreEl.textContent = String(game.score);
    livesEl.textContent = String(game.lives);
    if (game.status === "won") {
      statusEl.textContent = "通关啦！";
    } else if (game.status === "lost") {
      statusEl.textContent = "游戏结束";
    } else if (ready) {
      statusEl.textContent = "准备";
    } else if (paused) {
      statusEl.textContent = "暂停";
    } else {
      statusEl.textContent = "进行中";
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
      intervalId = setInterval(tick, 110);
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
    game = movePaddle(game, delta);
    render();
  }

  window.addEventListener("keydown", (event) => {
    if (event.key === " ") {
      event.preventDefault();
      toggleStartPause();
    } else if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      event.preventDefault();
      move(1);
    }
  });

  startEl.addEventListener("click", toggleStartPause);
  leftEl.addEventListener("click", () => move(-1));
  rightEl.addEventListener("click", () => move(1));
  resetEl.addEventListener("click", () => {
    game = createGame();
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
