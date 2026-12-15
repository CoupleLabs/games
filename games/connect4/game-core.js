(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Connect4Core = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  const ROWS = 6;
  const COLS = 7;
  const DIRECTIONS = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];

  function createBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  }

  function createGame() {
    return {
      rows: ROWS,
      cols: COLS,
      board: createBoard(),
      current: "R",
      status: "playing",
      winner: null,
      winningCells: null,
    };
  }

  function inBounds(r, c) {
    return r >= 0 && c >= 0 && r < ROWS && c < COLS;
  }

  function collectDirection(board, row, col, dr, dc, mark) {
    const cells = [];
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c) && board[r][c] === mark) {
      cells.push([r, c]);
      r += dr;
      c += dc;
    }
    return cells;
  }

  function findWinningCells(board, row, col, mark) {
    for (const [dr, dc] of DIRECTIONS) {
      const backward = collectDirection(board, row, col, -dr, -dc, mark).reverse();
      const forward = collectDirection(board, row, col, dr, dc, mark);
      const line = [...backward, [row, col], ...forward];
      if (line.length >= 4) {
        return line.slice(0, 4);
      }
    }
    return null;
  }

  function boardFull(board) {
    return board[0].every((cell) => cell !== null);
  }

  function dropDisc(game, col) {
    if (game.status !== "playing" || !Number.isInteger(col) || col < 0 || col >= COLS) {
      return game;
    }

    let targetRow = -1;
    for (let row = ROWS - 1; row >= 0; row -= 1) {
      if (game.board[row][col] === null) {
        targetRow = row;
        break;
      }
    }

    if (targetRow === -1) {
      return game;
    }

    const board = game.board.map((row) => row.slice());
    board[targetRow][col] = game.current;

    const winningCells = findWinningCells(board, targetRow, col, game.current);
    if (winningCells) {
      return {
        ...game,
        board,
        status: "won",
        winner: game.current,
        winningCells,
      };
    }

    if (boardFull(board)) {
      return {
        ...game,
        board,
        status: "draw",
        winner: null,
        winningCells: null,
      };
    }

    return {
      ...game,
      board,
      current: game.current === "R" ? "Y" : "R",
      winningCells: null,
    };
  }

  return {
    createGame,
    dropDisc,
  };
});
