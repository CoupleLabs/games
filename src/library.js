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

  function report(id, summary) {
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
    module.exports = { SUMMARY_KEY, normalize, read, save, visit, progress, report };
  } else {
    root.GameLibrary = { key, summaryKey: SUMMARY_KEY, read, save, progress, progressKeys, report };
    const id = document.currentScript?.dataset?.game;
    if (id) {
      visit(id);
      window.addEventListener("pageshow", (event) => {
        if (event.persisted) visit(id);
      });
    }
  }
})(globalThis);
