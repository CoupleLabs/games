/* global GomokuCore */
(() => {
  const { SIZES, LEVELS, createGame, play, undo, threats, chooseMove, hintFor } = GomokuCore;
  const PREFS_KEY = "mini-games:gomoku:prefs:v1";
  const WINS_KEY = "mini-games:gomoku:ai-wins:v1";
  const LEVEL_NAMES = { easy: "轻松", normal: "标准", hard: "高手" };
  const HUMAN = 1;
  const AI = -1;

  const $ = (id) => document.getElementById(id);
  const board = $("board");
  const levelRow = $("level-row");
  const dangerToggle = $("danger");
  const trophiesEl = $("trophies");
  const modeBtns = Array.from(document.querySelectorAll("[data-mode]"));
  const levelBtns = Array.from(document.querySelectorAll("[data-level]"));
  const color = (side) => (side === 1 ? "黑方" : "白方");

  function readJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage errors
    }
  }

  const savedPrefs = readJson(PREFS_KEY, {});
  let mode = savedPrefs.mode === "duo" ? "duo" : "ai";
  let level = LEVELS.includes(savedPrefs.level) ? savedPrefs.level : "easy";
  let wins = (Array.isArray(readJson(WINS_KEY, [])) ? readJson(WINS_KEY, []) : []).filter((l) =>
    LEVELS.includes(l)
  );
  wins = Array.from(new Set(wins));

  let game;
  let cursor;
  let hintIndex = null;
  let statusOverride = "";
  let timer = null;

  function savePrefs() {
    writeJson(PREFS_KEY, { mode, level });
  }

  function isAiTurn() {
    return mode === "ai" && !game.over && game.turn === AI;
  }

  function renderTrophies() {
    if (!trophiesEl) return;
    const parts = LEVELS.map((lv) => `${LEVEL_NAMES[lv]} ${wins.includes(lv) ? "⭐" : "☆"}`);
    trophiesEl.textContent = `打败电脑：${parts.join(" ")}`;
  }

  function recordAiWin() {
    if (mode !== "ai" || !game.over || !game.line.length) return;
    const winner = game.board[game.history.at(-1)];
    if (winner !== HUMAN) return;
    if (!wins.includes(level)) {
      wins = wins.concat(level);
      writeJson(WINS_KEY, wins);
    }
    statusOverride = `🎉 你打败了「${LEVEL_NAMES[level]}」电脑！`;
    if (window.GameLibrary && typeof window.GameLibrary.report === "function") {
      window.GameLibrary.report("gomoku", { completed: wins.length, total: 3 });
    }
  }

  function renderControls() {
    for (const btn of modeBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode));
    }
    for (const btn of levelBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.level === level));
    }
    if (levelRow) {
      levelRow.hidden = mode !== "ai";
    }
    renderTrophies();
  }

  function computeStatus() {
    if (statusOverride) return statusOverride;
    const { history, turn, over, line } = game;
    const last = history.at(-1);
    if (over) {
      if (!line.length) return "棋盘已满，平局";
      const winner = game.board[last];
      if (mode === "ai") {
        return winner === HUMAN
          ? `黑方获胜 · 连成 ${line.length} 子`
          : `电脑（白方）获胜 · 连成 ${line.length} 子`;
      }
      return `${color(winner)}获胜 · 连成 ${line.length} 子`;
    }
    if (isAiTurn()) return "电脑思考中…";
    if (mode === "ai") {
      return `轮到你（黑方）${last === undefined ? " · 黑先白后" : " · 金点标记上一手"}`;
    }
    return `${color(turn)}落子${last === undefined ? " · 黑先白后" : " · 金点标记上一手"}`;
  }

  function render() {
    clearTimeout(timer);
    timer = null;

    const { history, turn, over, line, size } = game;
    const last = history.at(-1);
    const aiThinking = isAiTurn();

    let dangerSet = new Set();
    let warnSet = new Set();
    if (!over && dangerToggle && dangerToggle.checked && history.length > 0 && turn) {
      const oppThreats = threats(game.board, size, -turn);
      dangerSet = new Set(oppThreats.win);
      warnSet = new Set(oppThreats.four);
    }

    for (let i = 0; i < game.board.length; i += 1) {
      const cell = board.children[i];
      const side = game.board[i];
      const point = String.fromCharCode(65 + (i % size)) + (size - Math.floor(i / size));
      cell.className = side ? (side === 1 ? "black" : "white") : "";
      cell.classList.toggle("last", i === last);
      cell.classList.toggle("win", line.includes(i));
      cell.classList.toggle("hint", hintIndex === i && !side);
      cell.classList.toggle("danger", !side && dangerSet.has(i));
      cell.classList.toggle("warn", !side && !dangerSet.has(i) && warnSet.has(i));
      cell.setAttribute(
        "aria-label",
        `${point} ${side ? color(side) : "空位"}${i === last ? " 最后一手" : ""}`
      );
      cell.setAttribute("aria-disabled", String(over || !!side || aiThinking));
      cell.tabIndex = i === cursor ? 0 : -1;
    }

    $("undo").disabled = !history.length;
    if ($("hint")) {
      $("hint").disabled = over || aiThinking;
    }
    $("moves").textContent = history.length;
    $("turn").textContent = over ? "结束" : aiThinking ? "电脑" : color(turn);
    $("status").textContent = computeStatus();
    renderControls();

    if (aiThinking) {
      timer = setTimeout(() => {
        const idx = chooseMove(game, level);
        if (idx !== null) {
          applyMove(idx);
        }
      }, 350);
    }
  }

  function applyMove(index) {
    const next = play(game, index);
    if (next === game) return;
    cursor = index;
    game = next;
    hintIndex = null;
    statusOverride = "";
    recordAiWin();
    if (window.KidsAudio) {
      if (game.over && game.line.length) {
        const winner = game.board[game.history.at(-1)];
        if (mode === "ai" && winner === AI) window.KidsAudio.bad();
        else window.KidsAudio.win();
      } else {
        window.KidsAudio.tap();
      }
    }
    render();
  }

  function start(size) {
    clearTimeout(timer);
    timer = null;
    game = createGame(size);
    cursor = Math.floor(game.board.length / 2);
    hintIndex = null;
    statusOverride = "";
    board.style.setProperty("--cols", size);
    board.replaceChildren();
    for (const option of $("sizes").children) {
      option.setAttribute("aria-pressed", String(Number(option.dataset.size) === size));
    }
    game.board.forEach((_, index) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.onclick = () => {
        if (isAiTurn()) return;
        applyMove(index);
      };
      board.append(cell);
    });
    render();
  }

  board.onkeydown = (event) => {
    const { size } = game;
    const index = event.target.tabIndex === 0 ? cursor : [...board.children].indexOf(event.target);
    const row = Math.floor(index / size), col = index % size;
    const steps = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] };
    if (!Object.hasOwn(steps, event.key)) return;
    event.preventDefault();
    const [dr, dc] = steps[event.key];
    if (row + dr < 0 || row + dr >= size || col + dc < 0 || col + dc >= size) return;
    board.children[cursor].tabIndex = -1;
    cursor = index + dr * size + dc;
    board.children[cursor].tabIndex = 0;
    board.children[cursor].focus();
  };

  for (const btn of modeBtns) {
    btn.onclick = () => {
      const nextMode = btn.dataset.mode === "duo" ? "duo" : "ai";
      if (nextMode === mode) return;
      mode = nextMode;
      savePrefs();
      start(game.size);
    };
  }

  for (const btn of levelBtns) {
    btn.onclick = () => {
      const nextLevel = btn.dataset.level;
      if (!LEVELS.includes(nextLevel) || nextLevel === level) return;
      level = nextLevel;
      savePrefs();
      start(game.size);
    };
  }

  if (dangerToggle) {
    dangerToggle.onchange = () => render();
  }

  $("undo").onclick = () => {
    if (!game.history.length) return;
    clearTimeout(timer);
    timer = null;
    if (mode === "ai") {
      do {
        cursor = game.history.at(-1);
        game = undo(game);
      } while (game.turn !== HUMAN && game.history.length > 0);
    } else {
      cursor = game.history.at(-1);
      game = undo(game);
    }
    hintIndex = null;
    statusOverride = "";
    render();
  };

  if ($("hint")) {
    $("hint").onclick = () => {
      if (game.over || isAiTurn()) return;
      const hint = hintFor(game);
      if (!hint) return;
      hintIndex = hint.index;
      statusOverride = hint.text;
      if (window.KidsAudio) window.KidsAudio.hint();
      render();
    };
  }

  $("restart").onclick = () => start(game.size);

  if (window.KidsShell && typeof window.KidsShell.mountSoundToggle === "function") {
    const actionsRow = $("restart") && $("restart").parentElement;
    if (actionsRow) window.KidsShell.mountSoundToggle(actionsRow);
  }

  for (const size of SIZES) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${size} × ${size}`;
    button.dataset.size = size;
    button.onclick = () => {
      if (game.size !== size) start(size);
    };
    $("sizes").append(button);
  }

  start(9);
})();
