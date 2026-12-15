(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PatternCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // 16 Grade 2-3 (8yo) pattern reasoning challenges: arithmetic, growing diffs,
  // multiplication tables, alternating sequences, 90-deg rotations, LCM dual-period, and 3x3 matrix!
  const ADVANCED_LEVELS = [
    {
      id: "adv-01",
      title: "等差递增 (+3)",
      kind: "tokens",
      sequence: ["3", "6", "9", "12", "15", "18"],
      blankIndex: 4,
      options: ["14", "15", "16", "17"],
      answerId: "15",
      hint1: "算算相邻两个数相差多少：6 − 3 = 3，9 − 6 = 3……每次都加几？",
      hint2: "每次加 3，所以 12 + 3 = 15！",
    },
    {
      id: "adv-02",
      title: "等差递减 (−4)",
      kind: "tokens",
      sequence: ["32", "28", "24", "20", "16", "12"],
      blankIndex: 3,
      options: ["22", "21", "20", "18"],
      answerId: "20",
      hint1: "数字在变小：32 到 28 少了 4，28 到 24 也少了 4。",
      hint2: "每次减 4，所以 24 − 4 = 20！",
    },
    {
      id: "adv-03",
      title: "递增差数列 (+1,+2,+3…)",
      kind: "tokens",
      sequence: ["1", "2", "4", "7", "11", "16"],
      blankIndex: 5,
      options: ["14", "15", "16", "17"],
      answerId: "16",
      hint1: "把相邻两数的差写出来：+1、+2、+3、+4……下一步该加几？",
      hint2: "下一步加 5，所以 11 + 5 = 16！",
    },
    {
      id: "adv-04",
      title: "7 的乘法口诀列",
      kind: "tokens",
      sequence: ["7", "14", "21", "28", "35", "42"],
      blankIndex: 3,
      options: ["26", "27", "28", "30"],
      answerId: "28",
      hint1: "背一背 7 的乘法口诀：一七得七、二七十四、三七二十一……",
      hint2: "四七二十八，问号处是 28！",
    },
    {
      id: "adv-05",
      title: "倍增翻倍规律 (×2)",
      kind: "tokens",
      sequence: ["2", "4", "8", "16", "32", "64"],
      blankIndex: 4,
      options: ["24", "30", "32", "36"],
      answerId: "32",
      hint1: "后一个数都是前一个数的两倍（自己加自己）！",
      hint2: "16 + 16 = 32（16 × 2 = 32）！",
    },
    {
      id: "adv-06",
      title: "兔子数列（前两数相加）",
      kind: "tokens",
      sequence: ["1", "1", "2", "3", "5", "8", "13"],
      blankIndex: 5,
      options: ["7", "8", "9", "10"],
      answerId: "8",
      hint1: "看前三个数：1 + 1 = 2，1 + 2 = 3，2 + 3 = 5……你发现了什么？",
      hint2: "每个数等于前两个数相加：3 + 5 = 8！",
    },
    {
      id: "adv-07",
      title: "顺时针旋转 90°",
      kind: "tokens",
      sequence: ["⬆️", "➡️", "⬇️", "⬅️", "⬆️", "➡️", "⬇️"],
      blankIndex: 5,
      options: ["⬆️", "➡️", "⬇️", "⬅️"],
      answerId: "➡️",
      hint1: "想象时钟指针顺时针转动：上 → 右 → 下 → 左，每 4 个一圈！",
      hint2: "⬆️ 顺时针转 90° 指向右边 ➡️！",
    },
    {
      id: "adv-08",
      title: "逆时针旋转 90°",
      kind: "tokens",
      sequence: ["⬆️", "⬅️", "⬇️", "➡️", "⬆️", "⬅️"],
      blankIndex: 3,
      options: ["⬆️", "➡️", "⬇️", "⬅️"],
      answerId: "➡️",
      hint1: "箭头这次在逆时针转：上 → 左 → 下 → ？",
      hint2: "下 ⬇️ 逆时针再转 90° 就是右 ➡️！",
    },
    {
      id: "adv-09",
      title: "跳格双数列（奇偶交替）",
      kind: "tokens",
      sequence: ["2", "10", "4", "20", "6", "30", "8", "40"],
      blankIndex: 5,
      options: ["16", "24", "30", "32"],
      answerId: "30",
      hint1: "跳着看！第 1、3、5、7 个是 2, 4, 6, 8；那第 2、4、6、8 个呢？",
      hint2: "偶数位是 10, 20, ( ? ), 40，每次加 10，所以是 30！",
    },
    {
      id: "adv-10",
      title: "双属性最小公倍数（3色×2形）",
      kind: "tokens",
      sequence: ["🔴●", "🟡▲", "🔵●", "🔴▲", "🟡●", "🔵▲", "🔴●"],
      blankIndex: 4,
      options: ["🟡●", "🟡▲", "🔵●", "🔴●"],
      answerId: "🟡●",
      hint1: "把颜色和形状分开看！颜色按「红、黄、蓝」3 个一循环；形状按「●、▲」2 个一循环。",
      hint2: "第 5 个位置：颜色是黄色 🟡，形状是实心圆 ●，合起来是 🟡●！",
    },
    {
      id: "adv-11",
      title: "平方数阶梯（正方形点阵）",
      kind: "tokens",
      sequence: ["1", "4", "9", "16", "25", "36"],
      blankIndex: 4,
      options: ["20", "24", "25", "30"],
      answerId: "25",
      hint1: "想想相同的数相乘：1×1=1，2×2=4，3×3=9，4×4=16……",
      hint2: "第 5 个是 5 × 5 = 25！",
    },
    {
      id: "adv-12",
      title: "整十与个位反向变化",
      kind: "tokens",
      sequence: ["19", "28", "37", "46", "55", "64"],
      blankIndex: 3,
      options: ["44", "45", "46", "48"],
      answerId: "46",
      hint1: "分开看十位和个位：十位是 1, 2, 3, ?, 5, 6；个位是 9, 8, 7, ?, 5, 4（或者每次 +9）！",
      hint2: "十位是 4、个位是 6（37 + 9 = 46）！",
    },
    {
      id: "adv-13",
      title: "九宫格推理：每行三形不重复",
      kind: "matrix",
      sequence: ["🍎", "🍌", "🍇", "🍌", "🍇", "🍎", "🍇", "🍎", "🍌"],
      blankIndex: 8,
      options: ["🍎", "🍌", "🍇", "🍊"],
      answerId: "🍌",
      hint1: "这是 3×3 九宫格！观察第 1 行和第 2 行，每一行都有哪三种水果？",
      hint2: "每行每列都有 🍎、🍌、🍇 各一个，第 3 行已有 🍇 和 🍎，还缺 🍌！",
    },
    {
      id: "adv-14",
      title: "九宫格推理：每行前两数相加",
      kind: "matrix",
      sequence: ["4", "5", "9", "7", "6", "13", "8", "7", "15"],
      blankIndex: 8,
      options: ["13", "14", "15", "16"],
      answerId: "15",
      hint1: "横着看每一行的 3 个数：第 1 行 4、5、9；第 2 行 7、6、13。前两个数和第三个数有什么关系？",
      hint2: "每行前两数相加等于第 3 个数：8 + 7 = 15！",
    },
    {
      id: "adv-15",
      title: "九宫格推理：行列双属性组合",
      kind: "matrix",
      sequence: ["1⭐", "2⭐", "3⭐", "1🌙", "2🌙", "3🌙", "1☀️", "2☀️", "3☀️"],
      blankIndex: 7,
      options: ["1☀️", "2☀️", "3☀️", "2🌙"],
      answerId: "2☀️",
      hint1: "横着看每一行的图案相同，竖着看每一列的数字相同！",
      hint2: "问号在第 3 行（☀️）第 2 列（2），所以是 2☀️！",
    },
    {
      id: "adv-16",
      title: "九宫格推理：中心翻倍矩阵",
      kind: "matrix",
      sequence: ["3", "6", "9", "4", "8", "12", "6", "12", "18"],
      blankIndex: 8,
      options: ["14", "16", "18", "20"],
      answerId: "18",
      hint1: "看每一行：第 1 行是 3×1, 3×2, 3×3；第 2 行是 4×1, 4×2, 4×3……",
      hint2: "第 3 行是 6×1=6, 6×2=12, 6×3=18！",
    },
  ];

  function createGame(level) {
    return { level, status: "playing", attempts: 0, choice: null, hints: 0 };
  }

  function answer(s, id) {
    if (s.status === "won" || !s.level.options.includes(id)) return s;
    return {
      ...s,
      choice: id,
      attempts: s.attempts + 1,
      status: id === s.level.answerId ? "won" : "playing",
    };
  }

  function useHint(s) {
    if (s.status === "won") return s;
    return { ...s, hints: Math.min(2, (s.hints || 0) + 1) };
  }

  function getHint(s) {
    return s.level.unit;
  }

  function starsFor(s) {
    if (s.status !== "won") return 0;
    if (s.attempts <= 1 && (s.hints || 0) <= 1) return 3;
    if (s.attempts <= 2) return 2;
    return 1;
  }

  function validate(l) {
    if (l && l.kind) {
      return (
        Array.isArray(l.sequence) &&
        l.sequence[l.blankIndex] === l.answerId &&
        new Set(l.options).size === l.options.length &&
        l.options.filter((v) => v === l.answerId).length === 1
      );
    }
    return (
      l.sequence.every((v, i) => v === l.unit[i % l.unit.length]) &&
      l.answerId === l.unit[l.blankIndex % l.unit.length] &&
      new Set(l.options).size === 3 &&
      l.options.filter((v) => v === l.answerId).length === 1
    );
  }

  return { ADVANCED_LEVELS, createGame, answer, useHint, getHint, starsFor, validate };
});
