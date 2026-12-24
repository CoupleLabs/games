/* global TicTacToeCore */
(function () {
  const { LEVELS, createGame, makeMove, nextToVanish, chooseMove, hintFor } = TicTacToeCore;
  const PREFS_KEY = "mini-games:tictactoe:prefs:v1";
  const WINS_KEY = "mini-games:tictactoe:ai-wins:v1";
  const LEVEL_NAMES = { easy: "轻松", normal: "标准", hard: "高手" };
  const HUMAN = "X";
  const AI = "O";

  const boardEl = document.getElementById("board");
  const turnEl = document.getElementById("turn");
  const statusEl = document.getElementById("status");
  const variantTipEl = document.getElementById("variant-tip");
  const levelRow = document.getElementById("level-row");
  const hintBtn = document.getElementById("hint");
  const restartBtn = document.getElementById("restart");
  const trophiesEl = document.getElementById("trophies");
  const coachEl = document.getElementById("coach");
  const modeBtns = Array.from(document.querySelectorAll("[data-mode]"));
  const levelBtns = Array.from(document.querySelectorAll("[data-level]"));
  const variantBtns = Array.from(document.querySelectorAll("[data-variant]"));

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
  let variant = savedPrefs.variant === "vanish" ? "vanish" : "classic";
  let wins = (Array.isArray(readJson(WINS_KEY, [])) ? readJson(WINS_KEY, []) : []).filter((l) =>
    LEVELS.includes(l)
  );
  wins = Array.from(new Set(wins));

  let game = createGame({ variant });
  let hintIndex = null;
  let coachText = "";
  let timer = null;

  function savePrefs() {
    writeJson(PREFS_KEY, { mode, level, variant });
  }

  function isAiTurn() {
    return mode === "ai" && game.status === "playing" && game.current === AI;
  }

  function statusText() {
    if (mode === "ai") {
      if (game.status === "won") {
        return game.winner === HUMAN ? "你赢了！" : "电脑赢了，再试一次";
      }
      if (game.status === "draw") return "平局";
      return game.current === AI ? "电脑思考中…" : "轮到你（X）";
    }
    if (game.status === "won") return `${game.winner} 获胜`;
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
      window.GameLibrary.report("tictactoe", { completed: wins.length, total: 3 });
    }
  }

  function applyMove(index) {
    const next = makeMove(game, index);
    if (next === game) return;
    game = next;
    hintIndex = null;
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
    for (const btn of variantBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.variant === variant));
    }
    if (levelRow) {
      levelRow.hidden = mode !== "ai";
    }
    if (variantTipEl) {
      variantTipEl.textContent =
        variant === "vanish"
          ? "每人最多 3 个棋子，下第 4 个时最早的那个会消失——永远不会平局！"
          : "经典规则：3×3 棋盘，先连成 3 个获胜。";
    }
    renderTrophies();
  }

  function render() {
    clearTimeout(timer);
    timer = null;

    const aiThinking = isAiTurn();
    const winSet = new Set(game.winningLine || []);
    const fading = nextToVanish(game);
    boardEl.innerHTML = "";

    for (let i = 0; i < 9; i += 1) {
      const button = document.createElement("button");
      button.type = "button";
      const cls = ["cell"];
      if (game.board[i] === "X") cls.push("mark-x");
      if (game.board[i] === "O") cls.push("mark-o");
      if (winSet.has(i)) cls.push("win");
      if (hintIndex === i) cls.push("hint");
      if (fading === i) cls.push("fading");
      button.className = cls.join(" ");
      button.textContent = game.board[i] || "";
      button.disabled = game.status !== "playing" || Boolean(game.board[i]) || aiThinking;
      button.addEventListener("click", () => {
        if (isAiTurn()) return;
        applyMove(i);
      });
      boardEl.appendChild(button);
    }

    turnEl.textContent =
      game.status === "playing" ? (aiThinking ? "电脑" : game.current) : "-";
    statusEl.textContent = statusText();
    if (hintBtn) {
      hintBtn.disabled = game.status !== "playing" || aiThinking;
    }
    if (coachEl) {
      coachEl.textContent = coachText;
    }
    renderControls();

    if (aiThinking) {
      timer = setTimeout(() => {
        const idx = chooseMove(game, level);
        if (idx !== null) {
          applyMove(idx);
        }
      }, 400);
    }
  }

  function resetGame() {
    clearTimeout(timer);
    timer = null;
    game = createGame({ variant });
    hintIndex = null;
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

  for (const btn of variantBtns) {
    btn.addEventListener("click", () => {
      const nextVariant = btn.dataset.variant === "vanish" ? "vanish" : "classic";
      if (nextVariant === variant) return;
      variant = nextVariant;
      savePrefs();
      resetGame();
    });
  }

  if (hintBtn) {
    hintBtn.addEventListener("click", () => {
      if (game.status !== "playing" || isAiTurn()) return;
      const hint = hintFor(game);
      if (!hint) return;
      hintIndex = hint.index;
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
