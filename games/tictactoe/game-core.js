(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.TicTacToeCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  const WIN_LINES = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  function createGame() {
    return {
      board: Array(9).fill(null),
      current: "X",
      status: "playing",
      winner: null,
      winningLine: null,
    };
  }

  function findWin(board) {
    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], winningLine: line.slice() };
      }
    }
    return null;
  }

  function makeMove(game, index) {
    if (
      game.status !== "playing" ||
      !Number.isInteger(index) ||
      index < 0 ||
      index > 8 ||
      game.board[index]
    ) {
      return game;
    }

    const board = game.board.slice();
    board[index] = game.current;

    const win = findWin(board);
    if (win) {
      return {
        board,
        current: game.current,
        status: "won",
        winner: win.winner,
        winningLine: win.winningLine,
      };
    }

    if (board.every((cell) => cell !== null)) {
      return {
        board,
        current: game.current,
        status: "draw",
        winner: null,
        winningLine: null,
      };
    }

    return {
      board,
      current: game.current === "X" ? "O" : "X",
      status: "playing",
      winner: null,
      winningLine: null,
    };
  }

  return {
    createGame,
    makeMove,
  };
});
