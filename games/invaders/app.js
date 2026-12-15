/* global InvadersCore */
(function () {
  const { createGame, fire, movePlayer, stepGame } = InvadersCore;

  const boardEl = document.getElementById("board");
  const scoreEl = document.getElementById("score");
  const statusEl = document.getElementById("status");
  const enemiesEl = document.getElementById("enemies");
  const startEl = document.getElementById("start");
  const resetEl = document.getElementById("reset");
  const leftEl = document.getElementById("left");
  const rightEl = document.getElementById("right");
  const fireEl = document.getElementById("fire");

  let game = createGame();
  let intervalId = null;
  let ready = true;
  let paused = false;
  let guardianPaused = false;

  function hasInvader(row, col) {
    return game.invaders.some((invader) => invader.row === row && invader.col === col);
  }

  function hasShot(row, col) {
    return game.shots.some((shot) => shot.row === row && shot.col === col);
  }

  function renderBoard() {
    boardEl.innerHTML = "";
    boardEl.style.setProperty("--cols", String(game.width));
    for (let row = 0; row < game.height; row += 1) {
      for (let col = 0; col < game.width; col += 1) {
        const cell = document.createElement("div");
        cell.className = "cell";
        if (hasInvader(row, col)) {
          cell.classList.add("invader");
        } else if (hasShot(row, col)) {
          cell.classList.add("shot");
        } else if (row === game.height - 1 && col === game.playerCol) {
          cell.classList.add("player");
        }
        boardEl.appendChild(cell);
      }
    }
  }

  function render() {
    scoreEl.textContent = String(game.score);
    enemiesEl.textContent = String(game.invaders.length);
    if (game.status === "won") {
      statusEl.textContent = "守卫成功！";
    } else if (game.status === "lost") {
      statusEl.textContent = "防线失守";
    } else if (ready) {
      statusEl.textContent = "准备";
    } else if (paused) {
      statusEl.textContent = "暂停";
    } else {
      statusEl.textContent = "防守中";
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
      intervalId = setInterval(tick, 120);
    }
  }

  function ensureStarted() {
    if (ready && game.status === "playing") {
      ready = false;
      paused = false;
      startLoop();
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
    ensureStarted();
    if (paused) return;
    game = movePlayer(game, delta);
    render();
  }

  function shoot() {
    ensureStarted();
    if (paused) return;
    game = fire(game);
    render();
  }

  window.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      event.preventDefault();
      move(1);
    } else if (event.key === " " || event.key === "ArrowUp" || event.key === "w" || event.key === "W") {
      event.preventDefault();
      shoot();
    } else if (event.key === "p" || event.key === "P") {
      event.preventDefault();
      toggleStartPause();
    }
  });

  startEl.addEventListener("click", toggleStartPause);
  leftEl.addEventListener("click", () => move(-1));
  rightEl.addEventListener("click", () => move(1));
  fireEl.addEventListener("click", shoot);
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
