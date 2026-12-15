/* global SokobanCore, SokobanKidsLevels, SokobanSolver */
(() => {
  const C = SokobanCore,
    $ = (id) => document.getElementById(id),
    key = "mini-games:sokoban:kids:v1",
    names = { up: "上", down: "下", left: "左", right: "右" };
  let mode = "kids",
    index = 0,
    game,
    epoch = 0,
    hint = null,
    hintUsed = false,
    celebrated = false,
    completed = new Set(),
    bestStars = {};

  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.version === 1) {
      if (["classic", "kids"].includes(saved.mode)) mode = saved.mode;
      if (Number.isInteger(saved.index))
        index = Math.max(
          0,
          Math.min((mode === "kids" ? 12 : 3) - 1, saved.index),
        );
      if (Array.isArray(saved.completed))
        completed = new Set(
          saved.completed.filter((id) =>
            SokobanKidsLevels.some((l) => l.id === id),
          ),
        );
      if (saved.stars && typeof saved.stars === "object") {
        bestStars = { ...saved.stars };
      }
    }
  } catch (_) {}

  function totalStars() {
    return Object.values(bestStars).reduce((s, v) => s + (Number(v) || 0), 0);
  }

  function persist(creditSolve = false) {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          mode,
          index,
          completed: [...completed],
          stars: bestStars,
        }),
      );
    } catch (_) {}
    if (window.KidsShell) {
      window.KidsShell.reportProgress(
        "sokoban",
        {
          completed: completed.size,
          total: SokobanKidsLevels.length,
          stars: totalStars(),
        },
        creditSolve,
      );
    }
  }

  function syncLevelOptions() {
    $("level").replaceChildren();
    const count = mode === "kids" ? SokobanKidsLevels.length : C.LEVELS.length;
    for (let i = 0; i < count; i++) {
      const o = document.createElement("option");
      o.value = i;
      if (mode === "kids") {
        const lvl = SokobanKidsLevels[i];
        const st = bestStars[lvl.id]
          ? " " + "★".repeat(bestStars[lvl.id])
          : completed.has(lvl.id)
            ? " ★"
            : "";
        o.textContent = `第 ${i + 1} 关（参考 ${lvl.solution.length} 步）${st}`;
      } else {
        o.textContent = `经典第 ${i + 1} 关`;
      }
      $("level").append(o);
    }
    $("level").value = index;
  }

  function start() {
    epoch++;
    hint = null;
    hintUsed = false;
    celebrated = false;
    game =
      mode === "kids"
        ? C.createGameFromLevel(SokobanKidsLevels[index])
        : C.createGame(index);
    $("mode").value = mode;
    syncLevelOptions();
    const parText =
      mode === "kids"
        ? `（参考步数 ${SokobanKidsLevels[index].solution.length} 步）`
        : "";
    $("status").textContent =
      `把所有木箱 📦 推到绿色目标 ◇ 上${parText}。点击相邻格子、滑动或按方向键即可移动。`;
    persist(false);
    render();
  }

  function render() {
    $("board").style.setProperty("--cols", game.cols);
    $("board").replaceChildren();
    const dead = C.deadlockInfo ? C.deadlockInfo(game) : null;
    const deadSet = new Set(dead ? dead.boxes : C.cornerBoxes(game));

    for (let r = 0; r < game.rows; r++)
      for (let c = 0; c < game.cols; c++) {
        const id = r + ":" + c,
          b = document.createElement("div");
        b.className = "cell";
        const isWall = game.walls.has(id);
        const isTarget = game.targets.has(id);
        const isBox = game.boxes.has(id);
        const isPlayer = game.player.row === r && game.player.col === c;

        if (isWall) b.classList.add("wall");
        if (isTarget) {
          b.textContent = "◇";
          b.classList.add("target");
        }
        if (isBox) {
          b.textContent = isTarget ? "✅" : "📦";
          b.classList.add(isTarget ? "box-done" : "box");
          if (deadSet.has(id)) b.classList.add("conflict");
        }
        if (isPlayer) {
          b.textContent = "👷";
          b.classList.add("player");
        }
        if (hint) {
          const [dr, dc] = {
            up: [-1, 0],
            down: [1, 0],
            left: [0, -1],
            right: [0, 1],
          }[hint];
          if (r === game.player.row + dr && c === game.player.col + dc)
            b.classList.add("hint");
        }
        b.setAttribute(
          "aria-label",
          `第 ${r + 1} 行第 ${c + 1} 列，` +
            (isWall
              ? "墙"
              : isBox
                ? "箱子"
                : isPlayer
                  ? "玩家"
                  : isTarget
                    ? "目标"
                    : "空地"),
        );
        b.addEventListener("click", () => {
          if (game.status !== "playing") return;
          const dr = r - game.player.row;
          const dc = c - game.player.col;
          if (Math.abs(dr) + Math.abs(dc) === 1) {
            const dir =
              dr === -1 ? "up" : dr === 1 ? "down" : dc === -1 ? "left" : "right";
            move(dir);
          }
        });
        $("board").append(b);
      }

    const par =
      mode === "kids" ? SokobanKidsLevels[index].solution.length : null;
    if (game.status === "won") {
      const firstWin = !celebrated;
      celebrated = true;
      let stars = 3;
      if (mode === "kids") {
        const lvl = SokobanKidsLevels[index];
        completed.add(lvl.id);
        stars = C.calcStars
          ? C.calcStars(game.moves, lvl.solution.length, hintUsed)
          : 3;
        bestStars[lvl.id] = Math.max(bestStars[lvl.id] || 0, stars);
        syncLevelOptions();
      }
      persist(firstWin);
      const starStr = window.KidsShell ? " " + window.KidsShell.starString(stars) : "";
      $("status").textContent =
        `🎉 太棒啦！所有箱子都归位了（共 ${game.moves} 步${par ? ` / 参考 ${par} 步` : ""}）${starStr}！`;
      if (firstWin && window.KidsShell) {
        window.KidsShell.celebrate(
          "仓库整理完成！",
          `用时 ${game.moves} 步 · 推箱 ${game.pushes} 次`,
          stars,
        );
      }
    } else if (dead) {
      $("status").textContent = dead.text;
    }

    $("progress").textContent =
      "步数 " +
      game.moves +
      (par ? `/${par}` : "") +
      " · 推动 " +
      game.pushes +
      (mode === "kids" ? " · 已完成 " + completed.size + " / 12" : "");
  }

  function move(d) {
    epoch++;
    hint = null;
    const prev = game;
    game = C.move(game, d);
    if (game !== prev && game.status !== "won") {
      const dead = C.deadlockInfo ? C.deadlockInfo(game) : null;
      if (window.KidsAudio) {
        if (dead) window.KidsAudio.bad();
        else if (game.pushes > prev.pushes) window.KidsAudio.flip();
        else window.KidsAudio.tap();
      }
    }
    render();
  }

  for (const [d, label] of Object.entries(names)) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.dir = d;
    b.textContent =
      { up: "↑", down: "↓", left: "←", right: "→" }[d] + " " + label;
    b.onclick = () => move(d);
    $("controls").append(b);
  }

  $("mode").onchange = () => {
    mode = $("mode").value;
    index = 0;
    if (window.KidsAudio) window.KidsAudio.tap();
    start();
  };
  $("level").onchange = () => {
    index = Number($("level").value);
    if (window.KidsAudio) window.KidsAudio.tap();
    start();
  };
  $("reset").onclick = () => {
    if (window.KidsAudio) window.KidsAudio.tap();
    start();
  };
  $("next").onclick = () => {
    index =
      (index + 1) %
      (mode === "kids" ? SokobanKidsLevels.length : C.LEVELS.length);
    if (window.KidsAudio) window.KidsAudio.tap();
    start();
  };
  $("undo").onclick = () => {
    epoch++;
    hint = null;
    game = C.undo(game);
    if (window.KidsAudio) window.KidsAudio.tap();
    $("status").textContent = "已撤销上一步。";
    render();
  };
  $("hint").onclick = () => {
    const token = ++epoch,
      search = SokobanSolver.search(game);
    hintUsed = true;
    if (window.KidsAudio) window.KidsAudio.hint();
    $("status").textContent = "正在推理箱子路线……";
    function tick() {
      if (token !== epoch) return;
      const r = search.step();
      if (r.status === "searching") {
        setTimeout(tick, 0);
        return;
      }
      hint = r.path?.[0] || null;
      $("status").textContent = hint
        ? `💡 提示（距完成还需 ${r.path.length} 步）：下一步向「${names[hint]}」走（虚线格）！`
        : "⚠️ 当前局面已经卡死解不开啦！快点几次「撤销」或「重新开始」再试吧！";
      render();
    }
    tick();
  };

  // Touch swipe on #board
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
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
      else move(dy > 0 ? "down" : "up");
    },
    { passive: true },
  );

  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "SELECT") return;
    const d =
      {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        w: "up",
        s: "down",
        a: "left",
        d: "right",
      }[e.key] || { W: "up", S: "down", A: "left", D: "right" }[e.key];
    if (d) {
      e.preventDefault();
      move(d);
    }
  });

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle($("top-toolbar"));
  }
  start();
})();
