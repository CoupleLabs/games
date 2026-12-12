/* global ReversiCore */
(() => {
  const C = ReversiCore;
  const $ = (id) => document.getElementById(id);
  const board = $("board");
  const history = [];
  const color = (side) => side === C.BLACK ? "黑方" : "白方";
  let game = C.createGame();
  let mode = "ai";
  let timer;

  const computerTurn = () => mode === "ai" && game.turn === C.WHITE;
  function play(index) {
    const next = C.play(game, index);
    if (next === game) return;
    history.push(game);
    game = next;
    render();
  }

  for (let i = 0; i < 64; i++) {
    const cell = document.createElement("button");
    cell.addEventListener("click", () => {
      if (!computerTurn()) play(i);
    });
    board.append(cell);
  }

  function render() {
    clearTimeout(timer);
    const { black, white, winner } = C.score(game.board);
    $("black").textContent = black;
    $("white").textContent = white;
    $("white-label").textContent = mode === "ai" ? "白方 · 电脑" : "白方";
    $("undo").disabled = !history.length;
    const moves = game.over ? [] : C.legalMoves(game.board, game.turn);
    const pass = game.passed ? color(game.passed) + "无棋可下，跳过。" : "";
    $("status").textContent = game.over
      ? (winner ? color(winner) + "获胜" : "平局") + " · " + black + " 比 " + white
      : pass + (computerTurn() ? "白方思考中…" : color(game.turn) + "落子 · " + moves.length + " 处可选");
    for (const [i, cell] of [...board.children].entries()) {
      const value = game.board[i];
      const legal = moves.includes(i) && !computerTurn();
      cell.className = value ? value === C.BLACK ? "black" : "white" : "";
      cell.classList.toggle("last", i === game.last);
      cell.classList.toggle("hint", legal && $("hints").checked);
      cell.setAttribute("aria-disabled", String(!legal));
      cell.tabIndex = legal ? 0 : -1;
      const label = value ? color(value) : legal ? "可以落子" : "空位";
      cell.setAttribute("aria-label", "第" + (Math.floor(i / 8) + 1) + "行第" + (i % 8 + 1) + "列，" + label);
    }
    if (computerTurn()) timer = setTimeout(() => play(C.chooseMove(game)), 380);
  }

  function reset() {
    history.length = 0;
    game = C.createGame();
    render();
  }

  for (const button of document.querySelectorAll("[data-mode]")) {
    button.onclick = () => {
      if (mode === button.dataset.mode) return;
      mode = button.dataset.mode;
      for (const option of document.querySelectorAll("[data-mode]")) {
        option.setAttribute("aria-pressed", String(option === button));
      }
      reset();
    };
  }
  $("hints").onchange = render;
  $("restart").onclick = reset;
  $("undo").onclick = () => {
    // In solo play rewind to the most recent human decision, even after passes.
    if (!history.length) return;
    do { game = history.pop(); } while (computerTurn() && history.length);
    render();
  };
  render();
})();
