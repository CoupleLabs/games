// Shared by the portal and each game's direct URL. No per-game saves live here.
(function (root) {
  const key = "mini-games:library:v1";

  function normalize(value) {
    const recent = Array.isArray(value?.recent)
      ? value.recent.filter((id) => typeof id === "string" && /^[a-z0-9-]+$/.test(id))
      : [];
    const remember = value?.remember !== false;
    return {
      start: typeof value?.start === "string" ? value.start : "all",
      remember,
      recent: remember ? [...new Set(recent)].slice(0, 3) : [],
    };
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
    module.exports = { normalize, read, save, visit };
  } else {
    const id = document.currentScript.dataset.game;
    if (id) {
      visit(id);
      window.addEventListener("pageshow", (event) => {
        if (event.persisted) visit(id);
      });
    } else {
      root.GameLibrary = { key, read, save };
    }
  }
})(globalThis);
