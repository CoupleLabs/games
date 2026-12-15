/* global Connect4Core */
(function () {
  const { createGame, dropDisc } = Connect4Core;
  const boardEl = document.getElementById("board");
  const turnEl = document.getElementById("turn");
  const statusEl = document.getElementById("status");
  const undoBtn = document.getElementById("undo");
  const restartBtn = document.getElementById("restart");

  let game = createGame();
  let history = [];

  function turnText(mark) {
    if (mark === "R") return "红方";
    if (mark === "Y") return "黄方";
    return "-";
  }

  function statusText() {
    if (game.status === "won") return `${turnText(game.winner)}获胜`;
    if (game.status === "draw") return "平局";
    return "对局中";
  }

  function render() {
    const winSet = new Set((game.winningCells || []).map(([r, c]) => `${r}:${c}`));
    boardEl.innerHTML = "";
    for (let r = 0; r < game.rows; r += 1) {
      for (let c = 0; c < game.cols; c += 1) {
        const value = game.board[r][c];
        const button = document.createElement("button");
        button.type = "button";
        const cls = ["cell"];
        if (value) cls.push(value.toLowerCase());
        if (winSet.has(`${r}:${c}`)) cls.push("win");
        button.className = cls.join(" ");
        button.ariaLabel = `第 ${c + 1} 列，第 ${r + 1} 行`;
        button.disabled = game.status !== "playing";
        button.addEventListener("click", () => {
          const next = dropDisc(game, c);
          if (next !== game) {
            history.push(game);
            game = next;
            render();
          }
        });
        boardEl.appendChild(button);
      }
    }
    turnEl.textContent = game.status === "playing" ? turnText(game.current) : "-";
    statusEl.textContent = statusText();
    if (undoBtn) {
      undoBtn.disabled = history.length === 0;
    }
  }

  if (undoBtn) {
    undoBtn.addEventListener("click", () => {
      if (history.length === 0) return;
      game = history.pop();
      render();
    });
  }

  restartBtn.addEventListener("click", () => {
    game = createGame();
    history = [];
    render();
  });

  render();
})();
