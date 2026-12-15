// Shared by the portal and each game's direct URL. Per-game saves stay in their own keys;
// optional compact summaries may be reported to SUMMARY_KEY for portal display.
(function (root) {
  const key = "mini-games:library:v1";
  const SUMMARY_KEY = "mini-games:progress-summary:v1";
  const ID_RE = /^[a-z0-9-]+$/;

  function ids(list) {
    if (!Array.isArray(list)) return [];
    return [...new Set(list.filter((id) => typeof id === "string" && ID_RE.test(id)))];
  }

  function normalize(value) {
    const remember = value?.remember !== false;
    return {
      start: typeof value?.start === "string" ? value.start : "all",
      remember,
      recent: remember ? ids(value?.recent).slice(0, 3) : [],
      favorites: ids(value?.favorites),
    };
  }

  const progressKeys = {
    sudoku: "mini-games:sudoku:progress:v1",
    sokoban: "mini-games:sokoban:kids:v1",
  };

  function readSummaries() {
    try {
      const parsed = JSON.parse(root.localStorage.getItem(SUMMARY_KEY));
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function report(id, summary, options) {
    if (typeof id !== "string" || !ID_RE.test(id) || !summary || typeof summary !== "object") {
      return false;
    }
    const completed = Math.max(0, Math.floor(Number(summary.completed) || 0));
    const total = Math.max(0, Math.floor(Number(summary.total) || 0));
    if (total <= 0) return false;
    const entry = { completed: Math.min(completed, total), total };
    if (Number.isFinite(Number(summary.stars)) && Number(summary.stars) >= 0) {
      entry.stars = Math.floor(Number(summary.stars));
    }
    if (Number.isFinite(Number(summary.best)) && Number(summary.best) >= 0) {
      entry.best = Math.floor(Number(summary.best));
    }
    try {
      const all = readSummaries();
      all[id] = entry;
      root.localStorage.setItem(SUMMARY_KEY, JSON.stringify(all));
      if (
        !(options && options.silent) &&
        typeof root.dispatchEvent === "function" &&
        typeof root.CustomEvent === "function"
      ) {
        root.dispatchEvent(new root.CustomEvent("library:solve", { detail: { id, entry } }));
      }
      return true;
    } catch {
      return false;
    }
  }

  // Read the two existing save formats without copying or modifying their contents;
  // fall back to SUMMARY_KEY for all other games.
  function progress(id) {
    if (Object.hasOwn(progressKeys, id)) {
      let saved;
      try {
        saved = JSON.parse(root.localStorage.getItem(progressKeys[id]));
      } catch {
        return null;
      }
      if (saved?.version !== 1) return null;
      const sudoku = id === "sudoku";
      const total = sudoku ? 24 : 12;
      const prefix = sudoku ? "sudoku-" : "sokoban-kids-";
      const levels = Array.from({ length: total }, (_, i) => prefix + String(i + 1).padStart(2, "0"));
      const completed = ids(saved.completed).filter((value) => levels.includes(value)).length;
      const index = sudoku ? levels.indexOf(saved.last) : saved.mode === "kids" ? saved.index : -1;
      const level = Number.isInteger(index) && index >= 0 && index < total ? index + 1 : null;
      return completed || level ? { completed, total, level } : null;
    }
    const entry = readSummaries()[id];
    if (!entry || typeof entry !== "object") return null;
    const completed = Math.max(0, Math.floor(Number(entry.completed) || 0));
    const total = Math.max(0, Math.floor(Number(entry.total) || 0));
    if (completed <= 0 || total <= 0) return null;
    return { completed: Math.min(completed, total), total, level: null };
  }

  function summary(id) {
    const entry = readSummaries()[id];
    return entry && typeof entry === "object" ? { ...entry } : null;
  }

  const QUEST_POOLS = [
    {
      dimension: "数感与心算",
      items: [
        { id: "make-ten", title: "数字凑数大挑战", goal: "完成 1 轮数字凑数或乘法配对" },
        { id: "breakout", title: "数字打砖块", goal: "通关 1 关偶数/倍数砖块" },
        { id: "invaders", title: "算术防线", goal: "守住 1 关 10 道心算飞碟" },
        { id: "2048", title: "2048 倍增数感", goal: "拼出 128 或更高数字方块" },
      ],
    },
    {
      dimension: "逻辑与推理",
      items: [
        { id: "sudoku", title: "数独成长馆", goal: "推理完成 1 道数独关卡" },
        { id: "nonogram", title: "看数字画图", goal: "完成今日数织或任意 1 幅像素画" },
        { id: "patterns", title: "图形与数字规律", goal: "找出规律完成 1 道推理题" },
        { id: "codebreaker", title: "宝石密码侦探", goal: "用排除法破译 1 组隐藏密码" },
        { id: "minesweeper", title: "逻辑扫雷", goal: "安全排完 1 局雷区" },
        { id: "lightsout", title: "奇偶熄灯", goal: "熄灭全部亮格通关 1 局" },
      ],
    },
    {
      dimension: "空间·英语·编程",
      items: [
        { id: "robot", title: "机器人送快递", goal: "用指令或循环送达 1 次包裹" },
        { id: "tangram", title: "七巧板空间拼图", goal: "旋转拼出 1 个几何剪影" },
        { id: "traffic", title: "小车解堵", goal: "规划路线开出红色小车" },
        { id: "pipes", title: "接通水管", goal: "接通水流浇灌花朵" },
        { id: "hangman", title: "小学英语猜猜乐", goal: "看图拼对 1 个英语单词" },
        { id: "hackerword", title: "英语拼词侦探", goal: "按颜色线索拼出 1 个单词" },
        { id: "maze", title: "迷宫寻路", goal: "走出 1 座迷宫挑战" },
        { id: "symmetry", title: "对称画画", goal: "画出 1 幅镜像对称图案" },
      ],
    },
  ];

  function dailyQuests(dateStr) {
    const keyStr =
      typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
        ? dateStr
        : new Date().toISOString().slice(0, 10);
    let seed = 2166136261;
    for (let i = 0; i < keyStr.length; i += 1) {
      seed ^= keyStr.charCodeAt(i);
      seed = Math.imul(seed, 16777619) >>> 0;
    }
    return QUEST_POOLS.map((pool, idx) => {
      const pick = pool.items[(seed + idx * 7) % pool.items.length];
      return {
        dimension: pool.dimension,
        id: pick.id,
        title: pick.title,
        goal: pick.goal,
      };
    });
  }

  function read() {
    try {
      return normalize(JSON.parse(root.localStorage.getItem(key)));
    } catch {
      return normalize(null);
    }
  }

  function save(settings) {
    try {
      root.localStorage.setItem(key, JSON.stringify(normalize(settings)));
      return true;
    } catch {
      return false;
    }
  }

  function visit(id) {
    const settings = read();
    if (!settings.remember || settings.recent[0] === id) return;
    save({ ...settings, recent: [id, ...settings.recent] });
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { SUMMARY_KEY, normalize, read, save, visit, progress, summary, report, dailyQuests };
  } else {
    root.GameLibrary = {
      key,
      summaryKey: SUMMARY_KEY,
      read,
      save,
      progress,
      summary,
      progressKeys,
      report,
      dailyQuests,
    };
    const id = document.currentScript?.dataset?.game;
    if (id) {
      visit(id);
      window.addEventListener("pageshow", (event) => {
        if (event.persisted) visit(id);
      });
    }
  }
})(globalThis);
