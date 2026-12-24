/* global HackerwordCore */
(function () {
  const { BANK, LEVELS, createGame, submitGuess, keyStates } = HackerwordCore;
  const PREFS_KEY = "mini-games:hackerword:prefs:v1";
  const LEARNED_KEY = "mini-games:hackerword:learned:v1";
  const ALL_LEVELS = [...LEVELS, ...(Array.isArray(BANK.ket) ? ["ket"] : [])];
  const TOTAL_WORDS = ALL_LEVELS.reduce((sum, lv) => sum + BANK[lv].length, 0);
  const ALL_WORDS = new Set(ALL_LEVELS.flatMap((lv) => BANK[lv].map((e) => e.word)));
  const canSpeak = "speechSynthesis" in window;
  const KEY_ROWS = [
    ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
    ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
    ["Enter", "z", "x", "c", "v", "b", "n", "m", "Backspace"],
  ];

  const gridEl = document.getElementById("grid");
  const keyboardEl = document.getElementById("keyboard");
  const resetEl = document.getElementById("reset");
  const speakEl = document.getElementById("speak");
  const statusEl = document.getElementById("status");
  const attemptsEl = document.getElementById("attempts");
  const secretEl = document.getElementById("secret");
  const messageEl = document.getElementById("message");
  const learnedEl = document.getElementById("learned");
  const showClueEl = document.getElementById("show-clue");
  const clueEl = document.getElementById("clue");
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

  function parseLevel(raw) {
    if (raw === "ket" && Array.isArray(BANK.ket)) return "ket";
    const num = Number(raw);
    return LEVELS.includes(num) ? num : null;
  }

  const savedPrefs = readJson(PREFS_KEY, {});
  let level = parseLevel(savedPrefs.level) ?? 3;
  let showClue = savedPrefs.showClue !== false;
  let learned = (Array.isArray(readJson(LEARNED_KEY, [])) ? readJson(LEARNED_KEY, []) : []).filter(
    (w) => ALL_WORDS.has(w)
  );
  learned = Array.from(new Set(learned));

  if (showClueEl) {
    showClueEl.checked = showClue;
  }

  let lastSecret = "";
  let game = startRound();
  let buffer = "";

  function savePrefs() {
    writeJson(PREFS_KEY, { level, showClue });
  }

  function startRound() {
    const pool = BANK[level] || BANK[3];
    try {
      if (window.Guardian && typeof window.Guardian.mistakeKetWords === "function") {
        const mistakeSet = new Set(
          window.Guardian.mistakeKetWords().map((w) => String(w).toLowerCase())
        );
        const priority = pool.filter(
          (e) => mistakeSet.has(e.word) && e.word !== lastSecret
        );
        if (priority.length > 0) {
          const picked = priority[Math.floor(Math.random() * priority.length)];
          lastSecret = picked.word;
          return createGame({ secret: picked.word });
        }
      }
    } catch {
      // ignore guardian bridge errors
    }
    let next = createGame({ level });
    if (pool.length > 1 && next.secret === lastSecret) {
      next = createGame({ level });
    }
    lastSecret = next.secret;
    return next;
  }

  function setMessage(text) {
    if (messageEl) messageEl.textContent = text;
  }

  function formatAnswer() {
    const entry = game.entry || {};
    const upper = game.secret.toUpperCase();
    if (entry.zh) {
      return `${upper}（${entry.emoji ? entry.emoji + " " : ""}${entry.zh}）`;
    }
    return upper;
  }

  function renderGrid() {
    gridEl.style.setProperty("--len", String(game.length));
    gridEl.innerHTML = "";
    const activeRow = game.status === "playing" ? game.guesses.length : -1;
    for (let row = 0; row < game.maxAttempts; row += 1) {
      const entry = game.guesses[row];
      for (let col = 0; col < game.length; col += 1) {
        const tile = document.createElement("span");
        tile.className = "tile";
        if (entry) {
          tile.textContent = entry.word[col];
          tile.classList.add(entry.score[col]);
        } else if (row === activeRow && col < buffer.length) {
          tile.textContent = buffer[col];
          tile.classList.add("active");
        } else {
          tile.textContent = "_";
        }
        gridEl.appendChild(tile);
      }
    }
  }

  function renderKeyboard() {
    if (!keyboardEl) return;
    const states = keyStates(game);
    keyboardEl.innerHTML = "";
    for (const row of KEY_ROWS) {
      const rowEl = document.createElement("div");
      rowEl.className = "kb-row";
      for (const k of row) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.key = k;
        const cls = ["kb-key"];
        if (k === "Enter" || k === "Backspace") {
          cls.push("wide");
          btn.textContent = k === "Enter" ? "提交" : "删除";
        } else {
          btn.textContent = k.toUpperCase();
          if (states[k]) cls.push(states[k]);
        }
        btn.className = cls.join(" ");
        btn.disabled = game.status !== "playing";
        btn.addEventListener("click", () => handleKey(k));
        rowEl.appendChild(btn);
      }
      keyboardEl.appendChild(rowEl);
    }
  }

  function renderStatus() {
    for (const btn of levelBtns) {
      btn.setAttribute("aria-pressed", String(String(btn.dataset.level) === String(level)));
    }
    attemptsEl.textContent = `${game.guesses.length}/${game.maxAttempts}`;
    secretEl.textContent = game.status === "playing" ? "*".repeat(game.length) : formatAnswer();
    statusEl.textContent =
      game.status === "won" ? "猜对啦！" : game.status === "lost" ? "次数用完" : "猜词中";
    if (clueEl) {
      const entry = game.entry || {};
      clueEl.textContent = entry.zh ? `${entry.emoji ? entry.emoji + " " : ""}${entry.zh}` : "";
      clueEl.hidden = !showClue || !entry.zh;
    }
    if (learnedEl) {
      learnedEl.textContent = `已学会 ${learned.length} / ${TOTAL_WORDS} 个单词`;
    }
    if (speakEl) {
      speakEl.hidden = !canSpeak || game.status === "playing";
    }
  }

  function render() {
    renderGrid();
    renderKeyboard();
    renderStatus();
  }

  function finishRound(prevStatus) {
    if (prevStatus !== "playing" || game.status === "playing") return;
    if (game.status === "won") {
      if (!learned.includes(game.secret)) {
        learned = learned.concat(game.secret);
        writeJson(LEARNED_KEY, learned);
      }
      if (window.GameLibrary && typeof window.GameLibrary.report === "function") {
        window.GameLibrary.report("hackerword", { completed: learned.length, total: TOTAL_WORDS });
      }
      setMessage(`太棒了！答案是 ${formatAnswer()}`);
    } else {
      setMessage(`正确答案是 ${formatAnswer()}`);
    }
    speakWord(game.secret);
  }

  function handleKey(key) {
    if (game.status !== "playing") return;
    if (key === "Backspace") {
      if (buffer.length > 0) {
        buffer = buffer.slice(0, -1);
        setMessage("");
        renderGrid();
      }
      return;
    }
    if (key === "Enter") {
      if (buffer.length < game.length) {
        setMessage(`还差 ${game.length - buffer.length} 个字母`);
        return;
      }
      const prevStatus = game.status;
      setMessage("");
      game = submitGuess(game, buffer);
      buffer = "";
      finishRound(prevStatus);
      render();
      return;
    }
    if (/^[a-z]$/i.test(key) && buffer.length < game.length) {
      buffer += key.toLowerCase();
      setMessage("");
      renderGrid();
    }
  }

  for (const btn of levelBtns) {
    btn.addEventListener("click", () => {
      const nextLv = parseLevel(btn.dataset.level);
      if (nextLv === null || nextLv === level) return;
      level = nextLv;
      savePrefs();
      game = startRound();
      buffer = "";
      setMessage("");
      render();
    });
  }

  if (showClueEl) {
    showClueEl.addEventListener("change", () => {
      showClue = showClueEl.checked;
      savePrefs();
      renderStatus();
    });
  }

  if (speakEl) {
    speakEl.addEventListener("click", () => speakWord(game.secret));
  }

  resetEl.addEventListener("click", () => {
    game = startRound();
    buffer = "";
    setMessage("");
    render();
  });

  window.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (document.querySelector("dialog[open]")) return;
    const tag = event.target && event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (event.key === "Backspace" || event.key === "Enter") {
      event.preventDefault();
      handleKey(event.key);
      return;
    }
    if (event.key.length === 1 && /^[a-zA-Z]$/.test(event.key)) {
      handleKey(event.key);
    }
  });

  window.addEventListener("guardian:pause", () => {
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  });

  render();
})();
