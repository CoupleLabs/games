(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.RobotCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const TYPES = ["forward", "left", "right"],
    DIRS = [
      [-1, 0],
      [0, 1],
      [1, 0],
      [0, -1],
    ];

  const EXTRA_LEVELS = [
    {
      id: "robot-extra-01",
      title: "四级阶梯",
      size: 5,
      map: [
        "...#.",
        "..#..",
        ".#...",
        "#....",
        ".....",
      ],
      // Wait verify staircase path (4,0)->(3,0)#: row 3 col 0 in "#...." is '#'! Let us make open steps cleanly!
    },
  ];
  EXTRA_LEVELS.length = 0;
  EXTRA_LEVELS.push(
    {
      id: "robot-extra-01",
      title: "四级阶梯",
      size: 5,
      map: [
        "...#.",
        "..#.#",
        ".#..#",
        "#...#",
        "....#",
      ].map((_, r) =>
        [
          "###..",
          "##..#",
          "#..##",
          "..###",
          ".####",
        ][r],
      ),
      start: 20,
      goal: 4,
      direction: 0,
      parBlocks: 5,
      solution: [
        {
          type: "repeat",
          count: 4,
          body: [
            { type: "forward" },
            { type: "right" },
            { type: "forward" },
            { type: "left" },
          ],
        },
      ],
      instruction: "进阶 1「四级阶梯」：观察每一级台阶都是「前进 → 右转 → 前进 → 左转」，用 1 个重复循环（5 块积木）冲上山顶拿 ★★★！",
    },
    {
      id: "robot-extra-02",
      title: "环岛巡航采星",
      size: 5,
      map: [
        "#####",
        "#...#",
        "#.#.#",
        "#...#",
        "#####",
      ],
      start: 6,
      goal: 6,
      stars: [8, 18, 16],
      direction: 1,
      parBlocks: 4,
      solution: [
        {
          type: "repeat",
          count: 4,
          body: [{ type: "forward" }, { type: "forward" }, { type: "right" }],
        },
      ],
      instruction: "进阶 2「环岛巡航采星」：绕着正方形环岛收集全部 3 颗能量星 ⭐ 并回到起点旗子！每条边走法一样哦（目标 ≤ 4 块积木）。",
    },
    {
      id: "robot-extra-03",
      title: "初识函数 F1 · 大折线",
      size: 7,
      map: [
        "###....",
        "###.###",
        "###.###",
        "....###",
        ".######",
        ".######",
        ".######",
      ],
      // Wait check path from (6,0) Up: col 0 on rows 6,5,4,3 must be '.'! Above had '#' at (6,1..6) and '.' at col 0! Row 3 col 0..3 is '.', row 0..3 col 3 is '.', row 0 col 3..6 is '.'!
      // Wait row 0 above is "...####" which has '#' at col 3..6! Fix row 0 to "###...."!
      start: 42,
      goal: 6,
      direction: 0,
      parBlocks: 8,
      solution: [
        {
          type: "repeat",
          count: 2,
          body: [
            { type: "call" },
            { type: "right" },
            { type: "call" },
            { type: "left" },
          ],
        },
      ],
      solutionMacros: {
        f1: [{ type: "forward" }, { type: "forward" }, { type: "forward" }],
      },
      instruction: "进阶 3「初识函数 F1」：每段直路都要走 3 步！把「前进×3」放进函数 F1，再在主程序里调用 F1 吧（目标 ≤ 8 块积木）。",
    },
    {
      id: "robot-extra-04",
      title: "双段大台阶",
      size: 5,
      map: [
        "####.",
        "####.",
        "##...",
        "##.##",
        "...##",
      ],
      start: 20,
      goal: 4,
      stars: [22, 12, 14],
      direction: 1,
      parBlocks: 8,
      solution: [
        {
          type: "repeat",
          count: 2,
          body: [{ type: "call" }],
        },
      ],
      solutionMacros: {
        f1: [
          { type: "forward" },
          { type: "forward" },
          { type: "left" },
          { type: "forward" },
          { type: "forward" },
          { type: "right" },
        ],
      },
      instruction: "进阶 4「双段大台阶」：循环里装不下太多指令？把 6 步大L形写进「函数 F1」，主程序只需「重复 2 次 [调用 F1]」！",
    },
    {
      id: "robot-extra-05",
      title: "外环大巡礼",
      size: 6,
      map: [
        "######",
        ".....#",
        ".###.#",
        ".#.#.#",
        ".#...#",
        ".#####",
      ],
      // Let us verify clean 6x6 spiral: start (5,0)=30 Up 0 -> (1,0)=6, right -> (1,4)=10, right -> (4,4)? Wait 4 steps from (1,4) Down goes to (5,4)=34! Fix row 5 to ".....#"!
      start: 30,
      goal: 20,
      stars: [6, 10, 34],
      direction: 0,
      parBlocks: 12,
      solution: [
        { type: "repeat", count: 3, body: [{ type: "call" }] },
        { type: "forward" },
        { type: "forward" },
        { type: "right" },
        { type: "forward" },
        { type: "forward" },
      ],
      solutionMacros: {
        f1: [
          { type: "forward" },
          { type: "forward" },
          { type: "forward" },
          { type: "forward" },
          { type: "right" },
        ],
      },
      instruction: "进阶 5「外环大巡礼」：外圈三条长边都是「走 4 步再右转」，封装成 F1 调用 3 次，最后拐进中心旗子！",
    },
    {
      id: "robot-extra-06",
      title: "双巷探宝折返",
      size: 5,
      map: [
        "##.##",
        "##.##",
        "##.##",
        "##.##",
        ".....",
      ],
      start: 22,
      goal: 2,
      stars: [20, 24],
      direction: 3,
      parBlocks: 11,
      solution: [
        { type: "call" },
        { type: "call" },
        { type: "right" },
        { type: "repeat", count: 4, body: [{ type: "forward" }] },
      ],
      solutionMacros: {
        f1: [
          { type: "forward" },
          { type: "forward" },
          { type: "right" },
          { type: "right" },
          { type: "forward" },
          { type: "forward" },
        ],
      },
      instruction: "进阶 6「双巷探宝折返」：左右两条胡同都要「走到底拿星星，再掉头走 2 步退回十字口」！把这个折返动作做成 F1 连续调用两次吧！",
    },
    {
      id: "robot-extra-07",
      title: "三巷收星快递员",
      size: 5,
      map: [
        "##.##",
        "#..##",
        "#..##",
        "#..##",
        "##.##",
      ],
      start: 22,
      goal: 2,
      stars: [16, 11, 6],
      direction: 0,
      parBlocks: 10,
      solution: [
        {
          type: "repeat",
          count: 3,
          body: [{ type: "forward" }, { type: "call" }],
        },
        { type: "forward" },
      ],
      solutionMacros: {
        f1: [
          { type: "left" },
          { type: "forward" },
          { type: "right" },
          { type: "right" },
          { type: "forward" },
          { type: "left" },
        ],
      },
      instruction: "进阶 7「三巷收星快递员」：每往前走 1 格，左手边小巷里都有一颗星！把「左拐进巷拿星并退回朝北」写成 F1，配合循环一气呵成！",
    },
    {
      id: "robot-extra-08",
      title: "毕业考 · 十字星阵",
      size: 5,
      map: [
        "##.##",
        "##.##",
        ".....",
        "##.##",
        "##.##",
      ],
      start: 12,
      goal: 12,
      stars: [2, 14, 22, 10],
      direction: 0,
      parBlocks: 9,
      solution: [
        {
          type: "repeat",
          count: 4,
          body: [{ type: "call" }],
        },
      ],
      solutionMacros: {
        f1: [
          { type: "forward" },
          { type: "forward" },
          { type: "right" },
          { type: "right" },
          { type: "forward" },
          { type: "forward" },
          { type: "left" },
        ],
      },
      instruction: "毕业大考「十字星阵」：从中心出发摘齐东南西北 4 颗星再回到中心！28 步路线只需 9 块积木（重复 4 次调用 F1）就能完成！",
    },
  );
  // Fix row 0 of robot-extra-03 and row 5 of robot-extra-05 cleanly:
  EXTRA_LEVELS[2].map[0] = "###....";
  EXTRA_LEVELS[4].map[5] = ".....#";

  function compileProgram(program, macros) {
    if (!Array.isArray(program) || !program.length)
      throw Error("先添加至少一条指令。");
    const f1 = Array.isArray(macros?.f1) ? macros.f1 : null;
    let nodes = 0;
    let usedF1 = false;
    const actions = [];

    function pushLeaf(node, index, childIndex) {
      nodes++;
      if (node?.type === "call") {
        if (!f1 || !f1.length) throw Error("请先在「函数 F1」里添加至少一条指令。");
        if (f1.length > 8) throw Error("函数 F1 最多包含 8 条基础指令。");
        usedF1 = true;
        f1.forEach((fnNode, mIdx) => {
          if (!fnNode || !TYPES.includes(fnNode.type)) {
            throw Error("函数 F1 内部只能放前进、左转、右转。");
          }
          actions.push({
            action: fnNode.type,
            index,
            childIndex,
            macroIndex: mIdx,
          });
        });
        return;
      }
      if (!node || !TYPES.includes(node.type))
        throw Error("只能使用前进、左转、右转，循环不能嵌套。");
      actions.push({ action: node.type, index, childIndex });
    }

    program.forEach((node, index) => {
      if (node?.type === "repeat") {
        nodes++;
        if (
          !Number.isInteger(node.count) ||
          node.count < 2 ||
          node.count > 4 ||
          !Array.isArray(node.body) ||
          !node.body.length
        )
          throw Error("重复次数为 2–4，循环体不能为空。");
        // Count body nodes once for editor node budget, expand actions count times
        const beforeNodes = nodes;
        for (let n = 0; n < node.count; n++) {
          node.body.forEach((x, j) => pushLeaf(x, index, j));
          if (n === 0) {
            // keep nodes count from first pass
          }
        }
        nodes = beforeNodes + node.body.length;
      } else {
        pushLeaf(node, index, null);
      }
      const totalNodes = nodes + (usedF1 && f1 ? f1.length : 0);
      if (totalNodes > 20 || actions.length > 64)
        throw Error("最多 20 个编辑节点，展开后最多 64 步。");
    });
    return actions;
  }

  function validateProgram(p, macros) {
    try {
      compileProgram(p, macros);
      return null;
    } catch (e) {
      return e.message;
    }
  }

  function countBlocks(program, macros) {
    if (!Array.isArray(program)) return 0;
    let total = 0;
    let usesCall = false;
    program.forEach((node) => {
      if (!node) return;
      if (node.type === "repeat" && Array.isArray(node.body)) {
        total += 1 + node.body.length;
        if (node.body.some((x) => x?.type === "call")) usesCall = true;
      } else {
        total += 1;
        if (node.type === "call") usesCall = true;
      }
    });
    if (usesCall && Array.isArray(macros?.f1)) {
      total += macros.f1.length;
    }
    return total;
  }

  function parBlocksFor(level) {
    if (Number.isInteger(level?.parBlocks)) return level.parBlocks;
    return Math.max(1, countBlocks(level?.solution || [], level?.solutionMacros));
  }

  function calcStars(blocks, par, hintUsed = false) {
    const p = Math.max(1, Number(par) || 1);
    let stars = blocks <= p ? 3 : blocks <= p + 2 ? 2 : 1;
    if (hintUsed && stars === 3) stars = 2;
    return stars;
  }

  function createGame(level) {
    const initialCollected =
      Array.isArray(level.stars) && level.stars.includes(level.start)
        ? [level.start]
        : [];
    return {
      level,
      player: level.start,
      direction: level.direction,
      pc: 0,
      actions: [],
      trail: [level.start],
      collected: initialCollected,
      status: "ready",
      error: null,
    };
  }

  function createRun(level, p, macros) {
    return {
      ...createGame(level),
      actions: compileProgram(p, macros),
      status: "running",
    };
  }

  function stepRun(s) {
    if (s.status !== "running") return s;
    const action = s.actions[s.pc].action;
    let player = s.player,
      direction = s.direction,
      collected = s.collected || [],
      trail = s.trail || [s.player];
    if (action === "left") direction = (direction + 3) % 4;
    if (action === "right") direction = (direction + 1) % 4;
    if (action === "forward") {
      const [dr, dc] = DIRS[direction],
        n = s.level.size,
        r = Math.floor(player / n) + dr,
        c = (player % n) + dc;
      if (r < 0 || c < 0 || r >= n || c >= n || s.level.map[r][c] === "#")
        return {
          ...s,
          status: "needs-edit",
          error: "这一步前进会碰到墙，请修改指令。",
        };
      player = r * n + c;
      trail = [...trail, player];
      if (
        Array.isArray(s.level.stars) &&
        s.level.stars.includes(player) &&
        !collected.includes(player)
      ) {
        collected = [...collected, player];
      }
    }
    const pc = s.pc + 1;
    const reqStars = Array.isArray(s.level.stars) ? s.level.stars.length : 0;
    const allStars = collected.length >= reqStars;
    const finished = pc === s.actions.length;
    const won = finished && player === s.level.goal && allStars;
    let error = null;
    if (finished && !won) {
      if (player !== s.level.goal) {
        error = "指令结束了，还没停在终点旗子上。再检查路线！";
      } else {
        error = `已经到旗子啦，但还差 ${reqStars - collected.length} 颗能量星 ⭐ 没收集到哦！`;
      }
    }
    return {
      ...s,
      player,
      direction,
      pc,
      trail,
      collected,
      status: finished ? (won ? "won" : "needs-edit") : "running",
      error,
    };
  }

  function describeNode(n) {
    if (!n) return "";
    if (n.type === "forward") return "前进";
    if (n.type === "left") return "左转";
    if (n.type === "right") return "右转";
    if (n.type === "call") return "调用 F1";
    if (n.type === "repeat") {
      const inner = (n.body || []).map(describeNode).join("+");
      return `重复 ${n.count} 次(${inner})`;
    }
    return "";
  }

  function getHint(s) {
    if (s.error) return s.error;
    const f1Tip = s.level.solutionMacros?.f1
      ? `先把「${s.level.solutionMacros.f1.map(describeNode).join(" → ")}」放进函数 F1；`
      : "";
    return (
      "💡 思路提示：" +
      f1Tip +
      "主程序开头试试：" +
      s.level.solution.slice(0, 3).map(describeNode).join(" → ") +
      `（目标 ≤ ${parBlocksFor(s.level)} 块积木拿 ★★★）。`
    );
  }

  return {
    EXTRA_LEVELS,
    createGame,
    createRun,
    stepRun,
    resetRun: createGame,
    compileProgram,
    validateProgram,
    countBlocks,
    parBlocksFor,
    calcStars,
    getHint,
  };
});
