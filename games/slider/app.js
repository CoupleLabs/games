/* global SliderCore */
(() => {
  const $ = (id) => document.getElementById(id);
  const sizes = document.querySelectorAll("[data-size]");
  const warmupBtn = $("warmup-btn");
  const best = {};
  const key = (k) => "mini-games:slider:best:v1:" + k;
  let modeKey = "3"; // "warmup" | "3" | "4"
  let game;
  let hintIndex = -1;
  let celebrated = false;

  for (const k of ["warmup", "3", "4"]) {
    try {
      const value = Number(localStorage.getItem(key(k)));
      if (Number.isSafeInteger(value) && value > 0) best[k] = value;
    } catch {
      // Score tracking also works in memory.
    }
  }

  function reportProgress(creditSolve) {
    if (window.KidsShell) {
      const done = ["warmup", "3", "4"].filter((k) => best[k] > 0).length;
      window.KidsShell.reportProgress(
        "slider",
        {
          completed: done,
          total: 3,
          best: best["3"] || best["warmup"] || 0,
          stars: done * 3,
        },
        creditSolve,
      );
    }
  }

  for (const button of sizes) {
    const size = Number(button.dataset.size);
    button.onclick = () => {
      if (window.KidsAudio) window.KidsAudio.tap();
      start(String(size));
    };
  }
  if (warmupBtn) {
    warmupBtn.onclick = () => {
      if (window.KidsAudio) window.KidsAudio.tap();
      start("warmup");
    };
  }

  function start(nextMode) {
    modeKey = nextMode;
    hintIndex = -1;
    celebrated = false;
    game =
      modeKey === "warmup"
        ? SliderCore.createWarmupGame(6)
        : SliderCore.createGame(Number(modeKey));
    $("board").style.setProperty("--size", game.size);
    for (const button of sizes) {
      button.setAttribute(
        "aria-pressed",
        String(modeKey !== "warmup" && Number(button.dataset.size) === game.size),
      );
    }
    if (warmupBtn) {
      warmupBtn.setAttribute("aria-pressed", String(modeKey === "warmup"));
    }
    $("board").replaceChildren();
    game.board.forEach((_, index) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.onclick = () => slide(index);
      $("board").append(tile);
    });
    render();
  }

  function slide(index) {
    const next = SliderCore.slideLine
      ? SliderCore.slideLine(game, index)
      : SliderCore.move(game, index);
    if (next === game) return;
    game = next;
    hintIndex = -1;
    if (game.won) {
      if (game.moves < (best[modeKey] || Infinity)) {
        best[modeKey] = game.moves;
        try {
          localStorage.setItem(key(modeKey), String(game.moves));
        } catch {}
      }
      if (!celebrated) {
        celebrated = true;
        reportProgress(true);
        const stars =
          modeKey === "warmup"
            ? game.moves <= 8
              ? 3
              : 2
            : game.size === 3
              ? game.moves <= 35
                ? 3
                : game.moves <= 60
                  ? 2
                  : 1
              : game.moves <= 95
                ? 3
                : 2;
        if (window.KidsShell) {
          window.KidsShell.celebrate(
            "数字全部归位！",
            `共用了 ${game.moves} 步`,
            stars,
          );
        }
      }
    } else if (window.KidsAudio) {
      window.KidsAudio.flip();
    }
    render();
    if (game.won) $("shuffle").focus({ preventScroll: true });
  }

  function render() {
    const { board, size, moves, won } = game;
    const blank = board.indexOf(0);
    const br = Math.floor(blank / size),
      bc = blank % size;

    board.forEach((value, i) => {
      const tile = $("board").children[i];
      const r = Math.floor(i / size),
        c = i % size;
      const aligned = !won && i !== blank && (r === br || c === bc);
      tile.textContent = value || "";
      let cls = !value ? "blank" : value === i + 1 ? "placed" : "";
      if (i === hintIndex) cls = (cls ? cls + " " : "") + "hint-tile";
      tile.className = cls;
      tile.setAttribute(
        "aria-label",
        "第" + (r + 1) + "行第" + (c + 1) + "列，" + (value || "空格"),
      );
      tile.setAttribute("aria-disabled", String(!aligned));
      tile.tabIndex = aligned ? 0 : -1;
    });
    $("moves").textContent = moves;
    $("best").textContent = best[modeKey] || "—";
    $("undo").disabled = !moves;
    $("restart").disabled = !moves;
    $("status").textContent = won
      ? "🎉 完成！共用了 " + moves + " 步。"
      : "绿色数字已就位 · 点击同行或同列即可整排推滑";
    if ($("coach-tip") && SliderCore.stageCoach) {
      $("coach-tip").textContent = SliderCore.stageCoach(game);
    }
    $("board").classList.toggle("won", won);
  }

  $("undo").onclick = () => {
    game = SliderCore.undo(game);
    hintIndex = -1;
    if (window.KidsAudio) window.KidsAudio.tap();
    render();
  };
  $("restart").onclick = () => {
    game = SliderCore.restart(game);
    hintIndex = -1;
    celebrated = false;
    if (window.KidsAudio) window.KidsAudio.tap();
    render();
  };
  $("shuffle").onclick = () => {
    if (window.KidsAudio) window.KidsAudio.tap();
    start(modeKey);
  };
  if ($("hint")) {
    $("hint").onclick = () => {
      if (game.won) return;
      const h = SliderCore.getHint ? SliderCore.getHint(game) : null;
      if (!h) return;
      hintIndex = h.index;
      if (window.KidsAudio) window.KidsAudio.hint();
      if ($("coach-tip")) $("coach-tip").textContent = h.text;
      render();
    };
  }

  // Touch swipe on #board moves a tile into the blank along swipe direction!
  let touchX = 0,
    touchY = 0;
  $("board").addEventListener(
    "touchstart",
    (ev) => {
      const t = ev.changedTouches[0];
      touchX = t.clientX;
      touchY = t.clientY;
    },
    { passive: true },
  );
  $("board").addEventListener(
    "touchend",
    (ev) => {
      const t = ev.changedTouches[0];
      const dx = t.clientX - touchX,
        dy = t.clientY - touchY;
      if (Math.abs(dx) < 22 && Math.abs(dy) < 22) return;
      const blank = game.board.indexOf(0);
      const size = game.size;
      const br = Math.floor(blank / size),
        bc = blank % size;
      // Swiping right pushes the tile to the LEFT of blank into blank!
      if (Math.abs(dx) > Math.abs(dy)) {
        const targetCol = dx > 0 ? bc - 1 : bc + 1;
        if (targetCol >= 0 && targetCol < size) slide(br * size + targetCol);
      } else {
        const targetRow = dy > 0 ? br - 1 : br + 1;
        if (targetRow >= 0 && targetRow < size) slide(targetRow * size + bc);
      }
    },
    { passive: true },
  );

  window.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const blank = game.board.indexOf(0);
    const size = game.size;
    const br = Math.floor(blank / size),
      bc = blank % size;
    let target = -1;
    if (event.key === "ArrowUp" && br < size - 1) target = blank + size;
    else if (event.key === "ArrowDown" && br > 0) target = blank - size;
    else if (event.key === "ArrowLeft" && bc < size - 1) target = blank + 1;
    else if (event.key === "ArrowRight" && bc > 0) target = blank - 1;
    if (target < 0) return;
    event.preventDefault();
    slide(target);
  });

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle($("actions-bar"));
  }
  reportProgress(false);
  start("warmup");
})();
