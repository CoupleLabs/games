(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ReversiCore = factory();
})(globalThis, function () {
  "use strict";
  const BLACK = 1,
    WHITE = -1;
  const directions = [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [0, -1],
    [0, 1],
    [1, -1],
    [1, 0],
    [1, 1],
  ];

  function boardSize(board) {
    const n = Math.round(Math.sqrt(board.length));
    return n === 6 ? 6 : 8;
  }

  function createGame(size = 8) {
    const n = size === 6 ? 6 : 8;
    const board = Array(n * n).fill(0);
    const mid = n / 2;
    board[(mid - 1) * n + (mid - 1)] = WHITE;
    board[mid * n + mid] = WHITE;
    board[(mid - 1) * n + mid] = BLACK;
    board[mid * n + (mid - 1)] = BLACK;
    return {
      size: n,
      board,
      turn: BLACK,
      passed: null,
      last: null,
      over: false,
    };
  }

  function flips(board, index, side) {
    const n = boardSize(board);
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= n * n ||
      board[index] !== 0
    )
      return [];
    const result = [];
    for (const [dr, dc] of directions) {
      let r = Math.floor(index / n) + dr,
        c = (index % n) + dc;
      const line = [];
      while (r >= 0 && r < n && c >= 0 && c < n) {
        const i = r * n + c;
        if (board[i] !== -side) {
          if (board[i] === side) result.push(...line);
          break;
        }
        line.push(i);
        r += dr;
        c += dc;
      }
    }
    return result;
  }

  function legalMoves(board, side) {
    const moves = [];
    for (let i = 0; i < board.length; i++) {
      if (flips(board, i, side).length) moves.push(i);
    }
    return moves;
  }

  function play(state, index) {
    if (state.over) return state;
    const side = state.turn;
    const captured = flips(state.board, index, side);
    if (!captured.length) return state;
    const board = state.board.slice();
    board[index] = side;
    for (const cell of captured) board[cell] = side;
    const opponentCanPlay = legalMoves(board, -side).length > 0;
    const over = !opponentCanPlay && !legalMoves(board, side).length;
    return {
      size: state.size || boardSize(board),
      board,
      last: index,
      over,
      turn: over ? null : opponentCanPlay ? -side : side,
      passed: !opponentCanPlay && !over ? -side : null,
    };
  }

  function score(board) {
    const black = board.filter((v) => v === BLACK).length;
    const white = board.filter((v) => v === WHITE).length;
    return { black, white, winner: Math.sign(black - white) };
  }

  function cornerCells(n) {
    return [0, n - 1, n * (n - 1), n * n - 1];
  }

  function dangerNextToEmptyCorner(board, index) {
    const n = boardSize(board);
    const r = Math.floor(index / n),
      c = index % n;
    const cornerTriples = [
      [0, 0, 0],
      [0, n - 1, n - 1],
      [n - 1, 0, n * (n - 1)],
      [n - 1, n - 1, n * n - 1],
    ];
    for (const [cr, cc, cIdx] of cornerTriples) {
      if (board[cIdx] !== 0) continue;
      const dr = Math.abs(r - cr),
        dc = Math.abs(c - cc);
      if (dr <= 1 && dc <= 1 && dr + dc > 0) {
        return dr === 1 && dc === 1 ? 2 : 1; // 2 = X-square, 1 = C-square
      }
    }
    return 0;
  }

  // 3-tier AI: "easy" (greedy flip count), "normal" (corners + mobility), "hard" (corners + X/C trap avoidance + mobility)
  function chooseMove(state, difficulty = "hard") {
    if (state.over) return null;
    const side = state.turn;
    const n = state.size || boardSize(state.board);
    const corners = cornerCells(n);
    const moves = legalMoves(state.board, side);
    if (!moves.length) return null;

    if (difficulty === "easy") {
      // Beginner greedy AI: picks the move that flips the most discs immediately!
      let best = moves[0],
        mostFlips = -1;
      for (const idx of moves) {
        const cnt = flips(state.board, idx, side).length;
        if (cnt > mostFlips) {
          mostFlips = cnt;
          best = idx;
        }
      }
      return best;
    }

    let best = null,
      highest = -Infinity;
    for (const index of moves) {
      const next = play(state, index);
      const { black, white } = score(next.board);
      const diff = (black - white) * side;
      const cornerScore = corners.reduce(
        (sum, i) => sum + next.board[i] * side,
        0,
      );
      const mobility =
        legalMoves(next.board, side).length -
        legalMoves(next.board, -side).length;
      const trapPenalty =
        difficulty === "hard"
          ? dangerNextToEmptyCorner(state.board, index) * 32
          : 0;
      const r = Math.floor(index / n),
        c = index % n;
      const isEdge = r === 0 || r === n - 1 || c === 0 || c === n - 1 ? 8 : 0;
      const value = next.over
        ? Math.sign(diff) * 10000 + diff
        : cornerScore * 110 + mobility * 5 + isEdge - trapPenalty + diff;
      if (value > highest) {
        highest = value;
        best = index;
      }
    }
    return best;
  }

  function explainHint(state) {
    if (!state || state.over) return null;
    const n = state.size || boardSize(state.board);
    const corners = cornerCells(n);
    const pick = chooseMove(state, "hard");
    if (pick === null) return null;
    const r = Math.floor(pick / n) + 1,
      c = (pick % n) + 1;
    const flipCnt = flips(state.board, pick, state.turn).length;
    if (corners.includes(pick)) {
      return {
        index: pick,
        text: `💡 黄金占角！快下第 ${r} 行第 ${c} 列（可翻 ${flipCnt} 颗）：角落里的棋子永远不会被对方夹住翻回去！`,
      };
    }
    const danger = dangerNextToEmptyCorner(state.board, pick);
    if (danger === 0) {
      const isEdge = r === 1 || r === n || c === 1 || c === n;
      return {
        index: pick,
        text: isEdge
          ? `💡 安全占边：推荐第 ${r} 行第 ${c} 列（可翻 ${flipCnt} 颗），既稳住边线，又没把角落送给对手！`
          : `💡 稳健控场：推荐第 ${r} 行第 ${c} 列（可翻 ${flipCnt} 颗），避开了空角落旁边的危险陷阱格！`,
      };
    }
    return {
      index: pick,
      text: `💡 当前推荐第 ${r} 行第 ${c} 列（可翻 ${flipCnt} 颗）。`,
    };
  }

  return {
    BLACK,
    WHITE,
    createGame,
    flips,
    legalMoves,
    play,
    score,
    chooseMove,
    explainHint,
  };
});
