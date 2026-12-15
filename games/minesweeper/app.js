/* global MinesweeperCore */
(function () {
  const { createGame, revealCell, toggleFlag, chordCell, deduceHint } =
    MinesweeperCore;

  const TIERS = {
    kids: { rows: 6, cols: 6, mines: 5, shields: 1, label: "儿童 6×6" },
    classic: { rows: 9, cols: 9, mines: 10, shields: 1, label: "经典 9×9" },
    pro: { rows: 12, cols: 12, mines: 20, shields: 0, label: "进阶 12×12" },
  };
  const progressKey = "mini-games:minesweeper:progress:v1";
  let wins = { kids: 0, classic: 0, pro: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(progressKey) || "{}");
    if (raw && typeof raw === "object") wins = { ...wins, ...raw };
  } catch {}

  const boardEl = document.getElementById("board");
  const statusEl = document.getElementById("status");
  const minesLeftEl = document.getElementById("mines-left");
  const shieldsLeftEl = document.getElementById("shields-left");
  const coachBoxEl = document.getElementById("coach-box");
  const restartBtn = document.getElementById("restart");
  const hintBtn = document.getElementById("hint-btn");

  let tier = "classic";
  let flagMode = false;
  let hintState = null;
  let celebrated = false;
  const revealBtn = document.getElementById("reveal");
  const flagBtn = document.getElementById("flag");

  function setMode(flag) {
    flagMode = flag;
    boardEl.dataset.mode = flag ? "flag" : "reveal";
    flagBtn.setAttribute("aria-pressed", String(flag));
    revealBtn.setAttribute("aria-pressed", String(!flag));
  }
  flagBtn.onclick = () => {
    if (window.KidsAudio) window.KidsAudio.tap();
    setMode(true);
  };
  revealBtn.onclick = () => {
    if (window.KidsAudio) window.KidsAudio.tap();
    setMode(false);
  };

  function startNewGame() {
    const cfg = TIERS[tier];
    hintState = null;
    celebrated = false;
    setMode(false);
    boardEl.style.setProperty("--cols", String(cfg.cols));
    if (coachBoxEl) {
      coachBoxEl.textContent =
        cfg.shields > 0
          ? `💡 ${cfg.label}（${cfg.mines} 颗雷 + 🛡 1 次防爆护盾）：先点任意格子安全开局吧！`
          : `💡 ${cfg.label}（${cfg.mines} 颗雷）：观察每个数字周围已插旗数与未开格数来推理！`;
    }
    return createGame({
      rows: cfg.rows,
      cols: cfg.cols,
      mines: cfg.mines,
      shields: cfg.shields,
      safeFirstClick: true,
    });
  }

  let game = startNewGame();

  function saveWin(creditSolve) {
    try {
      localStorage.setItem(progressKey, JSON.stringify(wins));
    } catch {}
    if (window.KidsShell) {
      const doneTiers = ["kids", "classic", "pro"].filter((k) => wins[k] > 0).length;
      window.KidsShell.reportProgress(
        "minesweeper",
        {
          completed: doneTiers,
          total: 3,
          stars: doneTiers * 3,
        },
        creditSolve,
      );
    }
  }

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
    if (game.status === "won") return "过关 🎉";
    if (game.status === "lost") return "踩雷";
    return "进行中";
  }

  function onCellAction(r, c) {
    if (game.status !== "playing") return;
    hintState = null;
    const cell = game.cells[r][c];
    const prev = game;
    if (cell.revealed && cell.adjacent > 0) {
      game = chordCell(game, r, c);
    } else {
      game = flagMode ? toggleFlag(game, r, c) : revealCell(game, r, c);
    }
    if (game === prev) return;

    if (game.shieldTriggered) {
      if (window.KidsAudio) window.KidsAudio.hint();
      if (coachBoxEl) {
        coachBoxEl.textContent = `🛡 防爆护盾生效！第 ${game.shieldTriggered[0] + 1} 行第 ${game.shieldTriggered[1] + 1} 列藏着一颗雷，护盾已自动帮你插上小黄旗 ⚑！`;
      }
    } else if (game.status === "won" && !celebrated) {
      celebrated = true;
      wins[tier] = (wins[tier] || 0) + 1;
      saveWin(true);
      if (coachBoxEl) {
        coachBoxEl.textContent = `🎉 恭喜排清全部 ${game.mines} 颗地雷！可以试试更高难度或再玩一局！`;
      }
      if (window.KidsShell) {
        window.KidsShell.celebrate(
          `${TIERS[tier].label} 排雷成功！`,
          `安全揭开全部 ${game.rows * game.cols - game.mines} 格`,
          3,
        );
      }
    } else if (game.status === "lost") {
      if (window.KidsAudio) window.KidsAudio.bad();
      if (coachBoxEl) {
        coachBoxEl.textContent = "💥 不小心踩到地雷啦！下次遇到拿不准的格子，记得点「💡 逻辑提示」看看推理方法哦。";
      }
    } else if (window.KidsAudio) {
      window.KidsAudio.tap();
    }
    render();
  }

  function render() {
    const focus = [...boardEl.children].indexOf(document.activeElement);
    boardEl.innerHTML = "";

    for (let r = 0; r < game.rows; r += 1) {
      for (let c = 0; c < game.cols; c += 1) {
        const cell = game.cells[r][c];
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cell";
        button.textContent = cellText(cell);
        const label = cell.revealed
          ? cell.mine
            ? "地雷"
            : "周围 " + cell.adjacent + " 雷"
          : cell.flagged
            ? "已插旗"
            : "未揭开";
        button.setAttribute(
          "aria-label",
          "第" + (r + 1) + "行第" + (c + 1) + "列，" + label,
        );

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
        if (hintState?.target && hintState.target[0] === r && hintState.target[1] === c) {
          button.classList.add(
            hintState.kind === "mine" || hintState.kind === "wrong_flag"
              ? "hint-mine"
              : "hint-safe",
          );
        }
        if (hintState?.source && hintState.source[0] === r && hintState.source[1] === c) {
          button.classList.add("hint-source");
        }

        if (game.status !== "playing") {
          button.disabled = true;
        }

        button.addEventListener("click", () => onCellAction(r, c));

        button.addEventListener("contextmenu", (event) => {
          event.preventDefault();
          hintState = null;
          game = toggleFlag(game, r, c);
          if (window.KidsAudio) window.KidsAudio.tap();
          render();
        });

        boardEl.appendChild(button);
      }
    }

    if (focus >= 0 && boardEl.children[focus]) {
      boardEl.children[focus].focus({ preventScroll: true });
    }
    statusEl.textContent = statusText();
    minesLeftEl.textContent = String(Math.max(0, game.mines - game.flagsUsed));
    if (shieldsLeftEl) {
      shieldsLeftEl.textContent = `🛡 ${game.shields || 0}`;
    }
  }

  document.querySelectorAll("[data-tier]").forEach((btn) => {
    btn.addEventListener("click", () => {
      tier = btn.dataset.tier;
      document
        .querySelectorAll("[data-tier]")
        .forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      if (window.KidsAudio) window.KidsAudio.tap();
      game = startNewGame();
      render();
    });
  });

  if (hintBtn) {
    hintBtn.addEventListener("click", () => {
      if (game.status !== "playing") return;
      hintState = deduceHint(game);
      if (window.KidsAudio) window.KidsAudio.hint();
      if (hintState && coachBoxEl) {
        coachBoxEl.textContent = hintState.text;
      }
      render();
    });
  }

  restartBtn.addEventListener("click", () => {
    if (window.KidsAudio) window.KidsAudio.tap();
    game = startNewGame();
    render();
  });

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle(document.getElementById("action-row"));
  }
  saveWin(false);
  render();
})();
