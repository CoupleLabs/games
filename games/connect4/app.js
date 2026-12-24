/* global Connect4Core */
(function () {
  const { LEVELS, createGame, dropDisc, chooseMove, hintFor } = Connect4Core;
  const PREFS_KEY = "mini-games:connect4:prefs:v1";
  const WINS_KEY = "mini-games:connect4:ai-wins:v1";
  const LEVEL_NAMES = { easy: "轻松", normal: "标准", hard: "高手" };
  const HUMAN = "R";
  const AI = "Y";

  const boardEl = document.getElementById("board");
  const turnEl = document.getElementById("turn");
  const statusEl = document.getElementById("status");
  const levelRow = document.getElementById("level-row");
  const undoBtn = document.getElementById("undo");
  const hintBtn = document.getElementById("hint");
  const restartBtn = document.getElementById("restart");
  const trophiesEl = document.getElementById("trophies");
  const coachEl = document.getElementById("coach");
  const modeBtns = Array.from(document.querySelectorAll("[data-mode]"));
  const levelBtns = Array.from(document.querySelectorAll("[data-level]"));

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

  let game = createGame();
  let history = [];
  let hintCell = null;
  let coachText = "";
  let timer = null;

  function savePrefs() {
    writeJson(PREFS_KEY, { mode, level });
  }

  function isAiTurn() {
    return mode === "ai" && game.status === "playing" && game.current === AI;
  }

  function turnText(mark) {
    if (mark === "R") return "红方";
    if (mark === "Y") return "黄方";
    return "-";
  }

  function statusText() {
    if (mode === "ai") {
      if (game.status === "won") {
        return game.winner === HUMAN ? "你赢了！" : "电脑赢了，再试一次";
      }
      if (game.status === "draw") return "平局";
      return game.current === AI ? "电脑思考中…" : "轮到你（红方）";
    }
    if (game.status === "won") return `${turnText(game.winner)}获胜`;
    if (game.status === "draw") return "平局";
    return "对局中";
  }

  function renderTrophies() {
    if (!trophiesEl) return;
    const parts = LEVELS.map((lv) => `${LEVEL_NAMES[lv]} ${wins.includes(lv) ? "⭐" : "☆"}`);
    trophiesEl.textContent = `打败电脑：${parts.join(" ")}`;
  }

  function recordAiWin() {
    if (mode !== "ai" || game.status !== "won" || game.winner !== HUMAN) return;
    if (!wins.includes(level)) {
      wins = wins.concat(level);
      writeJson(WINS_KEY, wins);
    }
    coachText = `🎉 你打败了「${LEVEL_NAMES[level]}」电脑！`;
    if (window.GameLibrary && typeof window.GameLibrary.report === "function") {
      window.GameLibrary.report("connect4", { completed: wins.length, total: 3 });
    }
  }

  function lowestEmptyRow(col) {
    for (let r = game.rows - 1; r >= 0; r -= 1) {
      if (game.board[r][col] === null) return r;
    }
    return -1;
  }

  function applyMove(col) {
    const next = dropDisc(game, col);
    if (next === game) return;
    history.push(game);
    game = next;
    hintCell = null;
    coachText = "";
    recordAiWin();
    if (window.KidsAudio) {
      if (game.status === "won") {
        if (mode === "ai" && game.winner === AI) window.KidsAudio.bad();
        else window.KidsAudio.win();
      } else {
        window.KidsAudio.tap();
      }
    }
    render();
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

  function render() {
    clearTimeout(timer);
    timer = null;

    const aiThinking = isAiTurn();
    const winSet = new Set((game.winningCells || []).map(([r, c]) => `${r}:${c}`));
    boardEl.innerHTML = "";
    for (let r = 0; r < game.rows; r += 1) {
      for (let c = 0; c < game.cols; c += 1) {
        const value = game.board[r][c];
        const button = document.createElement("button");
        button.type = "button";
        const cls = ["cell"];
        if (value) cls.push(value.toLowerCase());
        if (winSet.has(`${r}:${c}`)) cls.push("win");
        if (hintCell && hintCell[0] === r && hintCell[1] === c) cls.push("hint");
        button.className = cls.join(" ");
        button.ariaLabel = `第 ${c + 1} 列，第 ${r + 1} 行`;
        button.disabled = game.status !== "playing" || aiThinking;
        button.addEventListener("click", () => {
          if (isAiTurn()) return;
          applyMove(c);
        });
        boardEl.appendChild(button);
      }
    }

    turnEl.textContent =
      game.status === "playing"
        ? mode === "ai" && game.current === AI
          ? "电脑"
          : turnText(game.current)
        : "-";
    statusEl.textContent = statusText();
    if (undoBtn) {
      undoBtn.disabled = history.length === 0;
    }
    if (hintBtn) {
      hintBtn.disabled = game.status !== "playing" || aiThinking;
    }
    if (coachEl) {
      coachEl.textContent = coachText;
    }
    renderControls();

    if (aiThinking) {
      timer = setTimeout(() => {
        const col = chooseMove(game, level);
        if (col !== null) {
          applyMove(col);
        }
      }, 400);
    }
  }

  function resetGame() {
    clearTimeout(timer);
    timer = null;
    game = createGame();
    history = [];
    hintCell = null;
    coachText = "";
    render();
  }

  for (const btn of modeBtns) {
    btn.addEventListener("click", () => {
      const nextMode = btn.dataset.mode === "duo" ? "duo" : "ai";
      if (nextMode === mode) return;
      mode = nextMode;
      savePrefs();
      resetGame();
    });
  }

  for (const btn of levelBtns) {
    btn.addEventListener("click", () => {
      const nextLevel = btn.dataset.level;
      if (!LEVELS.includes(nextLevel) || nextLevel === level) return;
      level = nextLevel;
      savePrefs();
      resetGame();
    });
  }

  if (undoBtn) {
    undoBtn.addEventListener("click", () => {
      if (history.length === 0) return;
      clearTimeout(timer);
      timer = null;
      if (mode === "ai") {
        do {
          game = history.pop();
        } while (game.current !== HUMAN && history.length > 0);
      } else {
        game = history.pop();
      }
      hintCell = null;
      coachText = "";
      render();
    });
  }

  if (hintBtn) {
    hintBtn.addEventListener("click", () => {
      if (game.status !== "playing" || isAiTurn()) return;
      const hint = hintFor(game);
      if (!hint) return;
      const row = lowestEmptyRow(hint.col);
      hintCell = row >= 0 ? [row, hint.col] : null;
      coachText = hint.text;
      if (window.KidsAudio) window.KidsAudio.hint();
      render();
    });
  }

  restartBtn.addEventListener("click", resetGame);

  if (window.KidsShell && typeof window.KidsShell.mountSoundToggle === "function") {
    const btnRow = restartBtn && restartBtn.parentElement;
    if (btnRow) window.KidsShell.mountSoundToggle(btnRow);
  }

  render();
})();
