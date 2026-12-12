/* global SliderCore */
(() => {
  const $ = (id) => document.getElementById(id);
  const sizes = document.querySelectorAll("[data-size]");
  const best = {};
  const key = (size) => "mini-games:slider:best:v1:" + size;
  let game;
  for (const button of sizes) {
    const size = Number(button.dataset.size);
    try {
      const value = Number(localStorage.getItem(key(size)));
      if (Number.isSafeInteger(value) && value > 0) best[size] = value;
    } catch {
      // Score tracking also works in memory.
    }
    button.onclick = () => {
      if (game.size !== size) start(size);
    };
  }

  function start(size) {
    game = SliderCore.createGame(size);
    $("board").style.setProperty("--size", size);
    for (const button of sizes) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.size) === size));
    }
    $("board").replaceChildren();
    game.board.forEach((_, index) => {
      const tile = document.createElement("button");
      tile.onclick = () => slide(index);
      $("board").append(tile);
    });
    render();
  }

  function slide(index) {
    const next = SliderCore.move(game, index);
    if (next === game) return;
    game = next;
    if (game.won && game.moves < (best[game.size] || Infinity)) {
      best[game.size] = game.moves;
      try {
        localStorage.setItem(key(game.size), String(game.moves));
      } catch {
        // The score remains available until this page closes.
      }
    }
    render();
    if (game.won) $("shuffle").focus({ preventScroll: true });
  }

  function render() {
    const { board, size, moves, won } = game;
    const choices = SliderCore.neighbors(size, board.indexOf(0));
    board.forEach((value, i) => {
      const tile = $("board").children[i];
      const active = choices.includes(i) && !won;
      tile.textContent = value || "";
      tile.className = !value ? "blank" : value === i + 1 ? "placed" : "";
      tile.setAttribute("aria-label", "第" + (Math.floor(i / size) + 1) + "行第" +
        (i % size + 1) + "列，" + (value || "空格"));
      tile.setAttribute("aria-disabled", String(!active));
      tile.tabIndex = active ? 0 : -1;
    });
    $("moves").textContent = moves;
    $("best").textContent = best[size] || "—";
    $("undo").disabled = !moves;
    $("restart").disabled = !moves;
    $("status").textContent = won ? "完成！共用了 " + moves + " 步。" : "绿色数字已就位";
    $("board").classList.toggle("won", won);
  }

  $("undo").onclick = () => { game = SliderCore.undo(game); render(); };
  $("restart").onclick = () => { game = SliderCore.restart(game); render(); };
  $("shuffle").onclick = () => start(game.size);
  window.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const directions = { ArrowUp: -game.size, ArrowDown: game.size, ArrowLeft: -1, ArrowRight: 1 };
    if (!Object.hasOwn(directions, event.key)) return;
    event.preventDefault();
    slide(game.board.indexOf(0) + directions[event.key]);
  });
  start(3);
})();
