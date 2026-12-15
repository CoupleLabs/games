(function (root, factory) {
  if (typeof module === "object" && module.exports)
    module.exports = factory(require("./geometry.js"));
  else root.TangramCore = factory(root.TangramGeometry);
})(typeof globalThis !== "undefined" ? globalThis : this, function (G) {
  "use strict";
  const SHAPES = [
    [
      [0, 0],
      [4, 0],
      [0, 4],
    ],
    [
      [0, 0],
      [4, 0],
      [0, 4],
    ],
    [
      [0, 0],
      [4, 0],
      [2, 2],
    ],
    [
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ],
    [
      [0, 0],
      [2, 0],
      [4, 2],
      [2, 2],
    ],
    [
      [0, 0],
      [2, 0],
      [0, 2],
    ],
    [
      [0, 0],
      [2, 0],
      [0, 2],
    ],
  ];

  const LEVEL_TITLES = [
    "创意几何一号",
    "扬帆小船",
    "乖巧小猫",
    "优雅天鹅",
    "机灵小狐",
    "温暖小屋",
    "奔跑少年",
    "森林松树",
    "快乐小鱼",
    "明亮烛台",
    "旋转风车",
    "展翅飞鸟",
  ];

  const EXTRA_LEVELS = [
    {
      id: "tangram-extra-01",
      title: "长方形大桥",
      instruction: "把七块板拼成一座平整的 8×4 长方形大桥！试试纯剪影模式更有挑战哦。",
      solution: [
        { x: 6, y: 4, rotation: 0, flipped: false },
        { x: 10, y: 8, rotation: 2, flipped: false },
        { x: 14, y: 8, rotation: 2, flipped: false },
        { x: 10, y: 4, rotation: 0, flipped: false },
        { x: 14, y: 8, rotation: 1, flipped: true },
        { x: 10, y: 6, rotation: 0, flipped: false },
        { x: 14, y: 4, rotation: 1, flipped: false },
      ],
    },
    {
      id: "tangram-extra-02",
      title: "飞天小火箭",
      instruction: "拼出斜向冲上云霄的小火箭！注意平行四边形的位置。",
      solution: [
        { x: 8, y: 8, rotation: 2, flipped: false },
        { x: 8, y: 4, rotation: 0, flipped: false },
        { x: 4, y: 8, rotation: 0, flipped: false },
        { x: 8, y: 8, rotation: 0, flipped: false },
        { x: 8, y: 2, rotation: 0, flipped: false },
        { x: 8, y: 4, rotation: 3, flipped: false },
        { x: 10, y: 10, rotation: 3, flipped: false },
      ],
    },
    {
      id: "tangram-extra-03",
      title: "皇冠宝座",
      instruction: "左右对称的皇冠宝座，先用两块大三角形摆出两侧护翼吧！",
      solution: [
        { x: 6, y: 8, rotation: 3, flipped: false },
        { x: 14, y: 8, rotation: 2, flipped: false },
        { x: 8, y: 6, rotation: 0, flipped: false },
        { x: 9, y: 2, rotation: 0, flipped: false },
        { x: 8, y: 4, rotation: 0, flipped: false },
        { x: 8, y: 6, rotation: 3, flipped: false },
        { x: 12, y: 4, rotation: 1, flipped: false },
      ],
    },
    {
      id: "tangram-extra-04",
      title: "能量大箭头",
      instruction: "向右指的能量大箭头！箭头尖由两块大三角形组成。",
      solution: [
        { x: 10, y: 6, rotation: 3, flipped: false },
        { x: 10, y: 6, rotation: 0, flipped: false },
        { x: 10, y: 8, rotation: 2, flipped: false },
        { x: 6, y: 4, rotation: 0, flipped: false },
        { x: 10, y: 8, rotation: 1, flipped: true },
        { x: 6, y: 6, rotation: 0, flipped: false },
        { x: 10, y: 4, rotation: 1, flipped: false },
      ],
    },
    {
      id: "tangram-extra-05",
      title: "童话钟楼",
      instruction: "高耸的童话钟楼，从底部的正方形底座往上搭到尖顶！",
      solution: [
        { x: 8, y: 6, rotation: 0, flipped: false },
        { x: 12, y: 10, rotation: 2, flipped: false },
        { x: 12, y: 4, rotation: 2, flipped: false },
        { x: 9, y: 4, rotation: 0, flipped: false },
        { x: 6, y: 10, rotation: 3, flipped: false },
        { x: 8, y: 10, rotation: 2, flipped: false },
        { x: 12, y: 10, rotation: 3, flipped: false },
      ],
    },
    {
      id: "tangram-extra-06",
      title: "双帆大轮船",
      instruction: "两面大风帆已经扬起，把下面的船身拼完整就能出海啦！（第 5 块需要翻面）",
      solution: [
        { x: 9, y: 7, rotation: 2, flipped: false },
        { x: 10, y: 7, rotation: 3, flipped: false },
        { x: 8, y: 7, rotation: 0, flipped: false },
        { x: 6, y: 7, rotation: 0, flipped: false },
        { x: 14, y: 7, rotation: 0, flipped: true },
        { x: 6, y: 7, rotation: 1, flipped: false },
        { x: 8, y: 9, rotation: 3, flipped: false },
      ],
    },
  ];

  const SAME_GROUP = [
    [0, 1],
    [0, 1],
    [2],
    [3],
    [4],
    [5, 6],
    [5, 6],
  ];

  function polys(pieces) {
    return pieces.map((p, i) => G.transform(SHAPES[i], p));
  }

  function checkSolved(s) {
    if (!s || !s.level || s.level.free || !Array.isArray(s.level.solution))
      return false;
    return G.covered(polys(s.pieces), polys(s.level.solution));
  }

  function coverageRatio(s) {
    if (!s || !s.level || s.level.free || !Array.isArray(s.level.solution))
      return 0;
    if (checkSolved(s)) return 100;
    const cur = polys(s.pieces);
    const target = polys(s.level.solution);
    const totalArea = target.reduce((sum, t) => sum + G.area(t), 0) || 32;
    let coveredArea = 0;
    let overlapPenalty = 0;
    for (let i = 0; i < cur.length; i++) {
      for (const t of target) {
        coveredArea += G.area(G.intersection(cur[i], t));
      }
      for (let j = 0; j < i; j++) {
        overlapPenalty += G.area(G.intersection(cur[i], cur[j]));
      }
    }
    const net = Math.max(0, Math.min(totalArea, coveredArea - overlapPenalty));
    return Math.min(99, Math.round((net / totalArea) * 100));
  }

  function createGame(level) {
    return {
      level,
      pieces: SHAPES.map((_, i) => ({
        x: 1 + (i % 4) * 4,
        y: 12 + Math.floor(i / 4) * 4,
        rotation: 0,
        flipped: false,
      })),
      history: [],
      status: "playing",
    };
  }

  function createFreeGame() {
    return createGame({
      id: "tangram-free",
      title: "自由创意画板",
      free: true,
      solution: [],
      instruction: "自由创作模式：没有固定轮廓，摆出小动物、房子或飞船，给作品起个名字吧！",
    });
  }

  function clampToBoard(shape, piece) {
    let x = Math.round(piece.x);
    let y = Math.round(piece.y);
    const pts = G.transform(shape, { ...piece, x, y });
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const [px, py] of pts) {
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
    if (minX < 0) x -= minX;
    if (maxX > 20) x -= maxX - 20;
    if (minY < 0) y -= minY;
    if (maxY > 20) y -= maxY - 20;
    return { x, y };
  }

  function snapCoords(s, i, rawX, rawY) {
    if (!Number.isInteger(i) || i < 0 || i >= 7) return { x: 0, y: 0, snapped: false };
    const base = s.pieces[i];
    const clamped = clampToBoard(SHAPES[i], { ...base, x: rawX, y: rawY });
    if (s.level && !s.level.free && Array.isArray(s.level.solution)) {
      const otherPolys = s.pieces
        .map((p, idx) => (idx === i ? null : G.transform(SHAPES[idx], p)))
        .filter(Boolean);
      for (const slotIdx of SAME_GROUP[i]) {
        const slot = s.level.solution[slotIdx];
        if (!slot) continue;
        const slotPoly = G.transform(SHAPES[slotIdx], slot);
        // Test candidate at slot coordinates or nearby offset with current rotation/flip
        // Since shape vertices can match under symmetric rotations (e.g. square), test integer offsets around rawX/rawY
        for (let dx = -1; dx <= 1; dx++) {
          for (let dy = -1; dy <= 1; dy++) {
            const cx = Math.round(rawX) + dx;
            const cy = Math.round(rawY) + dy;
            if (Math.hypot(rawX - cx, rawY - cy) > 0.9) continue;
            const cand = { ...base, x: cx, y: cy };
            const candPoly = G.transform(SHAPES[i], cand);
            if (
              candPoly.every(([px, py]) => px >= 0 && py >= 0 && px <= 20 && py <= 20) &&
              G.covered([candPoly], [slotPoly]) &&
              otherPolys.every((op) => G.area(G.intersection(candPoly, op)) <= G.EPS)
            ) {
              return { x: cx, y: cy, snapped: true };
            }
          }
        }
      }
    }
    return { x: clamped.x, y: clamped.y, snapped: false };
  }

  function transformPiece(s, i, change) {
    if (!Number.isInteger(i) || i < 0 || i >= 7) return s;
    const p = { ...s.pieces[i], ...change };
    if (
      !Number.isInteger(p.x) ||
      !Number.isInteger(p.y) ||
      !Number.isInteger(p.rotation) ||
      typeof p.flipped !== "boolean"
    )
      return s;
    p.rotation = ((p.rotation % 4) + 4) % 4;
    if (i !== 4 && p.flipped) return s;
    if (
      G.transform(SHAPES[i], p).some(
        ([x, y]) => x < 0 || y < 0 || x > 20 || y > 20,
      )
    )
      return s;
    if (JSON.stringify(p) === JSON.stringify(s.pieces[i])) return s;
    const pieces = s.pieces.map((v, j) => (j === i ? p : v));
    const next = { ...s, pieces, history: [...s.history, s.pieces] };
    next.status = checkSolved(next) ? "won" : "playing";
    return next;
  }

  function undo(s) {
    return s.history.length
      ? {
          ...s,
          pieces: s.history.at(-1),
          history: s.history.slice(0, -1),
          status: "playing",
        }
      : s;
  }

  function getHint(s) {
    if (!s || !s.level || s.level.free || !Array.isArray(s.level.solution))
      return null;
    const curPolys = polys(s.pieces);
    const targetPolys = polys(s.level.solution);
    // Find first target slot not yet covered by any equivalent piece
    const slotIdx = targetPolys.findIndex(
      (tp, idx) =>
        !SAME_GROUP[idx].some((pi) => G.covered([curPolys[pi]], [tp])),
    );
    return slotIdx < 0
      ? null
      : { index: slotIdx, piece: s.level.solution[slotIdx] };
  }

  return {
    SHAPES,
    LEVEL_TITLES,
    EXTRA_LEVELS,
    polys,
    checkSolved,
    coverageRatio,
    createGame,
    createFreeGame,
    clampToBoard,
    snapCoords,
    transformPiece,
    undo,
    getHint,
  };
});
