/* global ReversiCore */
(() => {
  const C = ReversiCore;
  const $ = (id) => document.getElementById(id);
  const board = $("board");
  const history = [];
  const color = (side) => (side === C.BLACK ? "黑方" : "白方");
  const progressKey = "mini-games:reversi:progress:v1";

  let wins = { easy: 0, normal: 0, hard: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(progressKey) || "{}");
    if (raw && typeof raw === "object") wins = { ...wins, ...raw };
  } catch {}

  let boardSize = 8;
  let aiLevel = "easy";
  let mode = "ai";
  let coachPick = -1;
  let celebrated = false;
  let game = C.createGame(boardSize);
  let timer;

  function reportWin(creditSolve) {
    try {
      localStorage.setItem(progressKey, JSON.stringify(wins));
    } catch {}
    if (window.KidsShell) {
      const done = ["easy", "normal", "hard"].filter((k) => wins[k] > 0).length;
      window.KidsShell.reportProgress(
        "reversi",
        {
          completed: done,
          total: 3,
          stars: done * 3,
        },
        creditSolve,
      );
    }
  }

  const computerTurn = () => mode === "ai" && game.turn === C.WHITE;

  function buildBoardDOM() {
    board.style.setProperty("--cols", String(boardSize));
    board.replaceChildren();
    const total = boardSize * boardSize;
    for (let i = 0; i < total; i++) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.addEventListener("click", () => {
        if (!computerTurn()) play(i);
      });
      board.append(cell);
    }
  }

  function play(index) {
    const next = C.play(game, index);
    if (next === game) return;
    history.push(game);
    game = next;
    coachPick = -1;
    if (window.KidsAudio && !game.over) {
      window.KidsAudio.flip();
    }
    if (game.over && !celebrated) {
      celebrated = true;
      const { black, white, winner } = C.score(game.board);
      if (mode === "ai" && winner === C.BLACK) {
        wins[aiLevel] = (wins[aiLevel] || 0) + 1;
        reportWin(true);
        const stars = aiLevel === "hard" ? 3 : aiLevel === "normal" ? 2 : 2;
        if (window.KidsShell) {
          window.KidsShell.celebrate(
            "黑白棋获胜！",
            `黑方 ${black} : ${white} 战胜电脑`,
            stars,
          );
        }
      } else if (mode === "duo" && winner !== 0 && window.KidsShell) {
        window.KidsShell.celebrate(
          `${color(winner)}获胜！`,
          `${black} 比 ${white}`,
          2,
        );
      }
    }
    render();
  }

  function render() {
    clearTimeout(timer);
    const n = game.size || boardSize;
    if (board.children.length !== n * n) buildBoardDOM();
    const corners = new Set([0, n - 1, n * (n - 1), n * n - 1]);

    const { black, white, winner } = C.score(game.board);
    $("black").textContent = black;
    $("white").textContent = white;
    $("white-label").textContent = mode === "ai" ? "白方 · 电脑" : "白方";
    if ($("ai-row")) $("ai-row").hidden = mode !== "ai";
    $("undo").disabled = !history.length;
    const moves = game.over ? [] : C.legalMoves(game.board, game.turn);
    const pass = game.passed ? color(game.passed) + "无棋可下，跳过。" : "";
    $("status").textContent = game.over
      ? (winner ? color(winner) + "获胜" : "平局") +
        " · " +
        black +
        " 比 " +
        white
      : pass +
        (computerTurn()
          ? "白方思考中…"
          : color(game.turn) + "落子 · " + moves.length + " 处可选");

    const showHints = $("hints").checked;
    for (const [i, cell] of [...board.children].entries()) {
      const value = game.board[i];
      const legal = moves.includes(i) && !computerTurn();
      cell.className = value ? (value === C.BLACK ? "black" : "white") : "";
      if (corners.has(i)) cell.classList.add("corner-cell");
      cell.classList.toggle("last", i === game.last);
      cell.classList.toggle("hint", legal && showHints);
      cell.classList.toggle("coach-pick", i === coachPick);
      if (legal && showHints) {
        const cnt = C.flips(game.board, i, game.turn).length;
        cell.innerHTML = `<span class="flip-num">+${cnt}</span>`;
      } else {
        cell.textContent = "";
      }
      cell.setAttribute("aria-disabled", String(!legal));
      cell.tabIndex = legal ? 0 : -1;
      const label = value ? color(value) : legal ? "可以落子" : "空位";
      cell.setAttribute(
        "aria-label",
        "第" + (Math.floor(i / n) + 1) + "行第" + ((i % n) + 1) + "列，" + label,
      );
    }
    if (computerTurn())
      timer = setTimeout(() => play(C.chooseMove(game, aiLevel)), 380);
  }

  function reset() {
    clearTimeout(timer);
    history.length = 0;
    coachPick = -1;
    celebrated = false;
    game = C.createGame(boardSize);
    buildBoardDOM();
    render();
  }

  for (const button of document.querySelectorAll("[data-mode]")) {
    button.onclick = () => {
      if (mode === button.dataset.mode) return;
      mode = button.dataset.mode;
      for (const option of document.querySelectorAll("[data-mode]")) {
        option.setAttribute("aria-pressed", String(option === button));
      }
      if (window.KidsAudio) window.KidsAudio.tap();
      reset();
    };
  }

  for (const button of document.querySelectorAll("[data-board-size]")) {
    button.onclick = () => {
      const nextSize = Number(button.dataset.boardSize);
      if (boardSize === nextSize) return;
      boardSize = nextSize;
      for (const option of document.querySelectorAll("[data-board-size]")) {
        option.setAttribute("aria-pressed", String(option === button));
      }
      if (window.KidsAudio) window.KidsAudio.tap();
      reset();
    };
  }

  for (const button of document.querySelectorAll("[data-ai]")) {
    button.onclick = () => {
      if (aiLevel === button.dataset.ai) return;
      aiLevel = button.dataset.ai;
      for (const option of document.querySelectorAll("[data-ai]")) {
        option.setAttribute("aria-pressed", String(option === button));
      }
      if (window.KidsAudio) window.KidsAudio.tap();
      reset();
    };
  }

  $("hints").onchange = render;
  $("restart").onclick = () => {
    if (window.KidsAudio) window.KidsAudio.tap();
    reset();
  };
  $("undo").onclick = () => {
    if (!history.length) return;
    clearTimeout(timer);
    coachPick = -1;
    do {
      game = history.pop();
    } while (computerTurn() && history.length);
    if (window.KidsAudio) window.KidsAudio.tap();
    render();
  };
  if ($("coach-btn")) {
    $("coach-btn").onclick = () => {
      if (game.over || computerTurn()) return;
      const h = C.explainHint ? C.explainHint(game) : null;
      if (!h) return;
      coachPick = h.index;
      if (window.KidsAudio) window.KidsAudio.hint();
      if ($("coach-box")) $("coach-box").textContent = h.text;
      render();
    };
  }

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle($("actions-bar"));
  }
  buildBoardDOM();
  reportWin(false);
  render();
})();
