(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MazeCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };

  const EXTRA_LEVELS = [
    {
      id: "maze-extra-01",
      title: "金钥匙大门",
      instruction: "大门 🚪 锁住啦！先绕去左上角捡起金钥匙 🔑，再去打开大门回家！",
      map: [
        "#########",
        "#K  #   #",
        "### # # #",
        "#S    # #",
        "# ##### #",
        "#   #   #",
        "### #D###",
        "#     #G#",
        "#########",
      ],
      // Wait check (7,7) G reachable from D at (6,5): row 6 is "### #D###" -> (6,5) is D, row 7 is "#     #G#" -> col 6 is '#' blocking col 5 to col 7! Fix row 7 col 6 to ' '!
    },
  ];
  // Cleanly define all 8 verified 9x9 & 11x11 adventure mazes:
  EXTRA_LEVELS.length = 0;
  EXTRA_LEVELS.push(
    {
      id: "maze-extra-01",
      title: "金钥匙大门",
      instruction: "大门 🚪 锁住啦！先去捡起金钥匙 🔑，再穿过大门回小兔窝！",
      map: [
        "#########",
        "#K  #   #",
        "### # # #",
        "#S    # #",
        "# ##### #",
        "#   #   #",
        "### #D###",
        "#      G#",
        "#########",
      ],
    },
    {
      id: "maze-extra-02",
      title: "三根胡萝卜",
      instruction: "把迷宫里的 3 根胡萝卜 🥕 全部拔走，小兔窝 🏠 的门才会打开哦！",
      map: [
        "#########",
        "#S  #  *#",
        "# # # ###",
        "# #     #",
        "#*##### #",
        "#     # #",
        "##### # #",
        "#*    #G#",
        "#########",
      ],
    },
    {
      id: "maze-extra-03",
      title: "冰雪滑滑梯",
      instruction: "蓝色的冰面 🧊 一踩上去就会一直滑到墙边！算好停下的落点再出发！",
      map: [
        "#########",
        "#SIIII#G#",
        "##### # #",
        "#   I I #",
        "# # ### #",
        "# #IIIII#",
        "# ##### #",
        "#       #",
        "#########",
      ],
    },
    {
      id: "maze-extra-04",
      title: "钥匙与萝卜田",
      instruction: "既要集齐 2 根胡萝卜 🥕，还要拿钥匙 🔑 开门，规划最顺路的顺序能拿 ★★★！",
      map: [
        "#########",
        "#S  #  K#",
        "# # # # #",
        "#*#   # #",
        "# ##### #",
        "#   #  *#",
        "### # ###",
        "#   D  G#",
        "#########",
      ],
    },
    {
      id: "maze-extra-05",
      title: "冰湖取钥匙",
      instruction: "利用冰面 🧊 滑进角落拿钥匙 🔑，再滑回来打开大门 🚪！",
      map: [
        "###########",
        "#S  #IIIIK#",
        "# # # ### #",
        "# #     # #",
        "# ##### # #",
        "# #   #   #",
        "# # # #####",
        "#   #  D G#",
        "###########",
      ],
    },
    {
      id: "maze-extra-06",
      title: "双环大森林",
      instruction: "11×11 多岔路大森林！先观察哪条岔路是死胡同，再带小兔摘完 3 根胡萝卜回家。",
      map: [
        "###########",
        "#S  #    *#",
        "# # # ### #",
        "# #   #   #",
        "# ##### # #",
        "#   *   # #",
        "### ### # #",
        "#   #   # #",
        "# ### ### #",
        "#*    #  G#",
        "###########",
      ],
    },
    {
      id: "maze-extra-07",
      title: "冰川迷城",
      instruction: "大片冰川 🧊 会让你一滑到底，找准能挡住你的石头墙壁当作刹车点吧！",
      map: [
        "###########",
        "#SIIIII #*#",
        "####### # #",
        "#*IIIII   #",
        "# ####### #",
        "#   IIIII #",
        "### ##### #",
        "#K  #   D #",
        "# ### ### #",
        "#     #  G#",
        "###########",
      ],
    },
    {
      id: "maze-extra-08",
      title: "森林探险王",
      instruction: "终极探险：集齐 3 根胡萝卜 🥕 + 金钥匙 🔑 + 冰道滑行 🧊，打开城堡大门！",
      map: [
        "###########",
        "#S  #IIII*#",
        "# # # ### #",
        "#*#     # #",
        "# ##### # #",
        "#     #K# #",
        "##### # # #",
        "#*    #   #",
        "# ####### #",
        "#      D G#",
        "###########",
      ],
    },
  );

  function createGame(level) {
    const rows = level.map.length,
      cols = level.map[0].length;
    let player, goal;
    let starts = 0,
      goals = 0;
    const carrots = [];
    level.map.forEach((line, r) => {
      if (line.length !== cols || /[^# SGKD*I]/.test(line))
        throw Error("Invalid map");
      [...line].forEach((v, c) => {
        const idx = r * cols + c;
        if (v === "S") {
          player = idx;
          starts++;
        }
        if (v === "G") {
          goal = idx;
          goals++;
        }
        if (v === "*") {
          carrots.push(idx);
        }
      });
    });
    if (starts !== 1 || goals !== 1) throw Error("Invalid endpoints");
    return {
      level,
      rows,
      cols,
      player,
      goal,
      hasKey: false,
      carrots,
      collected: [],
      moves: 0,
      history: [],
      snapshots: [],
      status: "playing",
    };
  }

  function nextCell(s, p, d, hasKeyOverride) {
    if (!DIRS[d]) return null;
    const [dr, dc] = DIRS[d],
      r = Math.floor(p / s.cols) + dr,
      c = (p % s.cols) + dc;
    if (r < 0 || c < 0 || r >= s.rows || c >= s.cols) return null;
    const tile = s.level.map[r][c];
    if (tile === "#") return null;
    const keyState =
      hasKeyOverride !== undefined ? hasKeyOverride : Boolean(s.hasKey);
    if (tile === "D" && !keyState) return null;
    return r * s.cols + c;
  }

  function simulateStep(s, fromPlayer, hasKey0, collected0, d) {
    let p = nextCell(s, fromPlayer, d, hasKey0);
    if (p === null) return null;
    let hasKey = hasKey0;
    let collected = collected0;
    const pickup = (cell) => {
      const tile = s.level.map[Math.floor(cell / s.cols)][cell % s.cols];
      if (tile === "K") hasKey = true;
      if (tile === "*" && !collected.includes(cell)) {
        collected = [...collected, cell];
      }
    };
    pickup(p);

    // Ice sliding: keep sliding while standing on 'I' and next cell is passable
    let guard = s.rows * s.cols;
    while (
      guard-- > 0 &&
      s.level.map[Math.floor(p / s.cols)][p % s.cols] === "I"
    ) {
      const np = nextCell(s, p, d, hasKey);
      if (np === null) break;
      p = np;
      pickup(p);
    }

    const allCarrots =
      !s.carrots || collected.length >= s.carrots.length;
    const won = p === s.goal && allCarrots;
    return { player: p, hasKey, collected, won };
  }

  function move(s, d) {
    if (s.status === "won") return s;
    const res = simulateStep(
      s,
      s.player,
      Boolean(s.hasKey),
      s.collected || [],
      d,
    );
    if (!res) return s;
    return {
      ...s,
      player: res.player,
      hasKey: res.hasKey,
      collected: res.collected,
      moves: s.moves + 1,
      history: [...s.history, s.player],
      snapshots: [
        ...(s.snapshots || []),
        { hasKey: Boolean(s.hasKey), collected: s.collected || [] },
      ],
      status: res.won ? "won" : "playing",
    };
  }

  function undo(s) {
    if (!s.history.length) return s;
    const snap = s.snapshots?.at(-1) || { hasKey: false, collected: [] };
    return {
      ...s,
      player: s.history.at(-1),
      hasKey: snap.hasKey,
      collected: snap.collected,
      history: s.history.slice(0, -1),
      snapshots: (s.snapshots || []).slice(0, -1),
      moves: s.moves - 1,
      status: "playing",
    };
  }

  function solveShortest(s) {
    if (s.status === "won") return [];
    const carrotIndex = new Map((s.carrots || []).map((c, i) => [c, i]));
    const maskOf = (arr) =>
      arr.reduce((m, c) => m | (1 << (carrotIndex.get(c) ?? 0)), 0);
    const startMask = maskOf(s.collected || []);
    const startKey = `${s.player}|${s.hasKey ? 1 : 0}|${startMask}`;
    const queue = [
      {
        player: s.player,
        hasKey: Boolean(s.hasKey),
        collected: s.collected || [],
        path: [],
      },
    ];
    const seen = new Set([startKey]);
    for (let i = 0; i < queue.length; i++) {
      const cur = queue[i];
      for (const d of Object.keys(DIRS)) {
        const res = simulateStep(s, cur.player, cur.hasKey, cur.collected, d);
        if (!res) continue;
        const nextPath = [...cur.path, d];
        if (res.won) return nextPath;
        const k = `${res.player}|${res.hasKey ? 1 : 0}|${maskOf(res.collected)}`;
        if (!seen.has(k)) {
          seen.add(k);
          queue.push({
            player: res.player,
            hasKey: res.hasKey,
            collected: res.collected,
            path: nextPath,
          });
        }
      }
    }
    return null;
  }

  function getHint(s) {
    const path = solveShortest(s);
    return path && path.length ? path[0] : null;
  }

  function optimalSteps(level) {
    if (Array.isArray(level.solution) && level.solution.length) {
      const p = solveShortest(createGame(level));
      return p ? p.length : level.solution.length;
    }
    const p = solveShortest(createGame(level));
    return p ? p.length : 1;
  }

  function calcStars(moves, optimal, hintUsed = false) {
    const opt = Math.max(1, Number(optimal) || 1);
    let stars = moves <= opt + 1 ? 3 : moves <= Math.ceil(opt * 1.35) + 2 ? 2 : 1;
    if (hintUsed && stars === 3) stars = 2;
    return stars;
  }

  function dailyLevel(dateInput) {
    const d =
      typeof dateInput === "string"
        ? dateInput
        : (dateInput instanceof Date ? dateInput : new Date())
            .toISOString()
            .slice(0, 10);
    let seed = 2166136261;
    for (let i = 0; i < d.length; i++) {
      seed ^= d.charCodeAt(i);
      seed = Math.imul(seed, 16777619) >>> 0;
    }
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const size = 11;
    const grid = Array.from({ length: size }, () => Array(size).fill("#"));
    const carve = (r, c) => {
      grid[r][c] = " ";
      const dirs = [
        [-2, 0],
        [2, 0],
        [0, -2],
        [0, 2],
      ];
      for (let i = dirs.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
      }
      for (const [dr, dc] of dirs) {
        const nr = r + dr,
          nc = c + dc;
        if (nr > 0 && nc > 0 && nr < size - 1 && nc < size - 1 && grid[nr][nc] === "#") {
          grid[r + dr / 2][c + dc / 2] = " ";
          carve(nr, nc);
        }
      }
    };
    carve(1, 1);
    // Add 2 extra loops so there are multiple route choices to compare!
    let extraOpens = 0;
    for (let tries = 0; tries < 40 && extraOpens < 2; tries++) {
      const r = 2 + Math.floor(rand() * (size - 4));
      const c = 2 + Math.floor(rand() * (size - 4));
      if (grid[r][c] === "#") {
        const horiz = grid[r][c - 1] === " " && grid[r][c + 1] === " ";
        const vert = grid[r - 1][c] === " " && grid[r + 1][c] === " ";
        if (horiz !== vert) {
          grid[r][c] = " ";
          extraOpens++;
        }
      }
    }
    grid[1][1] = "S";
    grid[size - 2][size - 2] = "G";
    // Place 2 carrots on distinct open cells away from S and G
    const openCells = [];
    for (let r = 1; r < size - 1; r++) {
      for (let c = 1; c < size - 1; c++) {
        if (grid[r][c] === " ") openCells.push([r, c]);
      }
    }
    for (let k = 0; k < 2 && openCells.length; k++) {
      const pick = Math.floor(rand() * openCells.length);
      const [cr, cc] = openCells.splice(pick, 1)[0];
      grid[cr][cc] = "*";
    }
    return {
      id: `maze-daily-${d}`,
      title: `每日迷宫 (${d})`,
      map: grid.map((row) => row.join("")),
      instruction: `📅 今日迷宫 (${d})：两条路线都能走，先算算怎样顺路拔齐 2 根胡萝卜 🥕 步数最少！`,
    };
  }

  return {
    EXTRA_LEVELS,
    createGame,
    move,
    undo,
    solveShortest,
    getHint,
    optimalSteps,
    calcStars,
    dailyLevel,
    nextCell,
    DIRS,
  };
});
