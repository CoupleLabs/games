/* global MinesweeperCore */
(function () {
  const { createGame, revealCell, toggleFlag } = MinesweeperCore;

  const rows = 9;
  const cols = 9;
  const mines = 10;

  const boardEl = document.getElementById("board");
  const statusEl = document.getElementById("status");
  const minesLeftEl = document.getElementById("mines-left");
  const restartBtn = document.getElementById("restart");

  let flagMode = false;
  const revealBtn = document.getElementById("reveal");
  const flagBtn = document.getElementById("flag");
  function setMode(flag) {
    flagMode = flag;
    boardEl.dataset.mode = flag ? "flag" : "reveal";
    flagBtn.setAttribute("aria-pressed", String(flag));
    revealBtn.setAttribute("aria-pressed", String(!flag));
  }
  flagBtn.onclick = () => setMode(true);
  revealBtn.onclick = () => setMode(false);

  let game = createGame({ rows, cols, mines, safeFirstClick: true });

  function cellText(cell) {
    if (cell.flagged && !cell.revealed) {
      return "⚑";
    }
    if (!cell.revealed) {
      return "";
    }
    if (cell.mine) {
      return "✹";
    }
    return cell.adjacent === 0 ? "" : String(cell.adjacent);
  }

  function statusText() {
    if (game.status === "won") {
      return "过关";
    }
    if (game.status === "lost") {
      return "踩雷";
    }
    return "进行中";
  }

  function render() {
    const focus = [...boardEl.children].indexOf(document.activeElement);
    boardEl.innerHTML = "";

    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const cell = game.cells[r][c];
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cell";
        button.textContent = cellText(cell);
        const label = cell.revealed ? (cell.mine ? "地雷" : "周围 " + cell.adjacent + " 雷")
          : cell.flagged ? "已插旗" : "未揭开";
        button.setAttribute("aria-label", "第" + (r + 1) + "行第" + (c + 1) + "列，" + label);

        if (cell.revealed) {
          button.classList.add("revealed");
          if (!cell.mine && cell.adjacent > 0) {
            button.dataset.n = String(cell.adjacent);
          }
        }
        if (cell.flagged) {
          button.classList.add("flagged");
        }
        if (cell.revealed && cell.mine) {
          button.classList.add("mine");
        }

        if (game.status !== "playing") {
          button.disabled = true;
        }

        button.addEventListener("click", () => {
          game = flagMode ? toggleFlag(game, r, c) : revealCell(game, r, c);
          render();
        });

        button.addEventListener("contextmenu", (event) => {
          event.preventDefault();
          game = toggleFlag(game, r, c);
          render();
        });

        boardEl.appendChild(button);
      }
    }

    if (focus >= 0) boardEl.children[focus].focus({ preventScroll: true });
    statusEl.textContent = statusText();
    minesLeftEl.textContent = String(Math.max(0, game.mines - game.flagsUsed));
  }

  restartBtn.addEventListener("click", () => {
    setMode(false);
    game = createGame({ rows, cols, mines, safeFirstClick: true });
    render();
  });

  render();
})();
