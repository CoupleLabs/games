/* global TicTacToeCore */
(function () {
  const { createGame, makeMove } = TicTacToeCore;

  const boardEl = document.getElementById("board");
  const turnEl = document.getElementById("turn");
  const statusEl = document.getElementById("status");
  const restartBtn = document.getElementById("restart");

  let game = createGame();

  function statusText() {
    if (game.status === "won") {
      return `${game.winner} 获胜`;
    }
    if (game.status === "draw") {
      return "平局";
    }
    return "对局中";
  }

  function render() {
    const winSet = new Set(game.winningLine || []);
    boardEl.innerHTML = "";

    for (let i = 0; i < 9; i += 1) {
      const button = document.createElement("button");
      button.type = "button";
      const cls = ["cell"];
      if (game.board[i] === "X") cls.push("mark-x");
      if (game.board[i] === "O") cls.push("mark-o");
      if (winSet.has(i)) cls.push("win");
      button.className = cls.join(" ");
      button.textContent = game.board[i] || "";
      button.disabled = game.status !== "playing" || Boolean(game.board[i]);
      button.addEventListener("click", () => {
        game = makeMove(game, i);
        render();
      });
      boardEl.appendChild(button);
    }

    turnEl.textContent = game.status === "playing" ? game.current : "-";
    statusEl.textContent = statusText();
  }

  restartBtn.addEventListener("click", () => {
    game = createGame();
    render();
  });

  render();
})();
