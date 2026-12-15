(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.LightsOutCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";
  const SIZE = 5;
  const OFFSETS = [
    [0, 0],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  function createEmptyBoard(size = SIZE) {
    return Array.from({ length: size }, () => Array(size).fill(false));
  }

  function cloneBoard(board) {
    return board.map((row) => row.slice());
  }

  function inBounds(board, row, col) {
    return row >= 0 && col >= 0 && row < board.length && col < board[row].length;
  }

  function affectedCells(size, row, col) {
    const out = [];
    for (const [dr, dc] of OFFSETS) {
      const r = row + dr,
        c = col + dc;
      if (r >= 0 && c >= 0 && r < size && c < size) {
        out.push([r, c]);
      }
    }
    return out;
  }

  function toggleBoard(board, row, col) {
    if (!inBounds(board, row, col)) {
      return cloneBoard(board);
    }

    const next = cloneBoard(board);
    OFFSETS.forEach(([dr, dc]) => {
      const r = row + dr;
      const c = col + dc;
      if (inBounds(next, r, c)) {
        next[r][c] = !next[r][c];
      }
    });
    return next;
  }

  function isSolved(board) {
    return board.every((row) => row.every((cell) => cell === false));
  }

  function scrambleBoard(size = SIZE, randomFn = Math.random, moves = 10) {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      let board = createEmptyBoard(size);
      for (let i = 0; i < moves; i += 1) {
        const row = Math.min(size - 1, Math.floor(randomFn() * size));
        const col = Math.min(size - 1, Math.floor(randomFn() * size));
        board = toggleBoard(board, row, col);
      }
      if (!isSolved(board)) {
        return board;
      }
    }
    return toggleBoard(
      createEmptyBoard(size),
      Math.floor(size / 2),
      Math.floor(size / 2),
    );
  }

  // GF(2) Gaussian elimination solver with minimum-weight nullspace search
  function solveOptimal(board) {
    const size = board.length;
    const n = size * size;
    const rows = [];
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / size),
        c = i % size;
      let mask = 0;
      for (const [nr, nc] of affectedCells(size, r, c)) {
        mask |= 1 << (nr * size + nc);
      }
      rows.push({ mask, rhs: board[r][c] ? 1 : 0 });
    }

    const pivotCol = [];
    let rank = 0;
    for (let col = 0; col < n && rank < n; col++) {
      let sel = -1;
      for (let r = rank; r < n; r++) {
        if ((rows[r].mask >>> col) & 1) {
          sel = r;
          break;
        }
      }
      if (sel < 0) continue;
      [rows[rank], rows[sel]] = [rows[sel], rows[rank]];
      pivotCol[rank] = col;
      for (let r = 0; r < n; r++) {
        if (r !== rank && ((rows[r].mask >>> col) & 1)) {
          rows[r].mask ^= rows[rank].mask;
          rows[r].rhs ^= rows[rank].rhs;
        }
      }
      rank++;
    }

    for (let r = rank; r < n; r++) {
      if (rows[r].rhs !== 0) return null; // unsolvable configuration
    }

    const pivotSet = new Set(pivotCol);
    const freeCols = [];
    for (let col = 0; col < n; col++) {
      if (!pivotSet.has(col)) freeCols.push(col);
    }

    let bestSolution = null;
    const freeCombos = 1 << freeCols.length;
    for (let combo = 0; combo < freeCombos; combo++) {
      let xMask = 0;
      for (let k = 0; k < freeCols.length; k++) {
        if ((combo >>> k) & 1) xMask |= 1 << freeCols[k];
      }
      for (let r = rank - 1; r >= 0; r--) {
        const pCol = pivotCol[r];
        let val = rows[r].rhs;
        const other = rows[r].mask & ~(1 << pCol) & xMask;
        // parity of other
        let tmp = other;
        while (tmp) {
          val ^= 1;
          tmp &= tmp - 1;
        }
        if (val) xMask |= 1 << pCol;
      }
      const steps = [];
      for (let i = 0; i < n; i++) {
        if ((xMask >>> i) & 1) steps.push([Math.floor(i / size), i % size]);
      }
      if (!bestSolution || steps.length < bestSolution.length) {
        bestSolution = steps;
      }
    }
    return bestSolution || [];
  }

  function getHint(game) {
    if (!game || game.status !== "playing") return null;
    const sol = solveOptimal(game.board);
    if (!sol || !sol.length) return null;
    const [r, c] = sol[0];
    return {
      row: r,
      col: c,
      remaining: sol.length,
      text: `💡 最优只需 ${sol.length} 步！先按第 ${r + 1} 行第 ${c + 1} 列（黄框）——记住：同一个灯格按两次会互相抵消哦！`,
    };
  }

  function createGame(options = {}) {
    const size = Number.isInteger(options.size) ? options.size : SIZE;
    const defaultScramble = size === 3 ? 3 : size === 4 ? 5 : 9;
    const board = options.board
      ? cloneBoard(options.board)
      : scrambleBoard(size, options.randomFn, options.moves || defaultScramble);
    return {
      size,
      board,
      moves: 0,
      status: isSolved(board) ? "won" : "playing",
    };
  }

  function toggleCell(game, row, col) {
    if (game.status !== "playing" || !inBounds(game.board, row, col)) {
      return game;
    }

    const board = toggleBoard(game.board, row, col);
    return {
      ...game,
      board,
      moves: game.moves + 1,
      status: isSolved(board) ? "won" : "playing",
    };
  }

  return {
    SIZE,
    affectedCells,
    createEmptyBoard,
    createGame,
    isSolved,
    solveOptimal,
    getHint,
    toggleBoard,
    toggleCell,
  };
});
