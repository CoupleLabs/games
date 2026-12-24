/* global HangmanCore */
(function () {
  const { CATEGORIES, BANK, LEVELS, filterByLevel, createGame, useClue, guessLetter } = HangmanCore;
  const PREFS_KEY = "mini-games:hangman:prefs:v1";
  const LEARNED_KEY = "mini-games:hangman:learned:v1";
  const LEVEL_KEYS = Object.keys(LEVELS);
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const canSpeak = "speechSynthesis" in window;

  const statusEl = document.getElementById("status");
  const remainingEl = document.getElementById("remaining");
  const wrongEl = document.getElementById("wrong");
  const learnedEl = document.getElementById("learned");
  const balloonsEl = document.getElementById("balloons");
  const clueEl = document.getElementById("clue");
  const clueEmojiEl = document.getElementById("clue-emoji");
  const clueZhEl = document.getElementById("clue-zh");
  const clueCatEl = document.getElementById("clue-cat");
  const showClueBtn = document.getElementById("show-clue");
  const maskEl = document.getElementById("mask");
  const hintEl = document.getElementById("result-hint");
  const keyboardEl = document.getElementById("keyboard");
  const speakBtn = document.getElementById("speak");
  const restartBtn = document.getElementById("restart");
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

  function speakWord(word) {
    if (!canSpeak || !word) return;
    try {
      const u = new SpeechSynthesisUtterance(String(word).toLowerCase());
      u.lang = "en-US";
      u.rate = 0.8;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch {
      // ignore speech errors
    }
  }

  const validWords = new Set(BANK.map((e) => e.word));
  const savedPrefs = readJson(PREFS_KEY, {});
  let level = LEVEL_KEYS.includes(savedPrefs.level) ? savedPrefs.level : "easy";
  let learned = (Array.isArray(readJson(LEARNED_KEY, [])) ? readJson(LEARNED_KEY, []) : []).filter(
    (w) => validWords.has(w)
  );
  learned = Array.from(new Set(learned));

  let lastWord = "";
  let game = startRound();

  function savePrefs() {
    writeJson(PREFS_KEY, { level });
  }

  function startRound() {
    const cfg = LEVELS[level] || LEVELS.easy;
    const pool = filterByLevel(BANK, level);
    let candidatePool = pool;
    try {
      if (window.Guardian && typeof window.Guardian.mistakeKetWords === "function") {
        const mistakeSet = new Set(
          window.Guardian.mistakeKetWords().map((w) => String(w).toUpperCase())
        );
        const priority = pool.filter(
          (e) => mistakeSet.has(e.word) && e.word !== lastWord
        );
        if (priority.length > 0) candidatePool = priority;
      }
    } catch {
      // ignore guardian bridge errors
    }
    const make = () =>
      createGame({
        words: candidatePool,
        maxWrong: cfg.maxWrong,
        revealFirst: cfg.revealFirst,
        clueShown: cfg.freeClue,
      });
    let next = make();
    if (candidatePool.length > 1 && next.word === lastWord) {
      next = make();
    }
    lastWord = next.word;
    return next;
  }

  function handleWin() {
    if (!learned.includes(game.word)) {
      learned = learned.concat(game.word);
      writeJson(LEARNED_KEY, learned);
    }
    if (window.GameLibrary && typeof window.GameLibrary.report === "function") {
      window.GameLibrary.report("hangman", { completed: learned.length, total: BANK.length });
    }
    speakWord(game.word);
  }

  function applyGuess(letter) {
    if (game.status !== "playing") return;
    const prevStatus = game.status;
    const next = guessLetter(game, letter);
    if (next === game) return;
    game = next;
    if (prevStatus === "playing" && game.status === "won") {
      handleWin();
    }
    render();
  }

  function statusText() {
    if (game.status === "won") return "猜对啦！";
    if (game.status === "lost") return "气球飞完啦";
    return "猜词中";
  }

  function hintText() {
    const entry = game.entry || {};
    const meaning = entry.zh ? `（${entry.zh}${entry.emoji ? " " + entry.emoji : ""}）` : "";
    if (game.status === "won") return `太棒了！${game.word}${meaning}`;
    if (game.status === "lost") return `正确答案是：${game.word}${meaning}`;
    return "按键盘字母或点击下方字母键开始猜词。";
  }

  function renderBalloons() {
    if (!balloonsEl) return;
    balloonsEl.innerHTML = "";
    balloonsEl.setAttribute("aria-label", `剩余 ${game.remaining} 次机会`);
    for (let i = 0; i < game.maxWrong; i += 1) {
      const span = document.createElement("span");
      span.textContent = i < game.remaining ? "🎈" : "💥";
      balloonsEl.appendChild(span);
    }
  }

  function renderClue() {
    const entry = game.entry || {};
    const visible = game.clueShown || game.status !== "playing";
    if (clueEl) {
      clueEl.hidden = !visible;
    }
    if (clueEmojiEl) clueEmojiEl.textContent = entry.emoji || "";
    if (clueZhEl) clueZhEl.textContent = entry.zh || "";
    if (clueCatEl) {
      const catName = CATEGORIES[entry.category] || "";
      clueCatEl.textContent = catName;
      clueCatEl.hidden = !catName;
    }
    if (showClueBtn) {
      showClueBtn.hidden = visible;
      showClueBtn.disabled = game.status !== "playing" || game.remaining <= 1;
    }
  }

  function renderKeyboard() {
    keyboardEl.innerHTML = "";
    for (const letter of letters) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "key";
      button.textContent = letter;
      if (game.guesses.has(letter)) {
        button.classList.add("used");
        button.classList.add(game.word.includes(letter) ? "correct" : "wrong");
      }
      button.disabled = game.status !== "playing" || game.guesses.has(letter);
      button.addEventListener("click", () => applyGuess(letter));
      keyboardEl.appendChild(button);
    }
  }

  function render() {
    for (const btn of levelBtns) {
      btn.setAttribute("aria-pressed", String(btn.dataset.level === level));
    }
    statusEl.textContent = statusText();
    remainingEl.textContent = String(game.remaining);
    wrongEl.textContent = game.wrongGuesses.length > 0 ? game.wrongGuesses.join(" ") : "-";
    if (learnedEl) {
      learnedEl.textContent = `已学会 ${learned.length} / ${BANK.length} 个单词`;
    }
    maskEl.textContent = game.mask.split("").join(" ");
    hintEl.textContent = hintText();
    renderBalloons();
    renderClue();
    renderKeyboard();
    if (speakBtn) {
      speakBtn.hidden = !canSpeak;
      speakBtn.disabled = !(level === "easy" || level === "ket" || game.status !== "playing");
    }
  }

  for (const btn of levelBtns) {
    btn.addEventListener("click", () => {
      const nextLevel = btn.dataset.level;
      if (!LEVEL_KEYS.includes(nextLevel) || nextLevel === level) return;
      level = nextLevel;
      savePrefs();
      game = startRound();
      render();
    });
  }

  if (showClueBtn) {
    showClueBtn.addEventListener("click", () => {
      const next = useClue(game);
      if (next !== game) {
        game = next;
        render();
      }
    });
  }

  if (speakBtn) {
    speakBtn.addEventListener("click", () => {
      if (level === "easy" || level === "ket" || game.status !== "playing") {
        speakWord(game.word);
      }
    });
  }

  window.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector("dialog[open]")) return;
    const tag = event.target && event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (event.key.length !== 1) return;
    const letter = event.key.toUpperCase();
    if (!/^[A-Z]$/.test(letter)) return;
    applyGuess(letter);
  });

  window.addEventListener("guardian:pause", () => {
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  });

  restartBtn.addEventListener("click", () => {
    game = startRound();
    render();
  });

  render();
})();
