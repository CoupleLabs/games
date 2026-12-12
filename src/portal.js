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
  let settings = GameLibrary.read();
  let current = "all";
  let visible = [];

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
    for (const { card, id, tags, search } of games) {
      const match = current === "recent"
        ? settings.recent.includes(id)
        : current === "all" || tags.includes(current);
      card.hidden = !match || !search.includes(query);
      if (!card.hidden) visible.push(card);
    }
    // Keep keyboard tab order aligned with the displayed order.
    const grid = document.querySelector(".game-grid");
    if (current === "recent") {
      for (const id of settings.recent) {
        const game = games.find((entry) => entry.id === id);
        if (game) grid.append(game.card);
      }
    } else if (grid.dataset.view === "recent") {
      for (const game of games) grid.append(game.card);
    }
    grid.dataset.view = current;
    $("count").textContent = visible.length + " 款";
    $("random").disabled = !visible.length;
    $("empty").hidden = visible.length > 0;
    $("message").textContent = current === "recent" && !query
      ? settings.remember ? "还没有游玩记录。" : "最近记录已关闭，可在游戏设置中开启。"
      : "没有匹配的游戏，请换个关键词或分类。";
    $("clear-history").disabled = !settings.recent.length;
  }

  function load() {
    settings = GameLibrary.read();
    $("start-filter").value = settings.start;
    if (!$("start-filter").value) $("start-filter").value = settings.start = "all";
    $("remember").checked = settings.remember;
  }

  function update(changes, message) {
    settings = { ...settings, ...changes };
    $("notice").textContent = GameLibrary.save(settings)
      ? message : "无法保存设置，更改仅在本页生效。";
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
  window.addEventListener("storage", (event) => {
    if (event.key === GameLibrary.key || event.key === null) {
      load();
      render();
    }
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) load();
    render();
  });
})();
