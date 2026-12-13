/* global GomokuCore */
(() => {
  const $ = (id) => document.getElementById(id);
  const board = $("board");
  const color = (side) => side === 1 ? "黑方" : "白方";
  let game, cursor;

  function render() {
    const { history, turn, over, line, size } = game;
    const last = history.at(-1);
    for (let i = 0; i < game.board.length; i++) {
      const cell = board.children[i];
      const side = game.board[i];
      const point = String.fromCharCode(65 + i % size) + (size - Math.floor(i / size));
      cell.className = side ? (side === 1 ? "black" : "white") : "";
      cell.classList.toggle("last", i === last);
      cell.classList.toggle("win", line.includes(i));
      cell.setAttribute("aria-label", point + " " + (side ? color(side) : "空位") +
        (i === last ? " 最后一手" : ""));
      cell.setAttribute("aria-disabled", String(over || !!side));
      cell.tabIndex = i === cursor ? 0 : -1;
    }
    $("undo").disabled = !history.length;
    $("moves").textContent = history.length;
    $("turn").textContent = over ? "结束" : color(turn);
    $("status").textContent = over
      ? line.length ? color(game.board[last]) + "获胜 · 连成 " + line.length + " 子" : "棋盘已满，平局"
      : color(turn) + "落子" + (last === undefined ? " · 黑先白后" : " · 金点标记上一手");
  }

  function start(size) {
    game = GomokuCore.createGame(size);
    cursor = Math.floor(game.board.length / 2);
    board.style.setProperty("--cols", size);
    board.replaceChildren();
    for (const option of $("sizes").children) {
      option.setAttribute("aria-pressed", String(Number(option.dataset.size) === size));
    }
    game.board.forEach((_, index) => {
      const cell = document.createElement("button");
      cell.onclick = () => {
        const next = GomokuCore.play(game, index);
        if (next === game) return;
        cursor = index;
        game = next;
        render();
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
  $("undo").onclick = () => {
    cursor = game.history.at(-1);
    game = GomokuCore.undo(game);
    render();
  };
  $("restart").onclick = () => start(game.size);
  for (const size of GomokuCore.SIZES) {
    const button = document.createElement("button");
    button.textContent = size + " × " + size;
    button.dataset.size = size;
    button.onclick = () => { if (game.size !== size) start(size); };
    $("sizes").append(button);
  }
  start(9);
})();
