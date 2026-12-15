(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SliderCore = factory();
})(globalThis, function () {
  "use strict";

  function neighbors(size, index) {
    const result = [];
    if (index >= size) result.push(index - size);
    if (index % size > 0) result.push(index - 1);
    if (index % size < size - 1) result.push(index + 1);
    if (index < size * (size - 1)) result.push(index + size);
    return result;
  }

  function solved(board) {
    return board.every((tile, i) => tile === (i + 1) % board.length);
  }

  function swap(board, a, b) {
    [board[a], board[b]] = [board[b], board[a]];
  }

  function createGame(size = 3, random = Math.random) {
    if (size !== 3 && size !== 4)
      throw new RangeError("Expected size 3 or 4");
    const board = Array.from(
      { length: size * size },
      (_, i) => (i + 1) % (size * size),
    );
    let blank = board.length - 1;
    let previous = -1;
    // A legal walk from the goal always has a reverse solution.
    for (let i = 0; i < board.length * 12; i++) {
      const choices = neighbors(size, blank).filter((n) => n !== previous);
      const next = choices[Math.floor(random() * choices.length)];
      swap(board, blank, next);
      previous = blank;
      blank = next;
    }
    if (solved(board)) swap(board, blank, blank - 1);
    return {
      size,
      board,
      initial: board,
      moves: 0,
      previous: null,
      won: false,
    };
  }

  function createWarmupGame(steps = 6, random = Math.random) {
    const size = 3;
    const board = Array.from({ length: 9 }, (_, i) => (i + 1) % 9);
    let blank = 8;
    let previous = -1;
    for (let i = 0; i < steps; i++) {
      const choices = neighbors(size, blank).filter((n) => n !== previous);
      const next = choices[Math.floor(random() * choices.length)];
      swap(board, blank, next);
      previous = blank;
      blank = next;
    }
    if (solved(board)) swap(board, blank, blank - 1);
    return {
      size,
      board,
      initial: board,
      moves: 0,
      previous: null,
      won: false,
    };
  }

  function move(state, index) {
    const blank = state.board.indexOf(0);
    if (state.won || !neighbors(state.size, blank).includes(index))
      return state;
    const board = state.board.slice();
    swap(board, blank, index);
    return {
      ...state,
      board,
      moves: state.moves + 1,
      previous: state,
      won: solved(board),
    };
  }

  function slideLine(state, index) {
    if (
      state.won ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= state.board.length
    ) {
      return state;
    }
    const size = state.size;
    const blank = state.board.indexOf(0);
    if (index === blank) return state;
    const br = Math.floor(blank / size),
      bc = blank % size,
      tr = Math.floor(index / size),
      tc = index % size;
    if (br !== tr && bc !== tc) return state;

    const step =
      br === tr ? (tc > bc ? 1 : -1) : tr > br ? size : -size;
    let cur = state;
    for (let pos = blank + step; ; pos += step) {
      cur = move(cur, pos);
      if (pos === index || cur.won) break;
    }
    return cur;
  }

  function undo(state) {
    return state.previous || state;
  }

  function restart(state) {
    return {
      ...state,
      board: state.initial,
      moves: 0,
      previous: null,
      won: false,
    };
  }

  function manhattan(board, size) {
    let sum = 0;
    for (let i = 0; i < board.length; i++) {
      const v = board[i];
      if (!v) continue;
      const gr = Math.floor((v - 1) / size),
        gc = (v - 1) % size,
        r = Math.floor(i / size),
        c = i % size;
      sum += Math.abs(r - gr) + Math.abs(c - gc);
    }
    return sum;
  }

  function stageCoach(state) {
    if (state.won) return "🎉 所有数字都按顺序排好啦！";
    const { board, size } = state;
    const row1Ok = Array.from({ length: size }, (_, c) => board[c] === c + 1).every(
      Boolean,
    );
    if (!row1Ok) {
      const nums = Array.from({ length: size }, (_, c) => c + 1).join("、");
      return `🎯 第一阶段：先把最上面一排拼成「${nums}」（绿色代表已就位）！提示：最后两格要一前一后像小火车转进去。`;
    }
    if (size === 4) {
      const row2Ok = [4, 5, 6, 7].every((idx) => board[idx] === idx + 1);
      if (!row2Ok) {
        return "🎯 第二阶段：第 1 行已经锁好别动它！现在把第 2 行拼成「5、6、7、8」。";
      }
    }
    return "🎯 冲刺阶段：只剩最后两行啦！让剩下的数字绕着空格顺时针或逆时针转圈，很快就能归位！";
  }

  function solve3x3Next(board) {
    if (solved(board)) return null;
    const startKey = board.join(",");
    const goalKey = "1,2,3,4,5,6,7,8,0";
    // Min-heap A* search (3x3 8-puzzle solves in a few hundred expansions)
    const heap = [];
    const push = (node) => {
      heap.push(node);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p].f <= heap[i].f) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        while (true) {
          let l = i * 2 + 1,
            r = l + 1,
            m = i;
          if (l < heap.length && heap[l].f < heap[m].f) m = l;
          if (r < heap.length && heap[r].f < heap[m].f) m = r;
          if (m === i) break;
          [heap[i], heap[m]] = [heap[m], heap[i]];
          i = m;
        }
      }
      return top;
    };

    const bestG = new Map([[startKey, 0]]);
    push({
      board,
      blank: board.indexOf(0),
      g: 0,
      f: manhattan(board, 3),
      firstIndex: -1,
    });

    let expansions = 0;
    while (heap.length && expansions < 8000) {
      const cur = pop();
      expansions++;
      for (const nb of neighbors(3, cur.blank)) {
        const nextB = cur.board.slice();
        swap(nextB, cur.blank, nb);
        const firstIdx = cur.firstIndex >= 0 ? cur.firstIndex : nb;
        const k = nextB.join(",");
        if (k === goalKey) return firstIdx;
        const g = cur.g + 1;
        if (g < (bestG.get(k) ?? Infinity)) {
          bestG.set(k, g);
          push({
            board: nextB,
            blank: nb,
            g,
            f: g + manhattan(nextB, 3) * 1.2,
            firstIndex: firstIdx,
          });
        }
      }
    }
    return null;
  }

  function solve4x4GreedyNext(state) {
    const { board, size } = state;
    const prevBlank = state.previous ? state.previous.board.indexOf(0) : -1;
    // Stage-weighted heuristic: heavily reward keeping top completed rows intact and reducing distance of next target tile
    const row1Ok = [0, 1, 2, 3].every((i) => board[i] === i + 1);
    const row2Ok = row1Ok && [4, 5, 6, 7].every((i) => board[i] === i + 1);
    const lockedCount = row2Ok ? 8 : row1Ok ? 4 : 0;
    let focusTile = 1;
    for (let t = 1; t < 16; t++) {
      if (board[t - 1] !== t) {
        focusTile = t;
        break;
      }
    }

    const scoreBoard = (b) => {
      let penalty = 0;
      for (let i = 0; i < lockedCount; i++) {
        if (b[i] !== i + 1) penalty += 200;
      }
      const blankIdx = b.indexOf(0);
      const focusIdx = b.indexOf(focusTile);
      const fr = Math.floor(focusIdx / size),
        fc = focusIdx % size,
        gr = Math.floor((focusTile - 1) / size),
        gc = (focusTile - 1) % size,
        br = Math.floor(blankIdx / size),
        bc = blankIdx % size;
      penalty += (Math.abs(fr - gr) + Math.abs(fc - gc)) * 12;
      penalty += (Math.abs(br - fr) + Math.abs(bc - fc)) * 3;
      penalty += manhattan(b, size) * 2;
      return penalty;
    };

    // Depth-5 beam search to escape local bumps
    let beam = [
      {
        board,
        blank: board.indexOf(0),
        prev: prevBlank,
        firstIndex: -1,
        cost: scoreBoard(board),
      },
    ];
    for (let depth = 0; depth < 6; depth++) {
      const nextBeam = [];
      for (const node of beam) {
        for (const nb of neighbors(4, node.blank)) {
          if (nb === node.prev) continue;
          const nbBoard = node.board.slice();
          swap(nbBoard, node.blank, nb);
          const firstIndex = node.firstIndex >= 0 ? node.firstIndex : nb;
          if (solved(nbBoard)) return firstIndex;
          nextBeam.push({
            board: nbBoard,
            blank: nb,
            prev: node.blank,
            firstIndex,
            cost: scoreBoard(nbBoard),
          });
        }
      }
      if (!nextBeam.length) break;
      nextBeam.sort((a, b) => a.cost - b.cost);
      beam = nextBeam.slice(0, 24);
    }
    return beam[0]?.firstIndex >= 0
      ? beam[0].firstIndex
      : neighbors(4, board.indexOf(0))[0];
  }

  function getHint(state) {
    if (!state || state.won) return null;
    const idx =
      state.size === 3
        ? solve3x3Next(state.board)
        : solve4x4GreedyNext(state);
    if (idx === null || idx === undefined || idx < 0) return null;
    const tile = state.board[idx];
    return {
      index: idx,
      tile,
      text: `💡 试试点击闪烁的数字「${tile}」把它滑进空格！`,
    };
  }

  return {
    createGame,
    createWarmupGame,
    move,
    slideLine,
    undo,
    restart,
    neighbors,
    stageCoach,
    getHint,
  };
});
