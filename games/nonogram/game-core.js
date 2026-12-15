(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.NonogramCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  // Cute titles for the 20 existing 5x5 levels so completing a puzzle reveals its picture name!
  const TITLES_5X5 = [
    "十字勋章 ✚",
    "小小房子 🏠",
    "笑脸迎人 😊",
    "高大松树 🌲",
    "温暖爱心 ❤️",
    "闪耀钻石 💎",
    "指路箭头 ⬆️",
    "小巧茶杯 ☕",
    "扬帆小船 ⛵",
    "金色皇冠 👑",
    "迷你机器人 🤖",
    "快乐音符 🎵",
    "雨中小伞 ☂️",
    "蝴蝶结 🎀",
    "像素小鱼 🐟",
    "沙漏计时 ⏳",
    "神秘钥匙 🔑",
    "冲天小火箭 🚀",
    "可爱小猫 🐱",
    "胜利奖杯 🏆",
  ];

  function dailyPuzzle(date, count) {
    if (!Number.isInteger(count) || count < 1) throw new RangeError("Missing daily puzzles");
    const day = Math.floor(date.getTime() / 86400000);
    return { date: date.toISOString().slice(0, 10), index: ((day % count) + count) % count };
  }

  function clues(line) {
    const out = [];
    let run = 0;
    for (const v of [...line, 0]) {
      if (v === 1) run += 1;
      else if (run) {
        out.push(run);
        run = 0;
      }
    }
    return out.length ? out : [0];
  }

  function levelSize(level) {
    return Array.isArray(level?.rowClues) ? level.rowClues.length : 5;
  }

  function getLineCandidates(clue, line = Array(5).fill(-1)) {
    const len = line.length;
    const out = [];
    const blocks = clue.length === 1 && clue[0] === 0 ? [] : clue;

    if (blocks.length === 0) {
      if (line.every((v) => v === -1 || v === 0)) {
        out.push(Array(len).fill(0));
      }
      return out;
    }

    const minRemain = new Array(blocks.length);
    let rem = 0;
    for (let i = blocks.length - 1; i >= 0; i -= 1) {
      rem += blocks[i] + (i < blocks.length - 1 ? 1 : 0);
      minRemain[i] = rem;
    }

    const buf = new Array(len).fill(0);

    function dfs(bIdx, startPos) {
      if (bIdx === blocks.length) {
        for (let p = startPos; p < len; p += 1) {
          if (line[p] === 1) return;
          buf[p] = 0;
        }
        out.push(buf.slice());
        return;
      }
      const bLen = blocks[bIdx];
      const maxStart = len - minRemain[bIdx];
      for (let s = startPos; s <= maxStart; s += 1) {
        if (s > startPos && line[s - 1] === 1) {
          // Once we leave a required '1' behind as a '0', no later s can cover it
          break;
        }
        if (s > startPos) buf[s - 1] = 0;

        let ok = true;
        for (let k = 0; k < bLen; k += 1) {
          if (line[s + k] === 0) {
            ok = false;
            break;
          }
        }
        const after = s + bLen;
        if (ok && after < len && line[after] === 1) {
          ok = false;
        }

        if (ok) {
          for (let k = 0; k < bLen; k += 1) buf[s + k] = 1;
          if (after < len) buf[after] = 0;
          dfs(bIdx + 1, after + 1);
        }
      }
    }

    dfs(0, 0);
    return out;
  }

  function lines(level) {
    const size = levelSize(level);
    return [
      ...level.rowClues.map((c, r) => ({
        clue: c,
        ids: Array.from({ length: size }, (_, i) => r * size + i),
        label: "第 " + (r + 1) + " 行",
      })),
      ...level.colClues.map((c, col) => ({
        clue: c,
        ids: Array.from({ length: size }, (_, r) => r * size + col),
        label: "第 " + (col + 1) + " 列",
      })),
    ];
  }

  function deduction(level, cells) {
    const size = levelSize(level);
    const possibilities = lines(level).map((l) => ({
      ...l,
      possible: getLineCandidates(
        l.clue,
        l.ids.map((i) => cells[i])
      ),
    }));
    const conflict = possibilities.find((l) => !l.possible.length);
    if (conflict) {
      return {
        error: true,
        text: conflict.label + " 的标记与线索冲突，请检查。",
        indices: conflict.ids,
      };
    }
    for (const l of possibilities) {
      const possible = l.possible;
      for (let k = 0; k < size; k += 1) {
        if (
          cells[l.ids[k]] === -1 &&
          possible.every((p) => p[k] === possible[0][k])
        ) {
          return {
            index: l.ids[k],
            value: possible[0][k],
            text:
              l.label +
              " 所有符合线索的排法，在这个位置都" +
              (possible[0][k] ? "需要填色。" : "必须留空。"),
          };
        }
      }
    }
    return null;
  }

  function propagate(level, input) {
    const size = levelSize(level);
    const total = size * size;
    const cells = input ? input.slice() : Array(total).fill(-1);
    for (let n = 0; n <= total; n += 1) {
      const h = deduction(level, cells);
      if (h?.error) return null;
      if (!h) return cells;
      cells[h.index] = h.value;
    }
    return cells;
  }

  function countSolutions(level, input, limit = 2) {
    const size = levelSize(level);
    const start = input || Array(size * size).fill(-1);
    const a = propagate(level, start);
    if (!a) return 0;
    const i = a.indexOf(-1);
    if (i < 0) return 1;
    let count = 0;
    for (const v of [0, 1]) {
      const b = a.slice();
      b[i] = v;
      count += countSolutions(level, b, limit - count);
      if (count >= limit) return limit;
    }
    return count;
  }

  function buildArtLevel(id, title, size, rowsStr) {
    const solution = [];
    for (const rStr of rowsStr) {
      for (const ch of rStr) {
        solution.push(ch === "#" ? 1 : 0);
      }
    }
    const rowClues = Array.from({ length: size }, (_, r) =>
      clues(solution.slice(r * size, (r + 1) * size))
    );
    const colClues = Array.from({ length: size }, (_, c) =>
      clues(Array.from({ length: size }, (__, r) => solution[r * size + c]))
    );
    return {
      id,
      title,
      size,
      rowClues,
      colClues,
      solution,
      instruction: `${size}×${size} 进阶数织：先找大数字行或满行，拖动手势可以连续涂格！`,
    };
  }

  // 8 curated 7x7 puzzles (every one line-solvable without guessing!)
  const SEVEN_LEVELS = [
    buildArtLevel("nono7-01", "甜筒冰淇淋 🍦", 7, [
      "..###..",
      ".#####.",
      "#######",
      ".#####.",
      "..###..",
      "..###..",
      "...#...",
    ]),
    buildArtLevel("nono7-02", "冲天大火箭 🚀", 7, [
      "...#...",
      "..###..",
      "..#.#..",
      ".#####.",
      ".#####.",
      "#######",
      ".#.#.#.",
    ]),
    buildArtLevel("nono7-03", "开心小猫咪 🐱", 7, [
      "#.....#",
      "##...##",
      "#######",
      "#.#.#.#",
      "#######",
      ".#####.",
      "..###..",
    ]),
    buildArtLevel("nono7-04", "乘风小帆船 ⛵", 7, [
      "...#...",
      "..##...",
      ".###...",
      "####...",
      "...#...",
      "#######",
      ".#####.",
    ]),
    buildArtLevel("nono7-05", "皇家金王冠 👑", 7, [
      "#..#..#",
      "##.#.##",
      "#######",
      "#.#.#.#",
      "#######",
      ".#####.",
      ".......",
    ]),
    buildArtLevel("nono7-06", "森林蘑菇屋 🍄", 7, [
      "..###..",
      ".#####.",
      "##.#.##",
      "#######",
      "..###..",
      "..#.#..",
      "..###..",
    ]),
    buildArtLevel("nono7-07", "晴天小雨伞 ☂️", 7, [
      "..###..",
      ".#####.",
      "#######",
      "...#...",
      "...#...",
      ".#.#...",
      "..##...",
    ]),
    buildArtLevel("nono7-08", "像素大爱心 💖", 7, [
      ".##.##.",
      "#######",
      "#######",
      "#######",
      ".#####.",
      "..###..",
      "...#...",
    ]),
  ];

  // 6 curated 10x10 puzzles (every one line-solvable without guessing!)
  const TEN_LEVELS = [
    buildArtLevel("nono10-01", "大海小鲸鱼 🐳", 10, [
      "..#.......",
      ".###......",
      "..#..####.",
      "....######",
      "...##.####",
      "#..#######",
      "##########",
      ".#########",
      "..#######.",
      "..........",
    ]),
    buildArtLevel("nono10-02", "森林圣诞树 🎄", 10, [
      "....##....",
      "...####...",
      "..######..",
      "...####...",
      "..######..",
      ".########.",
      "##########",
      "....##....",
      "....##....",
      "...####...",
    ]),
    buildArtLevel("nono10-03", "可爱小恐龙 🦕", 10, [
      "......###.",
      ".....##.##",
      ".....#####",
      ".....###..",
      "#...####..",
      "##.######.",
      "#########.",
      ".#######..",
      "..##..##..",
      "..##..##..",
    ]),
    buildArtLevel("nono10-04", "智慧猫头鹰 🦉", 10, [
      ".##....##.",
      "##########",
      "##..##..##",
      "##.#..#.##",
      "##########",
      ".########.",
      ".##.##.##.",
      ".########.",
      "..######..",
      "...#..#...",
    ]),
    buildArtLevel("nono10-05", "皇家大城堡 🏰", 10, [
      "#.#....#.#",
      "###....###",
      "###.##.###",
      "##########",
      "##########",
      "###.##.###",
      "###....###",
      "####..####",
      "####..####",
      "##########",
    ]),
    buildArtLevel("nono10-06", "池塘小黄鸭 🦆", 10, [
      "..####....",
      ".##.###...",
      ".######...",
      "..####....",
      "...###..##",
      "..########",
      ".#########",
      ".#########",
      "..#######.",
      "...#####..",
    ]),
  ];

  function createGame(level) {
    const size = levelSize(level);
    return {
      level,
      size,
      cells: Array(size * size).fill(-1),
      history: [],
      hintsUsed: 0,
      status: "playing",
    };
  }

  function checkSolved(s) {
    return lines(s.level).every(
      (l) =>
        JSON.stringify(clues(l.ids.map((i) => (s.cells[i] === 1 ? 1 : 0)))) ===
        JSON.stringify(l.clue)
    );
  }

  function isLineSatisfied(level, cells, isRow, idx) {
    const size = levelSize(level);
    const targetClue = isRow ? level.rowClues[idx] : level.colClues[idx];
    const vals = isRow
      ? Array.from({ length: size }, (_, c) => (cells[idx * size + c] === 1 ? 1 : 0))
      : Array.from({ length: size }, (_, r) => (cells[r * size + idx] === 1 ? 1 : 0));
    return JSON.stringify(clues(vals)) === JSON.stringify(targetClue);
  }

  function setCell(s, i, v, recordHistory = true) {
    const total = levelSize(s.level) ** 2;
    if (
      !Number.isInteger(i) ||
      i < 0 ||
      i >= total ||
      ![-1, 0, 1].includes(v) ||
      s.cells[i] === v
    )
      return s;
    const cells = s.cells.slice();
    cells[i] = v;
    const history = recordHistory ? [...s.history, s.cells] : s.history;
    const n = { ...s, cells, history };
    n.status = checkSolved(n) ? "won" : "playing";
    return n;
  }

  function pushSnapshot(s, snapshotCells) {
    if (!snapshotCells || JSON.stringify(snapshotCells) === JSON.stringify(s.cells)) return s;
    return { ...s, history: [...s.history, snapshotCells] };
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
    return deduction(s.level, s.cells);
  }

  function starsFor(s) {
    if (s.status !== "won") return 0;
    if ((s.hintsUsed || 0) === 0) return 3;
    if ((s.hintsUsed || 0) <= 2) return 2;
    return 1;
  }

  return {
    TITLES_5X5,
    SEVEN_LEVELS,
    TEN_LEVELS,
    levelSize,
    dailyPuzzle,
    clues,
    getLineCandidates,
    deduction,
    propagate,
    countSolutions,
    createGame,
    setCell,
    pushSnapshot,
    isLineSatisfied,
    checkSolved,
    undo,
    getHint,
    starsFor,
  };
});
