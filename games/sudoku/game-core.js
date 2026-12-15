(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SudokuCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const GEOM_CACHE = new Map();

  function geometryForLength(len) {
    if (GEOM_CACHE.has(len)) return GEOM_CACHE.get(len);
    let size = 4,
      boxR = 2,
      boxC = 2;
    if (len === 36) {
      size = 6;
      boxR = 2;
      boxC = 3;
    } else if (len === 81) {
      size = 9;
      boxR = 3;
      boxC = 3;
    } else if (len !== 16) {
      const s = Math.round(Math.sqrt(len));
      if (s * s === len) {
        size = s;
        boxR = Math.floor(Math.sqrt(s));
        boxC = Math.ceil(s / boxR);
      }
    }

    const groups = [];
    const groupMeta = [];
    for (let r = 0; r < size; r += 1) {
      const g = Array.from({ length: size }, (_, c) => r * size + c);
      groups.push(g);
      groupMeta.push({ indices: g, label: `第 ${r + 1} 行` });
    }
    for (let c = 0; c < size; c += 1) {
      const g = Array.from({ length: size }, (_, r) => r * size + c);
      groups.push(g);
      groupMeta.push({ indices: g, label: `第 ${c + 1} 列` });
    }
    for (let r = 0; r < size; r += boxR) {
      for (let c = 0; c < size; c += boxC) {
        const g = [];
        for (let dr = 0; dr < boxR; dr += 1) {
          for (let dc = 0; dc < boxC; dc += 1) {
            g.push((r + dr) * size + (c + dc));
          }
        }
        groups.push(g);
        groupMeta.push({ indices: g, label: `${boxR}×${boxC} 小宫` });
      }
    }

    const peers = Array.from({ length: size * size }, (_, i) => {
      const set = new Set();
      for (const g of groups) {
        if (g.includes(i)) {
          for (const j of g) {
            if (j !== i) set.add(j);
          }
        }
      }
      return [...set];
    });

    const values = Array.from({ length: size }, (_, k) => k + 1);
    const geom = { size, boxR, boxC, total: size * size, groups, groupMeta, peers, values };
    GEOM_CACHE.set(len, geom);
    return geom;
  }

  function candidates(cells, i) {
    const geom = geometryForLength(cells.length);
    const used = new Set();
    for (const j of geom.peers[i]) {
      if (cells[j]) used.add(cells[j]);
    }
    return geom.values.filter((n) => !used.has(n));
  }

  function conflicts(cells) {
    const geom = geometryForLength(cells.length);
    return [
      ...new Set(
        geom.groups.flatMap((g) =>
          g.filter((i) => cells[i] && g.some((j) => j !== i && cells[j] === cells[i]))
        )
      ),
    ];
  }

  function countSolutions(cells, limit = 2) {
    if (conflicts(cells).length) return 0;
    const empty = [];
    for (let i = 0; i < cells.length; i += 1) {
      if (cells[i] === 0) empty.push(i);
    }
    if (!empty.length) return 1;
    let bestIdx = empty[0];
    let bestCands = candidates(cells, bestIdx);
    for (let k = 1; k < empty.length && bestCands.length > 1; k += 1) {
      const c = candidates(cells, empty[k]);
      if (c.length < bestCands.length) {
        bestIdx = empty[k];
        bestCands = c;
      }
    }
    if (bestCands.length === 0) return 0;
    let total = 0;
    for (const v of bestCands) {
      const next = cells.slice();
      next[bestIdx] = v;
      total += countSolutions(next, limit - total);
      if (total >= limit) return limit;
    }
    return total;
  }

  function createGame(level) {
    const len = level.givens.length;
    return {
      level,
      size: geometryForLength(len).size,
      cells: level.givens.slice(),
      notes: Array.from({ length: len }, () => []),
      history: [],
      hintsUsed: 0,
      mistakes: 0,
      status: "playing",
    };
  }

  function setCell(s, i, v) {
    const geom = geometryForLength(s.cells.length);
    if (
      !Number.isInteger(i) ||
      i < 0 ||
      i >= geom.total ||
      !Number.isInteger(v) ||
      v < 0 ||
      v > geom.size ||
      s.level.givens[i] ||
      s.cells[i] === v
    )
      return s;
    const cells = s.cells.slice();
    cells[i] = v;
    const prevNotes = Array.isArray(s.notes)
      ? s.notes
      : Array.from({ length: geom.total }, () => []);
    const notes = prevNotes.map((arr, idx) => {
      if (idx === i && v !== 0) return [];
      if (v !== 0 && geom.peers[i].includes(idx)) {
        return arr.filter((n) => n !== v);
      }
      return arr.slice();
    });
    const wrong = v !== 0 && s.level.solution && v !== s.level.solution[i];
    return {
      ...s,
      cells,
      notes,
      mistakes: (s.mistakes || 0) + (wrong ? 1 : 0),
      history: [...s.history, s.cells],
      status: cells.every(Boolean) && !conflicts(cells).length ? "won" : "playing",
    };
  }

  function toggleNote(s, i, v) {
    const geom = geometryForLength(s.cells.length);
    if (
      s.status === "won" ||
      !Number.isInteger(i) ||
      i < 0 ||
      i >= geom.total ||
      !Number.isInteger(v) ||
      v < 1 ||
      v > geom.size ||
      s.level.givens[i] ||
      s.cells[i] !== 0
    ) {
      return s;
    }
    const prevNotes = Array.isArray(s.notes)
      ? s.notes
      : Array.from({ length: geom.total }, () => []);
    const cur = prevNotes[i] || [];
    const nextCellNotes = cur.includes(v)
      ? cur.filter((x) => x !== v)
      : [...cur, v].sort((a, b) => a - b);
    const notes = prevNotes.map((arr, idx) => (idx === i ? nextCellNotes : arr.slice()));
    return { ...s, notes };
  }

  function undo(s) {
    return s.history.length
      ? {
          ...s,
          cells: s.history.at(-1),
          history: s.history.slice(0, -1),
          status: "playing",
        }
      : s;
  }

  function getHint(s) {
    const geom = geometryForLength(s.cells.length);
    const coord = (idx) =>
      `第 ${Math.floor(idx / geom.size) + 1} 行第 ${(idx % geom.size) + 1} 列`;
    const bad = s.cells.findIndex((v, i) => v && v !== s.level.solution[i]);
    if (bad >= 0) {
      return {
        index: bad,
        reason: `${coord(bad)} 填的内容和线索有冲突，先清除再想想吧。`,
        text: "请先检查这个格子，可以清除后再试。",
      };
    }
    for (let i = 0; i < geom.total; i += 1) {
      if (!s.cells[i]) {
        const c = candidates(s.cells, i);
        if (c.length === 1) {
          return {
            index: i,
            value: c[0],
            reason: `看 ${coord(i)} 所在的行、列和小宫，其它数字都出现过了，这里只剩 1 种可能！`,
            text: "观察它所在的行、列和小宫，这里只剩一种可以放的图案。",
          };
        }
      }
    }
    for (const gm of geom.groupMeta) {
      const g = gm.indices;
      for (let v = 1; v <= geom.size; v += 1) {
        if (g.some((i) => s.cells[i] === v)) continue;
        const places = g.filter((i) => !s.cells[i] && candidates(s.cells, i).includes(v));
        if (places.length === 1) {
          return {
            index: places[0],
            value: v,
            reason: `观察${gm.label}，有一个数字只能放在 ${coord(places[0])}！`,
            text: "在这一行、列或小宫中，这个图案只有一个位置可以放。",
          };
        }
      }
    }
    return null;
  }

  function solvableByDeduction(givens, solution) {
    let s = createGame({ givens, solution });
    let guard = givens.length + 2;
    while (s.status !== "won" && guard > 0) {
      guard -= 1;
      const h = getHint(s);
      if (!h || !h.value) return false;
      s = setCell(s, h.index, h.value);
    }
    return s.status === "won";
  }

  function seededRng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleWith(arr, rng) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function generateSolvedGrid(size, boxR, boxC, rng) {
    const digits = shuffleWith(
      Array.from({ length: size }, (_, i) => i + 1),
      rng
    );
    const numRowBands = size / boxR;
    const numColStacks = size / boxC;
    const bandOrder = shuffleWith(
      Array.from({ length: numRowBands }, (_, i) => i),
      rng
    );
    const rowOrder = [];
    for (const b of bandOrder) {
      const inner = shuffleWith(
        Array.from({ length: boxR }, (_, i) => b * boxR + i),
        rng
      );
      rowOrder.push(...inner);
    }
    const stackOrder = shuffleWith(
      Array.from({ length: numColStacks }, (_, i) => i),
      rng
    );
    const colOrder = [];
    for (const st of stackOrder) {
      const inner = shuffleWith(
        Array.from({ length: boxC }, (_, i) => st * boxC + i),
        rng
      );
      colOrder.push(...inner);
    }

    const grid = new Array(size * size);
    for (let r = 0; r < size; r += 1) {
      const rr = rowOrder[r];
      for (let c = 0; c < size; c += 1) {
        const cc = colOrder[c];
        const raw = (rr * boxC + Math.floor(rr / boxR) + cc) % size;
        grid[r * size + c] = digits[raw];
      }
    }
    return grid;
  }

  function buildVerifiedPack(prefix, size, boxR, boxC, holeTargets, baseSeed) {
    return holeTargets.map((holes, idx) => {
      const rng = seededRng(baseSeed + idx * 131);
      const solution = generateSolvedGrid(size, boxR, boxC, rng);
      const givens = solution.slice();
      const order = shuffleWith(
        Array.from({ length: size * size }, (_, i) => i),
        rng
      );
      let removed = 0;
      for (const pos of order) {
        if (removed >= holes) break;
        const backup = givens[pos];
        givens[pos] = 0;
        if (solvableByDeduction(givens, solution)) {
          removed += 1;
        } else {
          givens[pos] = backup;
        }
      }
      return {
        id: `${prefix}-${String(idx + 1).padStart(2, "0")}`,
        size,
        givens,
        solution,
        instruction:
          size === 6
            ? `6×6 六宫数独（每行、每列、每个 2×3 宫填入 1～6 不重复）· 空 ${removed} 格`
            : `9×9 标准数独入门（每行、每列、每个 3×3 宫填入 1～9 不重复）· 空 ${removed} 格`,
      };
    });
  }

  const SIX_LEVELS = buildVerifiedPack(
    "sudoku6",
    6,
    2,
    3,
    [10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22],
    202606
  );

  const NINE_LEVELS = buildVerifiedPack(
    "sudoku9",
    9,
    3,
    3,
    [22, 26, 30, 33, 36, 39, 42, 45],
    202609
  );

  function starsFor(s) {
    if (s.status !== "won") return 0;
    if ((s.mistakes || 0) === 0 && (s.hintsUsed || 0) <= 1) return 3;
    if ((s.mistakes || 0) <= 2) return 2;
    return 1;
  }

  return {
    SIX_LEVELS,
    NINE_LEVELS,
    geometryForLength,
    createGame,
    setCell,
    clearCell: (s, i) => setCell(s, i, 0),
    toggleNote,
    undo,
    getHint,
    candidates,
    conflicts,
    countSolutions,
    starsFor,
  };
});
