/* global LightsOutCore */
(function () {
  const { createGame, toggleCell } = LightsOutCore;

  const boardEl = document.getElementById("board");
  const movesEl = document.getElementById("moves");
  const statusEl = document.getElementById("status");
  const undoEl = document.getElementById("undo");
  const replayEl = document.getElementById("replay");
  const resetEl = document.getElementById("reset");

  let initialBoard = null;
  let game = null;
  let history = [];

  function cloneBoard(board) {
    return board.map((row) => row.slice());
  }

  function startNewPuzzle() {
    game = createGame();
    initialBoard = cloneBoard(game.board);
    history = [];
    render();
  }

  function replayPuzzle() {
    if (!initialBoard) return;
    game = createGame({ size: game.size, board: initialBoard });
    history = [];
    render();
  }

  function renderBoard() {
    boardEl.innerHTML = "";
    boardEl.style.setProperty("--grid-size", String(game.size));
    game.board.forEach((row, rowIndex) => {
      row.forEach((cell, colIndex) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = cell ? "light on" : "light";
        button.setAttribute("aria-label", `切换第 ${rowIndex + 1} 行第 ${colIndex + 1} 列`);
        button.addEventListener("click", () => {
          const next = toggleCell(game, rowIndex, colIndex);
          if (next !== game) {
            history.push(game);
            game = next;
            render();
          }
        });
        boardEl.appendChild(button);
      });
    });
  }

  function render() {
    movesEl.textContent = String(game.moves);
    statusEl.textContent = game.status === "won" ? "全部熄灭啦！" : "还有灯亮着";
    if (undoEl) undoEl.disabled = history.length === 0;
    renderBoard();
  }

  if (undoEl) {
    undoEl.addEventListener("click", () => {
      if (history.length === 0) return;
      game = history.pop();
      render();
    });
  }

  if (replayEl) {
    replayEl.addEventListener("click", replayPuzzle);
  }

  resetEl.addEventListener("click", startNewPuzzle);

  startNewPuzzle();
})();
