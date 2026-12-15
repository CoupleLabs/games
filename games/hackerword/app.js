/* global HackerwordCore */
(function () {
  const { createGame, submitGuess } = HackerwordCore;

  const gridEl = document.getElementById("grid");
  const inputEl = document.getElementById("guess");
  const submitEl = document.getElementById("submit");
  const resetEl = document.getElementById("reset");
  const statusEl = document.getElementById("status");
  const attemptsEl = document.getElementById("attempts");
  const secretEl = document.getElementById("secret");
  const messageEl = document.getElementById("message");

  let game = createGame();

  function setMessage(text) {
    if (messageEl) messageEl.textContent = text;
  }

  function renderGrid() {
    gridEl.innerHTML = "";
    for (let row = 0; row < game.maxAttempts; row += 1) {
      const entry = game.guesses[row];
      for (let col = 0; col < game.length; col += 1) {
        const tile = document.createElement("span");
        tile.className = "tile";
        if (entry) {
          tile.textContent = entry.word[col];
          tile.classList.add(entry.score[col]);
        } else {
          tile.textContent = "_";
        }
        gridEl.appendChild(tile);
      }
    }
  }

  function renderStatus() {
    attemptsEl.textContent = `${game.guesses.length}/${game.maxAttempts}`;
    secretEl.textContent = game.status === "playing" ? "*".repeat(game.length) : game.secret.toUpperCase();
    statusEl.textContent = game.status === "won" ? "猜对啦！" : game.status === "lost" ? "次数用完" : "猜词中";
    inputEl.maxLength = game.length;
    inputEl.placeholder = `输入 ${game.length} 个英文字母`;
    inputEl.disabled = game.status !== "playing";
    submitEl.disabled = game.status !== "playing";
  }

  function render() {
    renderGrid();
    renderStatus();
  }

  function submit() {
    if (game.status !== "playing") return;
    const cleaned = inputEl.value.trim();
    if (!new RegExp(`^[a-zA-Z]{${game.length}}$`).test(cleaned)) {
      setMessage(`请输入 ${game.length} 个英文字母`);
      inputEl.focus();
      return;
    }
    setMessage("");
    game = submitGuess(game, cleaned);
    inputEl.value = "";
    render();
    inputEl.focus();
  }

  submitEl.addEventListener("click", submit);
  inputEl.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      submit();
    }
  });

  resetEl.addEventListener("click", () => {
    game = createGame();
    inputEl.value = "";
    setMessage("");
    render();
    inputEl.focus();
  });

  render();
})();
