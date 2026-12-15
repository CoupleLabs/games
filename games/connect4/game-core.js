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

  const LEVELS = ["easy", "normal", "hard"];
  const CENTER_ORDER = [3, 2, 4, 1, 5, 0, 6];
  const EASY_WEIGHTS = [1, 2, 3, 4, 3, 2, 1];
  const WINDOWS = (function buildWindows() {
    const list = [];
    // horizontal
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c <= COLS - 4; c += 1) {
        list.push([[r, c], [r, c + 1], [r, c + 2], [r, c + 3]]);
      }
    }
    // vertical
    for (let c = 0; c < COLS; c += 1) {
      for (let r = 0; r <= ROWS - 4; r += 1) {
        list.push([[r, c], [r + 1, c], [r + 2, c], [r + 3, c]]);
      }
    }
    // diagonal down-right
    for (let r = 0; r <= ROWS - 4; r += 1) {
      for (let c = 0; c <= COLS - 4; c += 1) {
        list.push([[r, c], [r + 1, c + 1], [r + 2, c + 2], [r + 3, c + 3]]);
      }
    }
    // diagonal up-right
    for (let r = 3; r < ROWS; r += 1) {
      for (let c = 0; c <= COLS - 4; c += 1) {
        list.push([[r, c], [r - 1, c + 1], [r - 2, c + 2], [r - 3, c + 3]]);
      }
    }
    return list;
  })();

  function other(mark) {
    return mark === "R" ? "Y" : "R";
  }

  function legalColumns(board) {
    const cols = [];
    for (let c = 0; c < COLS; c += 1) {
      if (board[0][c] === null) cols.push(c);
    }
    return cols;
  }

  function winningColumns(game, mark) {
    const legal = legalColumns(game.board);
    const probe = { ...game, status: "playing", current: mark };
    const wins = [];
    for (const c of legal) {
      if (dropDisc(probe, c).status === "won") {
        wins.push(c);
      }
    }
    return wins;
  }

  function unsafeColumns(game) {
    const legal = legalColumns(game.board);
    const unsafe = [];
    for (const c of legal) {
      const next = dropDisc(game, c);
      if (next.status === "playing" && winningColumns(next, next.current).length > 0) {
        unsafe.push(c);
      }
    }
    return unsafe;
  }

  function evaluate(board, mark) {
    const opp = other(mark);
    let score = 0;
    for (let r = 0; r < ROWS; r += 1) {
      if (board[r][3] === mark) score += 3;
    }
    for (let i = 0; i < WINDOWS.length; i += 1) {
      const w = WINDOWS[i];
      let m = 0;
      let o = 0;
      for (let k = 0; k < 4; k += 1) {
        const v = board[w[k][0]][w[k][1]];
        if (v === mark) m += 1;
        else if (v === opp) o += 1;
      }
      if (o === 0) {
        if (m === 3) score += 5;
        else if (m === 2) score += 2;
      } else if (m === 0) {
        if (o === 3) score -= 4;
        else if (o === 2) score -= 1;
      }
    }
    return score;
  }

  function negamax(game, depth, alpha, beta, allowedCols) {
    const mark = game.current;
    const cols = allowedCols
      ? CENTER_ORDER.filter((c) => allowedCols.includes(c))
      : CENTER_ORDER.filter((c) => game.board[0][c] === null);

    if (cols.length === 0) {
      return { score: 0, col: null };
    }

    let bestScore = -Infinity;
    let bestCol = cols[0];

    for (let i = 0; i < cols.length; i += 1) {
      const c = cols[i];
      const next = dropDisc(game, c);
      let score;
      if (next.status === "won") {
        score = 100000 + depth;
      } else if (next.status === "draw") {
        score = 0;
      } else if (depth <= 1) {
        score = evaluate(next.board, mark);
      } else {
        score = -negamax(next, depth - 1, -beta, -alpha, null).score;
      }

      if (score > bestScore) {
        bestScore = score;
        bestCol = c;
      }
      if (score > alpha) {
        alpha = score;
      }
      if (alpha >= beta) {
        break;
      }
    }

    return { score: bestScore, col: bestCol };
  }

  function pickWeighted(cols, rng) {
    let total = 0;
    for (const c of cols) total += EASY_WEIGHTS[c] || 1;
    let r = rng() * total;
    for (const c of cols) {
      r -= EASY_WEIGHTS[c] || 1;
      if (r < 0) return c;
    }
    return cols[cols.length - 1];
  }

  function chooseMove(game, level = "easy", rng = Math.random) {
    if (game.status !== "playing") return null;
    const legal = legalColumns(game.board);
    if (legal.length === 0) return null;

    const myWins = winningColumns(game, game.current);
    if (myWins.length > 0) return myWins[0];

    const opp = other(game.current);
    const block = winningColumns(game, opp);

    if (level === "easy") {
      if (block.length > 0 && rng() < 0.5) return block[0];
      return pickWeighted(legal, rng);
    }

    if (block.length > 0) return block[0];

    const unsafe = new Set(unsafeColumns(game));
    const safe = legal.filter((c) => !unsafe.has(c));
    const candidates = safe.length > 0 ? safe : legal;

    const depth = level === "hard" ? 6 : 3;
    return negamax(game, depth, -Infinity, Infinity, candidates).col;
  }

  function hintFor(game) {
    if (game.status !== "playing") return null;
    const legal = legalColumns(game.board);
    if (legal.length === 0) return null;

    const myWins = winningColumns(game, game.current);
    if (myWins.length > 0) {
      return {
        col: myWins[0],
        kind: "win",
        text: "这一列能直接连成 4 颗，赢啦！",
      };
    }

    const opp = other(game.current);
    const block = winningColumns(game, opp);
    if (block.length > 0) {
      return {
        col: block[0],
        kind: "block",
        text: "小心！对方下这一列就赢了，快堵住",
      };
    }

    const unsafe = unsafeColumns(game);
    const col = chooseMove(game, "normal");
    if (unsafe.length > 0) {
      return {
        col,
        kind: "safe",
        text: `别下第 ${unsafe[0] + 1} 列（会给对方搭梯子），试试第 ${col + 1} 列`,
      };
    }
    return {
      col,
      kind: "safe",
      text: `中间的列能连成 4 的方向最多，试试第 ${col + 1} 列`,
    };
  }

  return {
    LEVELS,
    createGame,
    dropDisc,
    legalColumns,
    winningColumns,
    unsafeColumns,
    evaluate,
    chooseMove,
    hintFor,
  };
});
