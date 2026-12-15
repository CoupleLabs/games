(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SymmetryCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const LEVEL_TITLES = [
    "翡翠蝴蝶",
    "双翼小鸟",
    "微笑徽章",
    "森林小树",
    "水中倒影",
    "波浪小船",
    "彩色风筝",
    "宝石王冠",
    "对称小猫",
    "多彩灯笼",
    "湖面晚霞",
    "花朵镜像",
    "机械面具",
    "像素火箭",
    "水晶雪花",
    "双层蛋糕",
    "彩虹图腾",
    "星空勋章",
  ];

  function buildQuadLevel(id, title, size, quadrantRows, instruction) {
    const half = size / 2;
    const target = Array(size * size).fill(0);
    const readonly = [];
    for (let r = 0; r < half; r++) {
      for (let c = 0; c < half; c++) {
        const v = quadrantRows[r][c];
        const coords = [
          [r, c],
          [r, size - 1 - c],
          [size - 1 - r, c],
          [size - 1 - r, size - 1 - c],
        ];
        coords.forEach(([rr, cc], idx) => {
          const cell = rr * size + cc;
          target[cell] = v;
          if (idx === 0) readonly.push(cell);
        });
      }
    }
    return { id, title, size, axis: "quad", target, readonly, instruction };
  }

  function buildRot180Level(id, title, size, topHalfRows, instruction) {
    const half = size / 2;
    const target = Array(size * size).fill(0);
    const readonly = [];
    for (let r = 0; r < half; r++) {
      for (let c = 0; c < size; c++) {
        const v = topHalfRows[r][c];
        const topIdx = r * size + c;
        const rotIdx = (size - 1 - r) * size + (size - 1 - c);
        target[topIdx] = v;
        target[rotIdx] = v;
        readonly.push(topIdx);
      }
    }
    return { id, title, size, axis: "rot180", target, readonly, instruction };
  }

  const EXTRA_LEVELS = [
    buildQuadLevel(
      "symmetry-extra-01",
      "四叶幸运草",
      6,
      [
        [0, 1, 0],
        [1, 2, 1],
        [0, 1, 2],
      ],
      "双轴四象限对称：左上角同时向右边和下边照镜子，补全其他三个角吧！",
    ),
    buildQuadLevel(
      "symmetry-extra-02",
      "冰雪六角花",
      6,
      [
        [1, 0, 1],
        [0, 3, 2],
        [1, 2, 3],
      ],
      "双轴对称「冰雪六角花」：离十字中心越近的格子，在四个象限里也同样紧贴中心！",
    ),
    buildQuadLevel(
      "symmetry-extra-03",
      "皇家宝石盾",
      8,
      [
        [0, 0, 1, 1],
        [0, 2, 3, 1],
        [1, 3, 2, 2],
        [1, 1, 2, 3],
      ],
      "8×8 双轴对称「皇家宝石盾」：支持按住连续涂色，再点同色可快速擦除！",
    ),
    buildQuadLevel(
      "symmetry-extra-04",
      "万花筒星阵",
      8,
      [
        [3, 0, 1, 0],
        [0, 2, 0, 1],
        [1, 0, 3, 2],
        [0, 1, 2, 3],
      ],
      "8×8 双轴对称「万花筒星阵」：数清每格到金色十字轴的距离就不会错！",
    ),
    buildRot180Level(
      "symmetry-extra-05",
      "旋转小风车",
      6,
      [
        [1, 1, 0, 0, 2, 0],
        [0, 1, 2, 0, 2, 0],
        [0, 0, 3, 3, 0, 0],
      ],
      "180° 中心对称「旋转小风车」：不是直着往下照镜子哦！左上角绕中心转半圈会落到右下角！",
    ),
    buildRot180Level(
      "symmetry-extra-06",
      "双鱼太极波",
      6,
      [
        [0, 2, 2, 1, 0, 0],
        [2, 3, 0, 1, 1, 0],
        [0, 2, 1, 3, 0, 1],
      ],
      "180° 中心对称「双鱼太极波」：第 1 行第 2 列绕中心转 180°，对应倒数第 1 行倒数第 2 列！",
    ),
    buildRot180Level(
      "symmetry-extra-07",
      "闪电能量环",
      6,
      [
        [3, 0, 1, 1, 0, 0],
        [0, 3, 2, 0, 1, 0],
        [0, 2, 3, 1, 2, 0],
      ],
      "180° 中心对称「闪电能量环」：想象把整个棋盘倒过来拿，上下两半应该一模一样！",
    ),
    buildRot180Level(
      "symmetry-extra-08",
      "星际螺旋桨",
      8,
      [
        [1, 1, 1, 0, 0, 2, 0, 0],
        [0, 0, 1, 2, 0, 2, 0, 0],
        [0, 0, 0, 3, 2, 2, 0, 0],
        [0, 1, 1, 3, 3, 0, 0, 0],
      ],
      "8×8 中心对称终极挑战「星际螺旋桨」：逐行数好行号和列号的倒数位置吧！",
    ),
  ];

  function mirror(level, i) {
    const n = level.size,
      r = Math.floor(i / n),
      c = i % n;
    if (level.axis === "rot180") {
      return (n - 1 - r) * n + (n - 1 - c);
    }
    if (level.axis === "quad") {
      const sr = Math.min(r, n - 1 - r);
      const sc = Math.min(c, n - 1 - c);
      return sr * n + sc;
    }
    return level.axis === "vertical"
      ? r * n + n - 1 - c
      : (n - 1 - r) * n + c;
  }

  function createGame(level) {
    return {
      level,
      cells: level.target.map((v, i) => (level.readonly.includes(i) ? v : 0)),
      history: [],
      status: "playing",
    };
  }

  function paintCell(s, i, color, recordHistory = true) {
    if (
      !Number.isInteger(i) ||
      i < 0 ||
      i >= s.cells.length ||
      !Number.isInteger(color) ||
      color < 0 ||
      color > 3 ||
      s.level.readonly.includes(i) ||
      s.cells[i] === color
    )
      return s;
    const cells = s.cells.slice();
    cells[i] = color;
    return {
      ...s,
      cells,
      history: recordHistory ? [...s.history, s.cells] : s.history,
      status: "playing",
    };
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

  function mismatchCells(s) {
    const bad = [];
    s.cells.forEach((v, i) => {
      if (!s.level.readonly.includes(i) && v !== s.level.target[i]) bad.push(i);
    });
    return bad;
  }

  function checkAnswer(s) {
    return {
      ...s,
      status: s.cells.every((v, i) => v === s.level.target[i])
        ? "won"
        : "playing",
    };
  }

  function getHint(s) {
    const index = s.cells.findIndex((v, i) => v !== s.level.target[i]);
    return index < 0 ? null : { index, source: mirror(s.level, index) };
  }

  return {
    LEVEL_TITLES,
    EXTRA_LEVELS,
    mirror,
    createGame,
    paintCell,
    eraseCell: (s, i) => paintCell(s, i, 0),
    undo,
    mismatchCells,
    checkAnswer,
    getHint,
  };
});
