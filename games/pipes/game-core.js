(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PipeCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const DIRS = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -1],
  ];

  const EXTRA_LEVELS = [
    {
      id: "pipes-extra-01",
      title: "双路浇灌",
      size: 5,
      source: 5,
      goal: 9,
      cells: [
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 10, rotation: 0, locked: true },
        { mask: 14, rotation: 1, locked: false },
        { mask: 10, rotation: 1, locked: false },
        { mask: 14, rotation: 3, locked: false },
        { mask: 10, rotation: 0, locked: true },
        { mask: 0, rotation: 0, locked: false },
        { mask: 3, rotation: 3, locked: false },
        { mask: 10, rotation: 1, locked: false },
        { mask: 9, rotation: 2, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
      ],
      solution: Array(25).fill(0),
      instruction: "进阶 1「双路浇灌」：出现三通分叉管啦！两条支路都要闭合并把水送到花园，不能留任何漏水口。",
    },
    {
      id: "pipes-extra-02",
      title: "花园喷泉网",
      size: 5,
      source: 10,
      goal: 14,
      cells: [
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 6, rotation: 2, locked: false },
        { mask: 14, rotation: 3, locked: false },
        { mask: 12, rotation: 1, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 10, rotation: 0, locked: true },
        { mask: 11, rotation: 1, locked:false },
        { mask: 13, rotation: 2, locked: false },
        { mask: 7, rotation: 3, locked: false },
        { mask: 10, rotation: 0, locked: true },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 3, rotation: 1, locked: false },
        { mask: 9, rotation: 2, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
      ],
      solution: Array(25).fill(0),
      instruction: "进阶 2「花园喷泉网」：上下两圈喷泉环路通过四个三通管汇合，注意外边缘不能有朝外的开口！",
    },
    {
      id: "pipes-extra-03",
      title: "十字分流站",
      size: 5,
      source: 0,
      goal: 24,
      cells: [
        { mask: 10, rotation: 0, locked: true },
        { mask: 10, rotation: 1, locked: false },
        { mask: 12, rotation: 2, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 7, rotation: 1, locked: false },
        { mask: 12, rotation: 2, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 6, rotation: 2, locked: false },
        { mask: 15, rotation: 0, locked: false },
        { mask: 9, rotation: 1, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 3, rotation: 1, locked: false },
        { mask: 13, rotation: 2, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 3, rotation: 1, locked: false },
        { mask: 10, rotation: 1, locked: false },
        { mask: 10, rotation: 0, locked: true },
      ],
      solution: Array(25).fill(0),
      instruction: "进阶 3「十字分流站」：正中央有一根四向十字管，它的上下左右四个方向都必须接通！",
    },
    {
      id: "pipes-extra-04",
      title: "环岛水渠",
      size: 5,
      source: 5,
      goal: 19,
      cells: [
        { mask: 0, rotation: 0, locked: false },
        { mask: 6, rotation: 2, locked: false },
        { mask: 10, rotation: 3, locked: false },
        { mask: 12, rotation: 1, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 10, rotation: 0, locked: true },
        { mask: 11, rotation: 1, locked: false },
        { mask: 14, rotation: 2, locked: false },
        { mask: 13, rotation: 3, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 7, rotation: 1, locked: false },
        { mask: 13, rotation: 2, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 3, rotation: 3, locked: false },
        { mask: 11, rotation: 1, locked: false },
        { mask: 10, rotation: 0, locked: true },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
      ],
      solution: Array(25).fill(0),
      instruction: "进阶 4「环岛水渠」：先确定最外圈弯管的朝向，再往内推理三通管！",
    },
    {
      id: "pipes-extra-05",
      title: "温室双循环",
      size: 5,
      source: 15,
      goal: 9,
      cells: [
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 6, rotation: 2, locked: false },
        { mask: 14, rotation: 3, locked: false },
        { mask: 14, rotation: 1, locked: false },
        { mask: 10, rotation: 0, locked: true },
        { mask: 0, rotation: 0, locked: false },
        { mask: 7, rotation: 1, locked: false },
        { mask: 15, rotation: 0, locked: false },
        { mask: 9, rotation: 3, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 10, rotation: 0, locked: true },
        { mask: 11, rotation: 3, locked: false },
        { mask: 9, rotation: 1, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
      ],
      solution: Array(25).fill(0),
      instruction: "进阶 5「温室双循环」：从左下角抽水送到右上角温室，中心十字管连接四个花坛！",
    },
    {
      id: "pipes-extra-06",
      title: "总工程师管网",
      size: 5,
      source: 10,
      goal: 14,
      cells: [
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 6, rotation: 2, locked: false },
        { mask: 14, rotation: 3, locked: false },
        { mask: 14, rotation: 1, locked: false },
        { mask: 14, rotation: 2, locked: false },
        { mask: 12, rotation: 3, locked: false },
        { mask: 9, rotation: 0, locked: true },
        { mask: 7, rotation: 2, locked: false },
        { mask: 15, rotation: 0, locked: false },
        { mask: 13, rotation: 1, locked: false },
        { mask: 3, rotation: 0, locked: true },
        { mask: 0, rotation: 0, locked: false },
        { mask: 3, rotation: 1, locked: false },
        { mask: 11, rotation: 2, locked: false },
        { mask: 9, rotation: 3, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
        { mask: 0, rotation: 0, locked: false },
      ],
      solution: Array(25).fill(0),
      instruction: "进阶 6「总工程师管网」：13 根管道组成的双层网格系统，全部接通就能点亮花园大奖章！",
    },
  ];

  function mask(cell) {
    let m = cell.mask;
    for (let i = 0; i < cell.rotation; i++)
      m = ((m << 1) & 15) | ((m >> 3) & 1);
    return m;
  }

  function createGame(level) {
    return {
      level,
      cells: level.cells.map((c) => ({ ...c })),
      history: [],
      status: "playing",
    };
  }

  function rotateCell(s, i) {
    if (
      !Number.isInteger(i) ||
      !s.cells[i] ||
      s.cells[i].locked ||
      !s.cells[i].mask
    )
      return s;
    const cells = s.cells.map((c, j) =>
      j === i ? { ...c, rotation: (c.rotation + 1) % 4 } : c,
    );
    return { ...s, cells, history: [...s.history, s.cells], status: "playing" };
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

  function traceWater(s) {
    const n = s.level.size,
      queue = [s.level.source],
      seen = new Set(queue),
      leaks = [];
    for (let k = 0; k < queue.length; k++) {
      const i = queue[k],
        m = mask(s.cells[i]);
      for (let d = 0; d < 4; d++) {
        if (!(m & (1 << d))) continue;
        const [dr, dc] = DIRS[d],
          r = Math.floor(i / n) + dr,
          c = (i % n) + dc;
        if (r < 0 || c < 0 || r >= n || c >= n) {
          if (
            !(
              (i === s.level.source && d === 3) ||
              (i === s.level.goal && d === 1)
            )
          )
            leaks.push(i);
          continue;
        }
        const j = r * n + c;
        if (!(mask(s.cells[j]) & (1 << (d + 2) % 4))) {
          leaks.push(i);
          continue;
        }
        if (!seen.has(j)) {
          seen.add(j);
          queue.push(j);
        }
      }
    }
    return {
      path: queue,
      leaks: [...new Set(leaks)],
      won: seen.has(s.level.goal) && !leaks.length,
    };
  }

  function checkAnswer(s) {
    return { ...s, status: traceWater(s).won ? "won" : "playing" };
  }

  function needsRotation(cell, targetRot) {
    if (cell.locked || !cell.mask || cell.mask === 15) return false;
    if (targetRot === undefined || targetRot === null) return true;
    const curM = mask(cell);
    const goalM = mask({ ...cell, rotation: ((targetRot % 4) + 4) % 4 });
    return curM !== goalM;
  }

  function getHint(s) {
    const t = traceWater(s);
    if (t.won) return null;
    const n = s.level.size;
    const sol = Array.isArray(s.level.solution) ? s.level.solution : null;
    let pick = -1;

    // 1. Inspect leaking cells & their immediate unconnected neighbors, never picking locked cells
    for (const i of t.leaks) {
      if (!s.cells[i].locked && s.cells[i].mask && s.cells[i].mask !== 15) {
        if (!sol || needsRotation(s.cells[i], sol[i])) {
          pick = i;
          break;
        }
      }
      const m = mask(s.cells[i]);
      for (let d = 0; d < 4; d++) {
        if (!(m & (1 << d))) continue;
        const [dr, dc] = DIRS[d],
          r = Math.floor(i / n) + dr,
          c = (i % n) + dc;
        if (r < 0 || c < 0 || r >= n || c >= n) continue;
        const j = r * n + c;
        const opp = 1 << ((d + 2) % 4);
        if (
          s.cells[j] &&
          !s.cells[j].locked &&
          s.cells[j].mask &&
          s.cells[j].mask !== 15 &&
          !(mask(s.cells[j]) & opp)
        ) {
          pick = j;
          break;
        }
      }
      if (pick >= 0) break;
    }

    // 2. Fallback to solution mismatch on any rotatable cell
    if (pick < 0 && sol) {
      pick = s.cells.findIndex((c, idx) => needsRotation(c, sol[idx]));
    }
    // 3. Fallback to any rotatable cell in leaks or board
    if (pick < 0) {
      pick = t.leaks.find((idx) => !s.cells[idx].locked && s.cells[idx].mask);
    }
    if (pick === undefined || pick < 0) {
      pick = s.cells.findIndex((c) => !c.locked && c.mask && c.mask !== 15);
    }
    if (pick < 0) pick = s.level.source;

    const r = Math.floor(pick / n) + 1;
    const c = (pick % n) + 1;
    return {
      index: pick,
      text: `💡 看看第 ${r} 行第 ${c} 列（黄色虚线框）：它的管口还没和旁边对齐，点它旋转一下！`,
    };
  }

  function minRotations(level) {
    if (!Array.isArray(level?.cells)) return 1;
    let sum = 0;
    level.cells.forEach((c, i) => {
      if (c.locked || !c.mask || c.mask === 15) return;
      const goalRot = Array.isArray(level.solution) ? level.solution[i] || 0 : 0;
      const goalM = mask({ ...c, rotation: ((goalRot % 4) + 4) % 4 });
      for (let clicks = 0; clicks < 4; clicks++) {
        if (mask({ ...c, rotation: (c.rotation + clicks) % 4 }) === goalM) {
          sum += clicks;
          break;
        }
      }
    });
    return Math.max(1, sum);
  }

  function calcStars(moves, minMoves, hintUsed = false) {
    const m = Math.max(1, Number(minMoves) || 1);
    let stars = moves <= m + 2 ? 3 : moves <= m + 6 ? 2 : 1;
    if (hintUsed && stars === 3) stars = 2;
    return stars;
  }

  return {
    EXTRA_LEVELS,
    mask,
    createGame,
    rotateCell,
    undo,
    traceWater,
    checkAnswer,
    getHint,
    minRotations,
    calcStars,
  };
});
