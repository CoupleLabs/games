// Shared by the portal and each game's direct URL. No per-game saves live here.
(function (root) {
  const key = "mini-games:library:v1";

  function ids(list) {
    if (!Array.isArray(list)) return [];
    return [...new Set(list.filter((id) => typeof id === "string" && /^[a-z0-9-]+$/.test(id)))];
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

  // Read the two existing save formats without copying or modifying their contents.
  function progress(id) {
    if (!Object.hasOwn(progressKeys, id)) return null;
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
    module.exports = { normalize, read, save, visit, progress };
  } else {
    const id = document.currentScript.dataset.game;
    if (id) {
      visit(id);
      window.addEventListener("pageshow", (event) => {
        if (event.persisted) visit(id);
      });
    } else {
      root.GameLibrary = { key, read, save, progress, progressKeys };
    }
  }
})(globalThis);
