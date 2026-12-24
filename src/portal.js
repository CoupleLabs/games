/* global GameLibrary */
(() => {
  const $ = (id) => document.getElementById(id);
  const filters = [...$("filters").querySelectorAll("button")];
  const compact = (text) => text.toLowerCase().replace(/[\s_-]+/g, "");
  const games = [...document.querySelectorAll(".game-card")].map((card) => ({
    card,
    id: card.getAttribute("href").split("/")[2],
    tags: card.dataset.tags.split(" "),
    search: compact(card.textContent + card.dataset.alias),
  }));
  let settings;
  let current = "all";
  let visible = [];

  for (const game of games) {
    const { card, id } = game;
    const entry = document.createElement("div");
    entry.className = "game-entry";
    const star = document.createElement("button");
    star.className = "favorite";
    star.setAttribute("aria-label", "收藏" + card.querySelector("strong").textContent);
    star.onclick = () => {
      const favorites = settings.favorites.includes(id)
        ? settings.favorites.filter((value) => value !== id)
        : [...settings.favorites, id];
      update({ favorites }, "");
      if (entry.hidden) $("filters").querySelector("[aria-pressed=true]").focus();
    };
    card.replaceWith(entry);
    entry.append(card, star);
    game.entry = entry;
    game.star = star;
  }

  const dailyKey = "mini-games:nonogram:daily:v1";
  function refreshDaily() {
    let done = false;
    try { done = localStorage.getItem(dailyKey) === new Date().toISOString().slice(0, 10); } catch {}
    $("daily-link").textContent = done ? "数织今日已完成 ✓" : "数织每日一题 ↗";
  }

  function localTodayKey() {
    const d = new Date();
    return (
      d.getFullYear() +
      "-" +
      String(d.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(d.getDate()).padStart(2, "0")
    );
  }

  function refreshQuests() {
    const wrap = $("daily-quests");
    const list = $("dq-list");
    if (!wrap || !list || typeof GameLibrary.dailyQuests !== "function") return;
    const quests = GameLibrary.dailyQuests(localTodayKey());
    const todayInfo =
      window.Guardian && typeof window.Guardian.today === "function"
        ? window.Guardian.today()
        : { solvedGames: [] };
    const solvedSet = new Set(Array.isArray(todayInfo.solvedGames) ? todayInfo.solvedGames : []);
    list.replaceChildren();
    let doneCount = 0;
    for (const q of quests) {
      const hasProgress = Boolean(GameLibrary.progress(q.id));
      const done = solvedSet.has(q.id) || (q.id === "nonogram" && localStorageSafe(dailyKey) === new Date().toISOString().slice(0, 10));
      if (done) doneCount += 1;
      const a = document.createElement("a");
      a.className = "quest-card" + (done ? " done" : "");
      a.href = `./games/${q.id}/index.html`;
      const tag = document.createElement("span");
      tag.className = "quest-tag";
      const dim = document.createElement("span");
      dim.textContent = q.dimension;
      const badge = document.createElement("b");
      badge.textContent = done ? "✓ 今日已完成" : hasProgress ? "继续挑战 ↗" : "去挑战 ↗";
      tag.append(dim, badge);
      const title = document.createElement("strong");
      title.textContent = q.title;
      const goal = document.createElement("small");
      goal.textContent = q.goal;
      a.append(tag, title, goal);
      list.appendChild(a);
    }
    if ($("dq-progress")) {
      $("dq-progress").textContent = `今日已完成 ${doneCount}/3 项推荐脑力训练`;
    }
    const quizBtn = $("dq-open-quiz");
    if (quizBtn) {
      const qs = (todayInfo && todayInfo.quizSubjects) || { math: 0, chinese: 0, english: 0 };
      const qTotal = (todayInfo && todayInfo.quizSolved) || 0;
      quizBtn.textContent = qTotal > 0
        ? `🎓 趣味小课堂 · 已学 ${qTotal} 题（数${qs.math || 0}·语${qs.chinese || 0}·英${qs.english || 0}）`
        : "🎓 语数英图文闯关（速算 · 故事 · KET）";
      quizBtn.onclick = () => {
        if (window.Guardian && typeof window.Guardian.openQuiz === "function") {
          window.Guardian.openQuiz();
        }
      };
    }
    wrap.hidden = false;
  }

  function localStorageSafe(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  }

  function refreshProgress() {
    for (const { id, card } of games) {
      const progress = GameLibrary.progress(id);
      const extra = typeof GameLibrary.summary === "function" ? GameLibrary.summary(id) : null;
      card.querySelector(".progress")?.remove();
      if (!progress) continue;
      const note = document.createElement("span");
      note.className = "progress";
      const { completed, total, level } = progress;
      const starPart = extra && extra.stars > 0 ? ` · ★${extra.stars}` : "";
      note.textContent =
        (id === "sokoban" ? "儿童 " : "") +
        "已过 " +
        completed +
        "/" +
        total +
        starPart +
        (level ? " · 回到第 " + level + " 关" : "");
      card.append(note);
    }
    refreshQuests();
  }

  for (const button of filters) {
    const tag = button.dataset.filter;
    if (tag !== "recent") $("start-filter").add(new Option(button.textContent, tag));
    button.onclick = () => {
      current = tag;
      render();
    };
  }

  function render() {
    const query = compact($("search").value);
    visible = [];
    for (const button of filters) {
      button.setAttribute("aria-pressed", String(current === button.dataset.filter));
    }
    for (const { card, entry, star, id, tags, search } of games) {
      const favorite = settings.favorites.includes(id);
      star.setAttribute("aria-pressed", String(favorite));
      star.textContent = favorite ? "★" : "☆";
      star.title = favorite ? "取消收藏" : "收藏";
      const match = current === "recent"
        ? settings.recent.includes(id)
        : current === "favorites" ? favorite : current === "all" || tags.includes(current);
      entry.hidden = !match || !search.includes(query);
      if (!entry.hidden) visible.push(card);
    }
    // Keep keyboard tab order aligned with the displayed order.
    const grid = document.querySelector(".game-grid");
    if (current === "recent") {
      for (const id of settings.recent) {
        const game = games.find((entry) => entry.id === id);
        if (game) grid.append(game.entry);
      }
    } else if (grid.dataset.view === "recent") {
      for (const game of games) grid.append(game.entry);
    }
    grid.dataset.view = current;
    $("count").textContent = visible.length + " 款";
    $("random").disabled = !visible.length;
    $("empty").hidden = visible.length > 0;
    $("message").textContent = current === "recent" && !query
      ? settings.remember ? "还没有游玩记录。" : "最近记录已关闭，可在游戏设置中开启。"
      : current === "favorites" && !query
        ? "点击游戏卡上的星号，即可加入收藏。"
        : "没有匹配的游戏，请换个关键词或分类。";
    $("clear-history").disabled = !settings.recent.length;
  }

  function load() {
    settings = GameLibrary.read();
    $("start-filter").value = settings.start;
    if (!$("start-filter").value) $("start-filter").value = settings.start = "all";
    $("remember").checked = settings.remember;
    refreshProgress();
    refreshDaily();
  }

  function update(changes, message) {
    settings = { ...settings, ...changes };
    const saved = GameLibrary.save(settings);
    $("notice").textContent = saved ? message : "无法保存设置，更改仅在本页生效。";
    $("save-warning").textContent = saved ? "" : "浏览器无法保存更改，本次操作仅在当前页面生效。";
    render();
  }

  $("search").oninput = render;
  $("reset").onclick = () => {
    $("search").value = "";
    current = "all";
    render();
    $("search").focus();
  };
  $("random").onclick = () => {
    if (visible.length) visible[Math.floor(Math.random() * visible.length)].click();
  };
  $("settings").onclick = () => $("preferences").showModal();
  $("start-filter").onchange = () => {
    current = $("start-filter").value;
    update({ start: current }, "已更新默认分类。");
  };
  $("remember").onchange = () => {
    const remember = $("remember").checked;
    update({ remember, recent: [] }, remember ? "已开启记录。" : "已关闭并清空记录。");
  };
  $("clear-history").onclick = () => update({ recent: [] }, "最近记录已清空。");
  load();
  current = settings.start;
  render();
  for (const id of ["tools", "random", "settings"]) $(id).hidden = false;
  document.addEventListener("visibilitychange", refreshDaily);
  window.addEventListener("storage", (event) => {
    if (event.key === dailyKey) refreshDaily();
    if (
      Object.values(GameLibrary.progressKeys).includes(event.key) ||
      event.key === GameLibrary.summaryKey ||
      event.key === "mini-games:guardian:v1"
    ) {
      refreshProgress();
    }
    if (event.key === GameLibrary.key || event.key === null) {
      load();
      render();
    }
  });
  window.addEventListener("guardian:quiz-solved", refreshQuests);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) load();
    render();
  });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "127.0.0.1" || location.hostname === "localhost")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();
