(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.MinesweeperCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";
  const NEIGHBORS = [
    [-1, -1],
    [-1, 0],
    [-1, 1],
    [0, -1],
    [0, 1],
    [1, -1],
    [1, 0],
    [1, 1],
  ];

  function inBounds(rows, cols, r, c) {
    return r >= 0 && c >= 0 && r < rows && c < cols;
  }

  function cloneCells(cells) {
    return cells.map((row) => row.map((cell) => ({ ...cell })));
  }

  function makeMineSet(rows, cols, mines, randomFn, minePositions, excludedSet) {
    const total = rows * cols;
    const picks = new Set();

    if (Array.isArray(minePositions)) {
      for (const idx of minePositions) {
        if (Number.isInteger(idx) && idx >= 0 && idx < total) {
          picks.add(idx);
        }
        if (picks.size >= mines) {
          break;
        }
      }
      return picks;
    }

    const pool = [];
    for (let i = 0; i < total; i += 1) {
      if (!excludedSet || !excludedSet.has(i)) {
        pool.push(i);
      }
    }
    while (picks.size < mines && pool.length > 0) {
      const raw = Math.floor(randomFn() * pool.length);
      const idx = Math.max(0, Math.min(pool.length - 1, raw));
      picks.add(pool[idx]);
      pool.splice(idx, 1);
    }
    return picks;
  }

  function createCells(rows, cols, mineSet) {
    const cells = [];

    for (let r = 0; r < rows; r += 1) {
      const row = [];
      for (let c = 0; c < cols; c += 1) {
        const index = r * cols + c;
        row.push({
          mine: mineSet.has(index),
          revealed: false,
          flagged: false,
          adjacent: 0,
        });
      }
      cells.push(row);
    }

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (cells[r][c].mine) {
          continue;
        }

        let adjacent = 0;
        for (const [dr, dc] of NEIGHBORS) {
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(rows, cols, nr, nc) && cells[nr][nc].mine) {
            adjacent += 1;
          }
        }
        cells[r][c].adjacent = adjacent;
      }
    }

    return cells;
  }

  function countRevealedSafe(cells) {
    let count = 0;
    for (const row of cells) {
      for (const cell of row) {
        if (cell.revealed && !cell.mine) {
          count += 1;
        }
      }
    }
    return count;
  }

  function countFlags(cells) {
    let count = 0;
    for (const row of cells) {
      for (const cell of row) {
        if (cell.flagged) {
          count += 1;
        }
      }
    }
    return count;
  }

  function createGame(options) {
    const {
      rows = 9,
      cols = 9,
      mines = 10,
      shields = 0,
      randomFn = Math.random,
      minePositions = null,
      safeFirstClick = false,
    } = options || {};
    const mineCount = Math.max(1, Math.min(mines, rows * cols - 1));
    const deferMines = Boolean(safeFirstClick) && !Array.isArray(minePositions);
    const mineSet = deferMines
      ? new Set()
      : makeMineSet(rows, cols, mineCount, randomFn, minePositions);
    const cells = createCells(rows, cols, mineSet);

    return {
      rows,
      cols,
      mines: mineCount,
      shields: Math.max(0, Math.floor(shields)),
      shieldTriggered: null,
      cells,
      status: "playing",
      revealedSafe: 0,
      flagsUsed: 0,
      pendingMines: deferMines,
      randomFn,
    };
  }

  function toggleFlag(game, row, col) {
    if (
      game.status !== "playing" ||
      !inBounds(game.rows, game.cols, row, col)
    ) {
      return game;
    }

    const current = game.cells[row][col];
    if (current.revealed) {
      return game;
    }

    const cells = cloneCells(game.cells);
    cells[row][col].flagged = !cells[row][col].flagged;

    return {
      ...game,
      shieldTriggered: null,
      cells,
      flagsUsed: countFlags(cells),
    };
  }

  function revealFlood(cells, rows, cols, startR, startC) {
    const queue = [[startR, startC]];
    const seen = new Set();

    while (queue.length > 0) {
      const [r, c] = queue.shift();
      const key = `${r}:${c}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);

      const cell = cells[r][c];
      if (cell.revealed || cell.flagged) {
        continue;
      }

      cell.revealed = true;
      if (cell.mine || cell.adjacent > 0) {
        continue;
      }

      for (const [dr, dc] of NEIGHBORS) {
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(rows, cols, nr, nc)) {
          queue.push([nr, nc]);
        }
      }
    }
  }

  function buildSafeExclusions(rows, cols, row, col, mines) {
    const zone = new Set([row * cols + col]);
    for (const [dr, dc] of NEIGHBORS) {
      const nr = row + dr;
      const nc = col + dc;
      if (inBounds(rows, cols, nr, nc)) {
        zone.add(nr * cols + nc);
      }
    }
    if (rows * cols - zone.size >= mines) {
      return zone;
    }
    return new Set([row * cols + col]);
  }

  function revealCell(game, row, col) {
    if (
      game.status !== "playing" ||
      !inBounds(game.rows, game.cols, row, col)
    ) {
      return game;
    }

    const start = game.cells[row][col];
    if (start.revealed || start.flagged) {
      return game;
    }

    let cells;
    let pendingMines = Boolean(game.pendingMines);
    if (pendingMines) {
      const excluded = buildSafeExclusions(
        game.rows,
        game.cols,
        row,
        col,
        game.mines,
      );
      const rand =
        typeof game.randomFn === "function" ? game.randomFn : Math.random;
      const mineSet = makeMineSet(
        game.rows,
        game.cols,
        game.mines,
        rand,
        null,
        excluded,
      );
      cells = createCells(game.rows, game.cols, mineSet);
      for (let r = 0; r < game.rows; r += 1) {
        for (let c = 0; c < game.cols; c += 1) {
          cells[r][c].flagged = game.cells[r][c].flagged;
        }
      }
      pendingMines = false;
    } else {
      cells = cloneCells(game.cells);
    }
    const cell = cells[row][col];

    if (cell.mine) {
      if ((game.shields || 0) > 0) {
        cell.flagged = true;
        return {
          ...game,
          cells,
          pendingMines,
          shields: game.shields - 1,
          shieldTriggered: [row, col],
          flagsUsed: countFlags(cells),
        };
      }
      cell.revealed = true;
      for (const line of cells) {
        for (const item of line) {
          if (item.mine) {
            item.revealed = true;
          }
        }
      }

      return {
        ...game,
        cells,
        pendingMines,
        shieldTriggered: null,
        status: "lost",
        revealedSafe: countRevealedSafe(cells),
        flagsUsed: countFlags(cells),
      };
    }

    revealFlood(cells, game.rows, game.cols, row, col);
    const revealedSafe = countRevealedSafe(cells);
    const target = game.rows * game.cols - game.mines;

    return {
      ...game,
      cells,
      pendingMines,
      shieldTriggered: null,
      revealedSafe,
      flagsUsed: countFlags(cells),
      status: revealedSafe >= target ? "won" : "playing",
    };
  }

  function chordCell(game, row, col) {
    if (
      game.status !== "playing" ||
      !inBounds(game.rows, game.cols, row, col)
    ) {
      return game;
    }
    const center = game.cells[row][col];
    if (!center.revealed || center.mine || center.adjacent <= 0) {
      return game;
    }
    let flags = 0;
    const toOpen = [];
    for (const [dr, dc] of NEIGHBORS) {
      const nr = row + dr,
        nc = col + dc;
      if (!inBounds(game.rows, game.cols, nr, nc)) continue;
      const nb = game.cells[nr][nc];
      if (nb.flagged) flags += 1;
      else if (!nb.revealed) toOpen.push([nr, nc]);
    }
    if (flags !== center.adjacent || !toOpen.length) return game;
    let next = game;
    for (const [nr, nc] of toOpen) {
      next = revealCell(next, nr, nc);
      if (next.status !== "playing") break;
    }
    return next;
  }

  function deduceHint(game) {
    if (!game || game.status !== "playing") return null;
    if (game.pendingMines || game.revealedSafe === 0) {
      const cr = Math.floor(game.rows / 2);
      const cc = Math.floor(game.cols / 2);
      return {
        kind: "opening",
        target: [cr, cc],
        source: null,
        text: `💡 第一步绝对安全！先揭开正中央的第 ${cr + 1} 行第 ${cc + 1} 列（绿框）打开局面吧！`,
      };
    }

    // 1. Check any misplaced flag on a safe cell
    for (let r = 0; r < game.rows; r++) {
      for (let c = 0; c < game.cols; c++) {
        const cell = game.cells[r][c];
        if (cell.flagged && !cell.mine) {
          return {
            kind: "wrong_flag",
            target: [r, c],
            source: null,
            text: `⚠️ 小心！第 ${r + 1} 行第 ${c + 1} 列的旗子插错啦（那里没有地雷），先取消这面旗才能正确推理哦！`,
          };
        }
      }
    }

    // Collect frontier constraints from revealed number cells
    const clues = [];
    for (let r = 0; r < game.rows; r++) {
      for (let c = 0; c < game.cols; c++) {
        const cell = game.cells[r][c];
        if (!cell.revealed || cell.mine || cell.adjacent <= 0) continue;
        let flags = 0;
        const hidden = [];
        for (const [dr, dc] of NEIGHBORS) {
          const nr = r + dr,
            nc = c + dc;
          if (!inBounds(game.rows, game.cols, nr, nc)) continue;
          const nb = game.cells[nr][nc];
          if (nb.flagged) flags += 1;
          else if (!nb.revealed) hidden.push([nr, nc]);
        }
        if (!hidden.length) continue;
        const rem = cell.adjacent - flags;
        if (rem === 0) {
          const [tr, tc] = hidden[0];
          return {
            kind: "safe",
            target: [tr, tc],
            source: [r, c],
            text: `💡 看第 ${r + 1} 行第 ${c + 1} 列的数字「${cell.adjacent}」：周围已插满 ${flags} 面旗，剩下的绿框格（第 ${tr + 1} 行第 ${tc + 1} 列）一定安全！`,
          };
        }
        if (rem === hidden.length) {
          const [tr, tc] = hidden[0];
          return {
            kind: "mine",
            target: [tr, tc],
            source: [r, c],
            text: `💡 看第 ${r + 1} 行第 ${c + 1} 列的数字「${cell.adjacent}」：还差 ${rem} 颗雷，而周围只剩 ${hidden.length} 个未开格，所以黄框格一定是地雷，快插旗 ⚑！`,
          };
        }
        clues.push({
          r,
          c,
          num: cell.adjacent,
          rem,
          hidden,
          keys: new Set(hidden.map(([hr, hc]) => `${hr}:${hc}`)),
        });
      }
    }

    // 2. Pairwise subset deduction (A subset of B)
    for (let i = 0; i < clues.length; i++) {
      const a = clues[i];
      for (let j = 0; j < clues.length; j++) {
        if (i === j) continue;
        const b = clues[j];
        if (a.hidden.length >= b.hidden.length) continue;
        const isSubset = a.hidden.every(([hr, hc]) => b.keys.has(`${hr}:${hc}`));
        if (!isSubset) continue;
        const diff = b.hidden.filter(([hr, hc]) => !a.keys.has(`${hr}:${hc}`));
        if (!diff.length) continue;
        if (a.rem === b.rem) {
          const [tr, tc] = diff[0];
          return {
            kind: "safe",
            target: [tr, tc],
            source: [b.r, b.c],
            text: `💡 进阶推理：(${a.r + 1},${a.c + 1}) 周围未开格都在 (${b.r + 1},${b.c + 1}) 范围内且剩余雷数相同（${a.rem} 颗），所以多出来的绿框格一定安全！`,
          };
        }
        if (b.rem - a.rem === diff.length) {
          const [tr, tc] = diff[0];
          return {
            kind: "mine",
            target: [tr, tc],
            source: [b.r, b.c],
            text: `💡 进阶推理：比较 (${a.r + 1},${a.c + 1}) 和 (${b.r + 1},${b.c + 1}) 的重合区域，多出来的 ${diff.length} 格正好装下多出的 ${b.rem - a.rem} 颗雷，黄框格必是地雷 ⚑！`,
          };
        }
      }
    }

    // 3. No pure deduction available: rescue with a guaranteed safe unrevealed cell
    for (const cl of clues) {
      const safePick = cl.hidden.find(([hr, hc]) => !game.cells[hr][hc].mine);
      if (safePick) {
        return {
          kind: "rescue_safe",
          target: safePick,
          source: [cl.r, cl.c],
          text: `🛡️ 当前线索还不够唯一确定，探测器已帮你探明第 ${safePick[0] + 1} 行第 ${safePick[1] + 1} 列（绿框）安全无雷，揭开它获取新数字线索吧！`,
        };
      }
    }
    for (let r = 0; r < game.rows; r++) {
      for (let c = 0; c < game.cols; c++) {
        const cell = game.cells[r][c];
        if (!cell.revealed && !cell.flagged && !cell.mine) {
          return {
            kind: "rescue_safe",
            target: [r, c],
            source: null,
            text: `🛡️ 探测器已标出第 ${r + 1} 行第 ${c + 1} 列（绿框）安全无雷，揭开它继续推理！`,
          };
        }
      }
    }
    return null;
  }

  return {
    createGame,
    toggleFlag,
    revealCell,
    chordCell,
    deduceHint,
  };
});
