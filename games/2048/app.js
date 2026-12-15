/* global Game2048Core */
(function () {
  const { createGame, move, undo, maxTileOf, strategyCoach } = Game2048Core;
  const boardEl = document.getElementById("board");
  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const maxTileEl = document.getElementById("max-tile");
  const bestTileEl = document.getElementById("best-tile");
  const eqBannerEl = document.getElementById("eq-banner");
  const coachTipEl = document.getElementById("coach-tip");
  const undoBtn = document.getElementById("undo-btn");
  const newGameBtn = document.getElementById("new-game");
  const overlayEl = document.getElementById("overlay");
  const overlayTitleEl = document.getElementById("overlay-title");
  const overlayActionEl = document.getElementById("overlay-action");
  const overlayContinueEl = document.getElementById("overlay-continue");
  const overlayUndoEl = document.getElementById("overlay-undo");
  const bestKey = "mini-2048-best-score";
  const bestTileKey = "mini-games:2048:best-tile:v1";

  let game = createGame();
  let bestScore = 0;
  let bestTile = maxTileOf(game.board);
  try {
    const saved = Number(localStorage.getItem(bestKey));
    if (Number.isFinite(saved) && saved > 0) bestScore = saved;
    const savedTile = Number(localStorage.getItem(bestTileKey));
    if (Number.isFinite(savedTile) && savedTile > bestTile) bestTile = savedTile;
  } catch {
    // Keep a session best when browser storage is blocked.
  }
  let highestAnnounced = 64;
  let wonShown = false;
  let overlayOpen = false;

  function powerLabel(val) {
    const exp = Math.round(Math.log2(val));
    return exp >= 2 ? `（2 的 ${exp} 次方）` : "";
  }

  function tileClass(value) {
    if (value === 0) return "tile empty";
    if (value > 2048) return "tile vbig";
    return `tile v${value}`;
  }

  function saveProgress(creditSolve = false) {
    try {
      localStorage.setItem(bestKey, String(bestScore));
      localStorage.setItem(bestTileKey, String(bestTile));
    } catch {}
    if (window.KidsShell) {
      const stars =
        bestTile >= 2048 ? 3 : bestTile >= 512 ? 2 : bestTile >= 128 ? 1 : 0;
      window.KidsShell.reportProgress(
        "2048",
        {
          completed: bestTile >= 128 ? 1 : 0,
          total: 1,
          best: bestScore,
          stars,
        },
        creditSolve,
      );
    }
  }

  function render() {
    boardEl.innerHTML = "";
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        const value = game.board[r][c];
        const tile = document.createElement("div");
        tile.className = tileClass(value);
        tile.textContent = value === 0 ? "" : String(value);
        boardEl.appendChild(tile);
      }
    }

    const curMax = game.maxTile || maxTileOf(game.board);
    scoreEl.textContent = String(game.score);
    bestEl.textContent = String(bestScore);
    if (maxTileEl) maxTileEl.textContent = String(curMax);
    if (bestTileEl) bestTileEl.textContent = String(bestTile);
    if (coachTipEl && strategyCoach) {
      coachTipEl.textContent = strategyCoach(game.board);
    }
    const canUndo =
      Array.isArray(game.history) &&
      game.history.length > 0 &&
      (game.undoLeft ?? 0) > 0;
    if (undoBtn) {
      undoBtn.disabled = !canUndo;
      undoBtn.textContent = `↩ 思考悔棋 (${game.undoLeft ?? 0})`;
    }
    if (overlayUndoEl) {
      overlayUndoEl.classList.toggle("hidden", !(game.over && canUndo));
    }
    renderOverlay();
  }

  function renderOverlay() {
    if (game.over) {
      overlayOpen = true;
      overlayTitleEl.textContent = `棋盘满啦 · 本局最高合成 ${game.maxTile || maxTileOf(game.board)}`;
      overlayContinueEl.classList.add("hidden");
      overlayEl.classList.remove("hidden");
      return;
    }
    if (game.won && !wonShown) {
      wonShown = true;
      overlayOpen = true;
      overlayTitleEl.textContent = "🎉 恭喜拼出 2048（2¹¹）！";
      overlayContinueEl.classList.remove("hidden");
      overlayEl.classList.remove("hidden");
      return;
    }
    if (!overlayOpen) {
      overlayEl.classList.add("hidden");
    }
  }

  function continueGame() {
    overlayOpen = false;
    overlayEl.classList.add("hidden");
  }

  function doUndo() {
    const next = undo(game);
    if (next === game) return;
    game = next;
    overlayOpen = false;
    overlayEl.classList.add("hidden");
    if (eqBannerEl) {
      eqBannerEl.textContent = `↩ 已悔棋！还剩 ${game.undoLeft} 次悔棋机会，重新选择滑动方向吧。`;
    }
    if (window.KidsAudio) window.KidsAudio.tap();
    render();
  }

  function restartGame() {
    game = createGame();
    highestAnnounced = 64;
    wonShown = false;
    overlayOpen = false;
    overlayContinueEl.classList.add("hidden");
    overlayEl.classList.add("hidden");
    if (eqBannerEl) {
      eqBannerEl.textContent = "🧮 等待第一次翻倍合并：2 + 2 = 4";
    }
    if (window.KidsAudio) window.KidsAudio.tap();
    render();
  }

  function tryMove(direction) {
    if (game.over || overlayOpen) {
      return;
    }
    game = move(game, direction);
    if (!game.moved) return;

    const curMax = game.maxTile || maxTileOf(game.board);
    let reachedMilestone = false;
    if (game.score > bestScore) bestScore = game.score;
    if (curMax > bestTile) bestTile = curMax;

    if (game.merges && game.merges.length) {
      const biggest = Math.max(...game.merges);
      const half = biggest / 2;
      if (eqBannerEl) {
        eqBannerEl.textContent =
          `✨ 翻倍算式：${half} + ${half} = ${biggest} ${powerLabel(biggest)}` +
          (game.merges.length > 1 ? `（本步连消 ${game.merges.length} 组！）` : "");
      }
      if (biggest >= 128 && biggest > highestAnnounced) {
        highestAnnounced = biggest;
        reachedMilestone = true;
        if (window.KidsShell) {
          const stars = biggest >= 2048 ? 3 : biggest >= 512 ? 2 : 1;
          window.KidsShell.celebrate(
            `解锁新数字 ${biggest}！`,
            `${half} + ${half} = ${biggest} ${powerLabel(biggest)}`,
            stars,
          );
        }
      } else if (window.KidsAudio) {
        window.KidsAudio.good();
      }
    } else if (window.KidsAudio) {
      window.KidsAudio.tap();
    }

    saveProgress(reachedMilestone);
    render();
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
    if ((event.key === "z" || event.key === "Z") && (event.metaKey || event.ctrlKey || !overlayOpen)) {
      if (event.key === "z" || event.key === "Z") {
        event.preventDefault();
        doUndo();
        return;
      }
    }
    const direction = mapKeyToDirection(event.key);
    if (!direction) {
      return;
    }
    event.preventDefault();
    tryMove(direction);
  });

  let startX = 0;
  let startY = 0;

  boardEl.addEventListener(
    "touchstart",
    (event) => {
      const touch = event.changedTouches[0];
      startX = touch.clientX;
      startY = touch.clientY;
    },
    { passive: true },
  );

  boardEl.addEventListener(
    "touchend",
    (event) => {
      const touch = event.changedTouches[0];
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;
      const minDistance = 26;

      if (Math.abs(deltaX) < minDistance && Math.abs(deltaY) < minDistance) {
        return;
      }
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        tryMove(deltaX > 0 ? "right" : "left");
      } else {
        tryMove(deltaY > 0 ? "down" : "up");
      }
    },
    { passive: true },
  );

  if (undoBtn) undoBtn.addEventListener("click", doUndo);
  if (overlayUndoEl) overlayUndoEl.addEventListener("click", doUndo);
  newGameBtn.addEventListener("click", restartGame);
  overlayActionEl.addEventListener("click", restartGame);
  overlayContinueEl.addEventListener("click", continueGame);

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle(document.getElementById("btn-row"));
  }
  saveProgress(false);
  render();
})();
