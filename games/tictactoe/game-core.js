(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.TicTacToeCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  const LEVELS = ["easy", "normal", "hard"];
  const MOVE_ORDER = [4, 0, 2, 6, 8, 1, 3, 5, 7];
  const CORNERS = [0, 2, 6, 8];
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

  function other(mark) {
    return mark === "X" ? "O" : "X";
  }

  function createGame(options = {}) {
    const variant = options && options.variant === "vanish" ? "vanish" : "classic";
    return {
      board: Array(9).fill(null),
      current: "X",
      status: "playing",
      winner: null,
      winningLine: null,
      variant,
      moves: { X: [], O: [] },
      removed: null,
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

    const variant = game.variant === "vanish" ? "vanish" : "classic";
    const prevMoves = game.moves || { X: [], O: [] };
    const moves = {
      X: prevMoves.X.slice(),
      O: prevMoves.O.slice(),
    };

    const board = game.board.slice();
    board[index] = game.current;
    moves[game.current].push(index);

    let removed = null;
    if (variant === "vanish" && moves[game.current].length > 3) {
      removed = moves[game.current].shift();
      board[removed] = null;
    }

    const win = findWin(board);
    if (win) {
      return {
        ...game,
        board,
        current: game.current,
        status: "won",
        winner: win.winner,
        winningLine: win.winningLine,
        variant,
        moves,
        removed,
      };
    }

    if (variant === "classic" && board.every((cell) => cell !== null)) {
      return {
        ...game,
        board,
        current: game.current,
        status: "draw",
        winner: null,
        winningLine: null,
        variant,
        moves,
        removed,
      };
    }

    return {
      ...game,
      board,
      current: other(game.current),
      status: "playing",
      winner: null,
      winningLine: null,
      variant,
      moves,
      removed,
    };
  }

  function nextToVanish(game) {
    if (
      game.variant === "vanish" &&
      game.status === "playing" &&
      game.moves &&
      game.moves[game.current] &&
      game.moves[game.current].length === 3
    ) {
      return game.moves[game.current][0];
    }
    return null;
  }

  function emptyCells(board) {
    const cells = [];
    for (let i = 0; i < 9; i += 1) {
      if (board[i] === null) cells.push(i);
    }
    return cells;
  }

  function winningMoves(game, mark) {
    const probe = { ...game, status: "playing", current: mark };
    const wins = [];
    for (const i of MOVE_ORDER) {
      if (game.board[i] !== null) continue;
      if (makeMove(probe, i).status === "won") {
        wins.push(i);
      }
    }
    return wins;
  }

  function minimax(game, aiMark, depth, maxDepth, alpha, beta) {
    if (game.status === "won") {
      return game.winner === aiMark ? 10 - depth : depth - 10;
    }
    if (game.status === "draw" || depth >= maxDepth) {
      return 0;
    }

    const maximizing = game.current === aiMark;
    if (maximizing) {
      let best = -Infinity;
      for (const i of MOVE_ORDER) {
        if (game.board[i] !== null) continue;
        const score = minimax(makeMove(game, i), aiMark, depth + 1, maxDepth, alpha, beta);
        if (score > best) best = score;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    }

    let best = Infinity;
    for (const i of MOVE_ORDER) {
      if (game.board[i] !== null) continue;
      const score = minimax(makeMove(game, i), aiMark, depth + 1, maxDepth, alpha, beta);
      if (score < best) best = score;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
    return best;
  }

  function chooseMove(game, level = "easy", rng = Math.random) {
    if (game.status !== "playing") return null;
    const empties = emptyCells(game.board);
    if (empties.length === 0) return null;

    const myWins = winningMoves(game, game.current);
    const oppWins = winningMoves(game, other(game.current));

    if (level === "easy") {
      if (myWins.length > 0 && rng() < 0.7) return myWins[0];
      return empties[Math.floor(rng() * empties.length)];
    }

    if (level === "normal") {
      if (myWins.length > 0) return myWins[0];
      if (oppWins.length > 0) return oppWins[0];
      if (game.board[4] === null) return 4;
      const openCorners = CORNERS.filter((c) => game.board[c] === null);
      if (openCorners.length > 0) {
        return openCorners[Math.floor(rng() * openCorners.length)];
      }
      return empties[Math.floor(rng() * empties.length)];
    }

    const aiMark = game.current;
    const maxDepth = game.variant === "vanish" ? 8 : 9;
    let bestScore = -Infinity;
    let bestMove = null;
    for (const i of MOVE_ORDER) {
      if (game.board[i] !== null) continue;
      const score = minimax(makeMove(game, i), aiMark, 1, maxDepth, -Infinity, Infinity);
      if (score > bestScore) {
        bestScore = score;
        bestMove = i;
      }
    }
    return bestMove;
  }

  function countTwoInARowThreats(board, mark) {
    let threats = 0;
    for (const line of WIN_LINES) {
      let m = 0;
      let empty = 0;
      for (const idx of line) {
        if (board[idx] === mark) m += 1;
        else if (board[idx] === null) empty += 1;
      }
      if (m === 2 && empty === 1) threats += 1;
    }
    return threats;
  }

  function findForkMove(game) {
    if (game.variant !== "classic") return null;
    for (const i of MOVE_ORDER) {
      if (game.board[i] !== null) continue;
      const board = game.board.slice();
      board[i] = game.current;
      if (countTwoInARowThreats(board, game.current) >= 2) {
        return i;
      }
    }
    return null;
  }

  function hintFor(game) {
    if (game.status !== "playing") return null;
    const empties = emptyCells(game.board);
    if (empties.length === 0) return null;

    const myWins = winningMoves(game, game.current);
    if (myWins.length > 0) {
      return {
        index: myWins[0],
        kind: "win",
        text: "这里能连成 3 个，直接获胜！",
      };
    }

    const oppWins = winningMoves(game, other(game.current));
    if (oppWins.length > 0) {
      return {
        index: oppWins[0],
        kind: "block",
        text: "小心！对手下这里就赢了，快堵住",
      };
    }

    const fork = findForkMove(game);
    if (fork !== null) {
      return {
        index: fork,
        kind: "fork",
        text: "这一步能同时做出两条「差一个就赢」的线——双杀！",
      };
    }

    if (game.board[4] === null) {
      return {
        index: 4,
        kind: "center",
        text: "中间格连着 4 条线，是最好的位置",
      };
    }

    const openCorner = CORNERS.find((c) => game.board[c] === null);
    if (openCorner !== undefined) {
      return {
        index: openCorner,
        kind: "corner",
        text: "角上连着 3 条线，也是好位置",
      };
    }

    return {
      index: empties[0],
      kind: "move",
      text: "试试这里",
    };
  }

  return {
    LEVELS,
    createGame,
    makeMove,
    nextToVanish,
    chooseMove,
    hintFor,
  };
});
