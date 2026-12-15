(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.BreakoutLevels = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  const LEVELS = [
    {
      id: 1,
      name: "热身：全部打碎",
      rule: { kind: "all" },
      ruleText: "把所有砖块都打碎！",
      range: [1, 9],
      rows: 3,
      speed: 240,
      paddleW: 84,
    },
    {
      id: 2,
      name: "偶数砖",
      rule: { kind: "even" },
      ruleText: "只打偶数（能被 2 整除的数）",
      range: [1, 20],
      rows: 4,
      speed: 250,
      paddleW: 80,
    },
    {
      id: 3,
      name: "奇数砖",
      rule: { kind: "odd" },
      ruleText: "只打奇数（除以 2 余 1 的数）",
      range: [1, 30],
      rows: 4,
      speed: 260,
      paddleW: 80,
    },
    {
      id: 4,
      name: "5 的倍数",
      rule: { kind: "mult", n: 5 },
      ruleText: "只打 5 的倍数",
      range: [1, 50],
      rows: 4,
      speed: 270,
      paddleW: 76,
    },
    {
      id: 5,
      name: "3 的倍数",
      rule: { kind: "mult", n: 3 },
      ruleText: "只打 3 的倍数",
      range: [1, 40],
      rows: 5,
      speed: 285,
      paddleW: 76,
    },
    {
      id: 6,
      name: "大于 50",
      rule: { kind: "gt", n: 50 },
      ruleText: "只打大于 50 的数",
      range: [1, 99],
      rows: 5,
      speed: 300,
      paddleW: 72,
    },
    {
      id: 7,
      name: "4 的倍数",
      rule: { kind: "mult", n: 4 },
      ruleText: "只打 4 的倍数",
      range: [1, 60],
      rows: 5,
      speed: 315,
      paddleW: 72,
    },
    {
      id: 8,
      name: "6 的倍数",
      rule: { kind: "mult", n: 6 },
      ruleText: "只打 6 的倍数（想想 6 的乘法口诀）",
      range: [1, 60],
      rows: 5,
      speed: 330,
      paddleW: 70,
    },
  ];

  return { LEVELS };
});
