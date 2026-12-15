/* global LightsOutCore */
(function () {
  const { createGame, toggleCell, affectedCells, solveOptimal, getHint } =
    LightsOutCore;

  const boardEl = document.getElementById("board");
  const movesEl = document.getElementById("moves");
  const optimalEl = document.getElementById("optimal-moves");
  const statusEl = document.getElementById("status");
  const coachMsgEl = document.getElementById("coach-msg");
  const undoEl = document.getElementById("undo");
  const hintBtnEl = document.getElementById("hint-btn");
  const replayEl = document.getElementById("replay");
  const resetEl = document.getElementById("reset");

  const progressKey = "mini-games:lightsout:progress:v1";
  let wins = { 3: 0, 4: 0, 5: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(progressKey) || "{}");
    if (raw && typeof raw === "object") wins = { ...wins, ...raw };
  } catch {}

  let currentSize = 3;
  let initialBoard = null;
  let initialOptimal = 1;
  let game = null;
  let history = [];
  let hintCell = null;
  let hintUsed = false;
  let celebrated = false;

  function cloneBoard(board) {
    return board.map((row) => row.slice());
  }

  function saveProgress(creditSolve) {
    try {
      localStorage.setItem(progressKey, JSON.stringify(wins));
    } catch {}
    if (window.KidsShell) {
      const done = [3, 4, 5].filter((s) => wins[s] > 0).length;
      window.KidsShell.reportProgress(
        "lightsout",
        {
          completed: done,
          total: 3,
          stars: done * 3,
        },
        creditSolve,
      );
    }
  }

  function startNewPuzzle() {
    const scramble = currentSize === 3 ? 3 : currentSize === 4 ? 5 : 8;
    game = createGame({ size: currentSize, moves: scramble });
    initialBoard = cloneBoard(game.board);
    const optSol = solveOptimal ? solveOptimal(initialBoard) : null;
    initialOptimal = optSol && optSol.length ? optSol.length : scramble;
    history = [];
    hintCell = null;
    hintUsed = false;
    celebrated = false;
    if (coachMsgEl) {
      coachMsgEl.textContent = `💡 本题最少只需 ${initialOptimal} 步就能全部熄灭！把鼠标移到灯格上可预览十字影响范围。`;
    }
    render();
  }

  function replayPuzzle() {
    if (!initialBoard) return;
    game = createGame({ size: game.size, board: initialBoard });
    history = [];
    hintCell = null;
    celebrated = false;
    if (window.KidsAudio) window.KidsAudio.tap();
    render();
  }

  function highlightCross(r, c, on) {
    const coords = affectedCells ? affectedCells(game.size, r, c) : [[r, c]];
    for (const [nr, nc] of coords) {
      const idx = nr * game.size + nc;
      const el = boardEl.children[idx];
      if (el) el.classList.toggle("cross-preview", on);
    }
  }

  function renderBoard() {
    boardEl.innerHTML = "";
    boardEl.style.setProperty("--grid-size", String(game.size));
    game.board.forEach((row, rowIndex) => {
      row.forEach((cell, colIndex) => {
        const button = document.createElement("button");
        button.type = "button";
        const isHint =
          hintCell && hintCell.row === rowIndex && hintCell.col === colIndex;
        button.className =
          (cell ? "light on" : "light") + (isHint ? " hint-target" : "");
        button.textContent = cell ? "💡" : "·";
        button.setAttribute(
          "aria-label",
          `切换第 ${rowIndex + 1} 行第 ${colIndex + 1} 列`,
        );
        button.addEventListener("pointerenter", () =>
          highlightCross(rowIndex, colIndex, true),
        );
        button.addEventListener("pointerleave", () =>
          highlightCross(rowIndex, colIndex, false),
        );
        button.addEventListener("focus", () =>
          highlightCross(rowIndex, colIndex, true),
        );
        button.addEventListener("blur", () =>
          highlightCross(rowIndex, colIndex, false),
        );
        button.addEventListener("click", () => {
          const next = toggleCell(game, rowIndex, colIndex);
          if (next !== game) {
            history.push(game);
            game = next;
            hintCell = null;
            if (game.status === "won" && !celebrated) {
              celebrated = true;
              wins[currentSize] = (wins[currentSize] || 0) + 1;
              saveProgress(true);
              const stars =
                !hintUsed && game.moves <= initialOptimal
                  ? 3
                  : game.moves <= initialOptimal + 3
                    ? 2
                    : 1;
              if (coachMsgEl) {
                coachMsgEl.textContent = `🎉 全部熄灭！共用了 ${game.moves} 步（最优 ${initialOptimal} 步）${window.KidsShell ? window.KidsShell.starString(stars) : ""}！`;
              }
              if (window.KidsShell) {
                window.KidsShell.celebrate(
                  `${currentSize}×${currentSize} 熄灯成功！`,
                  `用时 ${game.moves} 步 · 最优 ${initialOptimal} 步`,
                  stars,
                );
              }
            } else if (window.KidsAudio) {
              window.KidsAudio.flip();
            }
            render();
          }
        });
        boardEl.appendChild(button);
      });
    });
  }

  function render() {
    movesEl.textContent = String(game.moves);
    if (optimalEl) optimalEl.textContent = String(initialOptimal);
    const litCount = game.board.flat().filter(Boolean).length;
    statusEl.textContent =
      game.status === "won" ? "全部熄灭 🎉" : `还亮 ${litCount} 盏`;
    if (undoEl) undoEl.disabled = history.length === 0;
    renderBoard();
  }

  document.querySelectorAll(".size-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentSize = Number(btn.dataset.size);
      document
        .querySelectorAll(".size-btn")
        .forEach((b) => b.classList.toggle("active", b === btn));
      if (window.KidsAudio) window.KidsAudio.tap();
      startNewPuzzle();
    });
  });

  if (undoEl) {
    undoEl.addEventListener("click", () => {
      if (history.length === 0) return;
      game = history.pop();
      hintCell = null;
      if (window.KidsAudio) window.KidsAudio.tap();
      render();
    });
  }

  if (hintBtnEl) {
    hintBtnEl.addEventListener("click", () => {
      if (game.status !== "playing") return;
      const h = getHint ? getHint(game) : null;
      if (!h) return;
      hintCell = h;
      hintUsed = true;
      if (window.KidsAudio) window.KidsAudio.hint();
      if (coachMsgEl) coachMsgEl.textContent = h.text;
      render();
    });
  }

  if (replayEl) {
    replayEl.addEventListener("click", replayPuzzle);
  }

  resetEl.addEventListener("click", () => {
    if (window.KidsAudio) window.KidsAudio.tap();
    startNewPuzzle();
  });

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle(document.getElementById("actions-bar"));
  }
  saveProgress(false);
  startNewPuzzle();
})();
