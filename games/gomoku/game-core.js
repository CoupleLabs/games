(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.GomokuCore = factory();
})(globalThis, function () {
  "use strict";
  const SIZES = [9, 13, 15];
  const LEVELS = ["easy", "normal", "hard"];
  const AXES = [[1, 0], [0, 1], [1, 1], [1, -1]];

  function createGame(size = 9) {
    if (!SIZES.includes(size)) throw new RangeError("Unsupported board size");
    return { size, board: Array(size * size).fill(0), history: [], turn: 1, line: [], over: false };
  }

  function winningLine(board, size, index) {
    const row = Math.floor(index / size), col = index % size;
    for (const [dr, dc] of AXES) {
      const line = [index];
      for (const sign of [-1, 1]) {
        let r = row + dr * sign, c = col + dc * sign;
        while (r >= 0 && r < size && c >= 0 && c < size && board[r * size + c] === board[index]) {
          line.push(r * size + c);
          r += dr * sign;
          c += dc * sign;
        }
      }
      if (line.length >= 5) return line;
    }
    return [];
  }

  function play(state, index) {
    if (state.over || !Number.isInteger(index) || state.board[index] !== 0) return state;
    const board = state.board.slice();
    board[index] = state.turn;
    const line = winningLine(board, state.size, index);
    const history = [...state.history, index];
    const over = line.length > 0 || history.length === board.length;
    return { size: state.size, board, history, line, over, turn: over ? null : -state.turn };
  }

  function undo(state) {
    if (!state.history.length) return state;
    const index = state.history.at(-1);
    const board = state.board.slice();
    board[index] = 0;
    return {
      size: state.size, board, history: state.history.slice(0, -1),
      turn: state.board[index], over: false, line: [],
    };
  }

  function lineInfo(board, size, index, side, dr, dc) {
    const row = Math.floor(index / size);
    const col = index % size;
    let count = 1;
    let openEnds = 0;
    for (const sign of [-1, 1]) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < size && c >= 0 && c < size && board[r * size + c] === side) {
        count += 1;
        r += dr * sign;
        c += dc * sign;
      }
      if (r >= 0 && r < size && c >= 0 && c < size && board[r * size + c] === 0) {
        openEnds += 1;
      }
    }
    return { count, openEnds };
  }

  function shapeScore(count, open) {
    if (count >= 5) return 100000;
    if (open === 0) return 0;
    if (count === 4) return open === 2 ? 10000 : 1000;
    if (count === 3) return open === 2 ? 1000 : 100;
    if (count === 2) return open === 2 ? 100 : 10;
    return open === 2 ? 10 : 1;
  }

  function pointScore(board, size, index, side) {
    let total = 0;
    for (let a = 0; a < AXES.length; a += 1) {
      const [dr, dc] = AXES[a];
      const info = lineInfo(board, size, index, side, dr, dc);
      total += shapeScore(info.count, info.openEnds);
    }
    return total;
  }

  function candidates(board, size) {
    let hasStone = false;
    const seen = new Uint8Array(size * size);
    const list = [];
    for (let i = 0; i < board.length; i += 1) {
      if (board[i] === 0) continue;
      hasStone = true;
      const r0 = Math.floor(i / size);
      const c0 = i % size;
      const rMin = Math.max(0, r0 - 2);
      const rMax = Math.min(size - 1, r0 + 2);
      const cMin = Math.max(0, c0 - 2);
      const cMax = Math.min(size - 1, c0 + 2);
      for (let r = rMin; r <= rMax; r += 1) {
        for (let c = cMin; c <= cMax; c += 1) {
          const idx = r * size + c;
          if (board[idx] === 0 && !seen[idx]) {
            seen[idx] = 1;
            list.push(idx);
          }
        }
      }
    }
    if (!hasStone) {
      const mid = Math.floor(size / 2);
      return [mid * size + mid];
    }
    return list;
  }

  function threats(board, size, side) {
    const cands = candidates(board, size);
    const win = [];
    const four = [];
    for (let k = 0; k < cands.length; k += 1) {
      const idx = cands[k];
      let isWin = false;
      let isFour = false;
      for (let a = 0; a < AXES.length; a += 1) {
        const [dr, dc] = AXES[a];
        const info = lineInfo(board, size, idx, side, dr, dc);
        if (info.count >= 5) {
          isWin = true;
          break;
        }
        if (info.count === 4 && info.openEnds === 2) {
          isFour = true;
        }
      }
      if (isWin) win.push(idx);
      else if (isFour) four.push(idx);
    }
    return { win, four };
  }

  function evalCandidate(board, size, idx, side) {
    const mid = Math.floor(size / 2);
    const r = Math.floor(idx / size);
    const c = idx % size;
    const dist = Math.abs(r - mid) + Math.abs(c - mid);
    return pointScore(board, size, idx, side) + 0.9 * pointScore(board, size, idx, -side) - 0.01 * dist;
  }

  function chooseMove(state, level = "easy", rng = Math.random) {
    if (state.over || !state.turn) return null;
    const { board, size, turn: me } = state;
    const cands = candidates(board, size);
    if (cands.length === 0) return null;

    const myThreats = threats(board, size, me);
    if (myThreats.win.length > 0) return myThreats.win[0];

    const oppThreats = threats(board, size, -me);

    const scored = cands.map((idx) => ({
      index: idx,
      total: evalCandidate(board, size, idx, me),
    }));
    scored.sort((a, b) => b.total - a.total);

    if (level === "easy") {
      if (oppThreats.win.length > 0 && rng() < 0.6) return oppThreats.win[0];
      const pool = scored.slice(0, Math.min(6, scored.length));
      return pool[Math.floor(rng() * pool.length)].index;
    }

    if (oppThreats.win.length > 0) return oppThreats.win[0];

    if (level === "normal") {
      return scored[0].index;
    }

    // hard: 2-ply lookahead over top 8 candidates
    const top = scored.slice(0, Math.min(8, scored.length));
    const simBoard = board.slice();
    let bestScore = -Infinity;
    let bestIdx = top[0].index;

    for (let i = 0; i < top.length; i += 1) {
      const cand = top[i];
      simBoard[cand.index] = me;
      const nextCands = candidates(simBoard, size);
      let oppBest = 0;
      for (let j = 0; j < nextCands.length; j += 1) {
        const val = evalCandidate(simBoard, size, nextCands[j], -me);
        if (val > oppBest) oppBest = val;
      }
      simBoard[cand.index] = 0;
      const net = cand.total - 0.5 * oppBest;
      if (net > bestScore) {
        bestScore = net;
        bestIdx = cand.index;
      }
    }

    return bestIdx;
  }

  function hintFor(state) {
    if (state.over || !state.turn) return null;
    const { board, size, turn: me } = state;
    const myThreats = threats(board, size, me);
    if (myThreats.win.length > 0) {
      return { index: myThreats.win[0], kind: "win", text: "这里能连成五子，赢啦！" };
    }
    const oppThreats = threats(board, size, -me);
    if (oppThreats.win.length > 0) {
      return { index: oppThreats.win[0], kind: "block", text: "快堵住！对方再下这里就连成五子" };
    }
    if (myThreats.four.length > 0) {
      return { index: myThreats.four[0], kind: "four", text: "这里能做出「活四」，对方堵不住两头" };
    }
    if (oppThreats.four.length > 0) {
      return {
        index: oppThreats.four[0],
        kind: "block-three",
        text: "堵住对方的「活三」，不然他会变成活四",
      };
    }
    const idx = chooseMove(state, "normal");
    if (idx === null) return null;
    return { index: idx, kind: "normal", text: "这里进可攻、退可守" };
  }

  return {
    SIZES,
    LEVELS,
    createGame,
    play,
    undo,
    lineInfo,
    shapeScore,
    pointScore,
    candidates,
    threats,
    chooseMove,
    hintFor,
  };
});
