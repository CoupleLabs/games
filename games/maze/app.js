/* Browser interaction stays separate from the pure rules. */
(() => {
  const C = window.MazeCore,
    baseLevels = window.MazeLevels,
    extraLevels = C.EXTRA_LEVELS || [];
  const $ = (id) => document.getElementById(id);
  const key = "mini-games:maze:progress:v1";
  const extraKey = "mini-games:maze:extra:v1";

  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch (_) {}
  if (!saved || saved.version !== 1) saved = {};
  const completed = new Set(
    Array.isArray(saved.completed)
      ? saved.completed.filter((id) => baseLevels.some((l) => l.id === id))
      : [],
  );
  const bestStars =
    saved.stars && typeof saved.stars === "object" ? { ...saved.stars } : {};

  let extraSaved = {};
  try {
    extraSaved = JSON.parse(localStorage.getItem(extraKey)) || {};
  } catch (_) {}
  const extraCompleted = new Set(
    Array.isArray(extraSaved.completed)
      ? extraSaved.completed.filter((id) => extraLevels.some((l) => l.id === id))
      : [],
  );
  const extraStars =
    extraSaved.stars && typeof extraSaved.stars === "object"
      ? { ...extraSaved.stars }
      : {};

  let pack = "classic"; // "classic" | "extra" | "daily"
  let levelIndex = Math.max(
    0,
    baseLevels.findIndex((l) => l.id === saved.last),
  );
  let state,
    hint = null,
    optimal = 1,
    hintUsed = false,
    celebrated = false,
    draggingPath = false,
    epoch = 0;

  function currentLevels() {
    return pack === "extra" ? extraLevels : baseLevels;
  }

  function totalStarSum() {
    const a = Object.values(bestStars).reduce((s, v) => s + (Number(v) || 0), 0);
    const b = Object.values(extraStars).reduce((s, v) => s + (Number(v) || 0), 0);
    return a + b;
  }

  function persist(creditSolve = false) {
    try {
      if (pack === "classic") {
        localStorage.setItem(
          key,
          JSON.stringify({
            version: 1,
            completed: [...completed],
            stars: bestStars,
            last: baseLevels[levelIndex]?.id || baseLevels[0].id,
          }),
        );
      } else if (pack === "extra") {
        localStorage.setItem(
          extraKey,
          JSON.stringify({
            version: 1,
            completed: [...extraCompleted],
            stars: extraStars,
            last: extraLevels[levelIndex]?.id || extraLevels[0]?.id,
          }),
        );
      }
    } catch (_) {}
    if (window.KidsShell) {
      window.KidsShell.reportProgress(
        "maze",
        {
          completed: completed.size,
          total: baseLevels.length,
          stars: totalStarSum(),
        },
        creditSolve,
      );
    }
  }

  function say(text) {
    $("status").textContent = text;
  }

  function button(text, fn, label) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    if (label) b.setAttribute("aria-label", label);
    b.onclick = () => {
      fn();
      if (!b.isConnected && document.activeElement === document.body) {
        const replacement = [...document.querySelectorAll("button")].find(
          (x) => x.textContent === text && !x.disabled,
        );
        replacement?.focus({ preventScroll: true });
      }
    };
    return b;
  }

  function grid(rows, cols, draw) {
    const focus = document.activeElement?.dataset?.cell;
    $("board").replaceChildren();
    $("board").style.setProperty("--cols", cols);
    for (let i = 0; i < rows * cols; i++) {
      const b = button(
        "",
        () => onCell(i),
        `第 ${Math.floor(i / cols) + 1} 行，第 ${(i % cols) + 1} 列`,
      );
      b.className = "cell";
      b.dataset.cell = i;
      draw(b, i);
      $("board").append(b);
    }
    if (focus !== undefined)
      $("board")
        .querySelector(`[data-cell="${focus}"]`)
        ?.focus({ preventScroll: true });
  }

  function syncOptions() {
    const sel = $("level");
    sel.replaceChildren();
    if (pack === "daily") {
      $("level-wrap").hidden = true;
      $("next").disabled = true;
      return;
    }
    $("level-wrap").hidden = false;
    $("next").disabled = false;
    const list = currentLevels();
    const starMap = pack === "extra" ? extraStars : bestStars;
    const doneSet = pack === "extra" ? extraCompleted : completed;
    list.forEach((l, i) => {
      const o = document.createElement("option");
      o.value = i;
      const st = starMap[l.id]
        ? " " + "★".repeat(starMap[l.id])
        : doneSet.has(l.id)
          ? " ★"
          : "";
      const title = l.title ? ` · ${l.title}` : "";
      o.textContent = `第 ${i + 1} 关${title}${st}`;
      sel.append(o);
    });
    if (levelIndex >= list.length) levelIndex = 0;
    sel.value = String(levelIndex);
  }

  function finish() {
    $("try-robot").hidden = state.status !== "won";
    if (pack === "daily") {
      if (state.status === "won") {
        const firstWin = !celebrated;
        celebrated = true;
        const stars = C.calcStars(state.moves, optimal, hintUsed);
        persist(firstWin);
        say(
          `🐰 今日迷宫通关！共走 ${state.moves} 步（最优 ${optimal} 步）${window.KidsShell ? window.KidsShell.starString(stars) : ""}`,
        );
        if (firstWin && window.KidsShell) {
          window.KidsShell.celebrate(
            "每日迷宫大成功！",
            `用时 ${state.moves} 步 · 最优 ${optimal} 步`,
            stars,
          );
        }
      }
      $("progress").textContent =
        `📅 ${state.level.title} · 步数 ${state.moves} / 最优 ${optimal}`;
      return;
    }

    const list = currentLevels();
    const lvl = list[levelIndex];
    const doneSet = pack === "extra" ? extraCompleted : completed;
    const starMap = pack === "extra" ? extraStars : bestStars;
    if (state.status === "won") {
      const firstWin = !celebrated;
      celebrated = true;
      doneSet.add(lvl.id);
      const stars = C.calcStars(state.moves, optimal, hintUsed);
      starMap[lvl.id] = Math.max(starMap[lvl.id] || 0, stars);
      persist(firstWin);
      syncOptions();
      say(
        `🐰 小兔顺利到家！共走 ${state.moves} 步（最短路 ${optimal} 步）${window.KidsShell ? window.KidsShell.starString(stars) : ""}。`,
      );
      if (firstWin && window.KidsShell) {
        window.KidsShell.celebrate(
          "小兔顺利到家啦！",
          `共走 ${state.moves} 步 · 最短路 ${optimal} 步`,
          stars,
        );
      }
    }
    $("progress").textContent =
      `第 ${levelIndex + 1} / ${list.length} 关 · 步数 ${state.moves} / 最优 ${optimal} · 已完成 ${doneSet.size} 关`;
  }

  function reset() {
    epoch++;
    hint = null;
    hintUsed = false;
    celebrated = false;
    syncOptions();
    const lvl =
      pack === "daily" ? C.dailyLevel() : currentLevels()[levelIndex];
    state = C.createGame(lvl);
    optimal = C.optimalSteps ? C.optimalSteps(lvl) : 1;
    if (pack !== "daily") {
      $("level").value = String(levelIndex);
      persist(false);
    }
    say(
      lvl.instruction ||
        `带小兔回家吧！本关最短路线只需 ${optimal} 步。`,
    );
    render();
  }

  document.querySelectorAll("#pack-bar [data-pack]").forEach((btn) => {
    btn.addEventListener("click", () => {
      pack = btn.dataset.pack;
      levelIndex = 0;
      document
        .querySelectorAll("#pack-bar [data-pack]")
        .forEach((x) => x.classList.toggle("selected", x === btn));
      if (window.KidsAudio) window.KidsAudio.tap();
      reset();
    });
  });

  $("level").onchange = () => {
    levelIndex = Number($("level").value);
    if (window.KidsAudio) window.KidsAudio.tap();
    reset();
  };
  $("restart").onclick = () => {
    if (window.KidsAudio) window.KidsAudio.tap();
    reset();
  };
  $("next").onclick = () => {
    if (pack === "daily") return;
    const list = currentLevels();
    levelIndex = (levelIndex + 1) % list.length;
    if (window.KidsAudio) window.KidsAudio.tap();
    reset();
  };
  $("undo").onclick = () => {
    if (C.undo && state.history.length) {
      epoch++;
      state = C.undo(state);
      hint = null;
      if (window.KidsAudio) window.KidsAudio.tap();
      say("已退回上一步。");
      render();
    }
  };
  $("hint").onclick = () => {
    hint = C.getHint?.(state);
    hintUsed = true;
    if (window.KidsAudio) window.KidsAudio.hint();
    const dirName = { up: "向上 ↑", down: "向下 ↓", left: "向左 ←", right: "向右 →" }[
      hint
    ];
    say(
      hint
        ? `💡 最短路提示：下一步试着${dirName}（虚线格）走！`
        : "你已经到家啦！",
    );
    render();
  };

  function act(d) {
    const prev = state;
    state = C.move(state, d);
    hint = null;
    if (state !== prev) {
      if (state.status !== "won" && window.KidsAudio) {
        if (
          state.hasKey !== prev.hasKey ||
          state.collected.length !== prev.collected.length
        ) {
          window.KidsAudio.good();
        } else {
          window.KidsAudio.tap();
        }
      }
      if (
        state.player === state.goal &&
        state.status !== "won" &&
        state.carrots.length > state.collected.length
      ) {
        say(
          `🥕 还差 ${state.carrots.length - state.collected.length} 根胡萝卜没拔完，集齐后再回家吧！`,
        );
      }
      render();
    } else if (d) {
      // Explain locked door if bumped into 'D'
      const [dr, dc] = C.DIRS[d] || [0, 0];
      const r = Math.floor(state.player / state.cols) + dr;
      const c = (state.player % state.cols) + dc;
      if (
        r >= 0 &&
        c >= 0 &&
        r < state.rows &&
        c < state.cols &&
        state.level.map[r][c] === "D" &&
        !state.hasKey
      ) {
        if (window.KidsAudio) window.KidsAudio.bad();
        say("🚪 大门锁着呢！先去迷宫里找到金钥匙 🔑 吧！");
      }
    }
  }

  function onCell(i) {
    if (state.status === "won" || i === state.player) return;
    const pr = Math.floor(state.player / state.cols),
      pc = state.player % state.cols,
      tr = Math.floor(i / state.cols),
      tc = i % state.cols;
    // Allow straight-line corridor click along same row or column!
    if (pr === tr || pc === tc) {
      const d =
        pr === tr
          ? tc > pc
            ? "right"
            : "left"
          : tr > pr
            ? "down"
            : "up";
      const steps = Math.abs(tr - pr) + Math.abs(tc - pc);
      for (let k = 0; k < steps; k++) {
        const before = state;
        act(d);
        if (state === before || state.player === i || state.status === "won")
          break;
      }
    }
  }

  function render() {
    const hasDoorOrKey = state.level.map.some((row) => /[KD]/.test(row));
    const hasCarrots = state.carrots && state.carrots.length > 0;
    const inv = $("inventory");
    if (hasDoorOrKey || hasCarrots) {
      inv.hidden = false;
      inv.replaceChildren();
      if (hasDoorOrKey) {
        const pill = document.createElement("span");
        pill.className = "inv-pill";
        pill.textContent = state.hasKey ? "🔑 已拿到金钥匙" : "🔒 还没拿钥匙";
        inv.append(pill);
      }
      if (hasCarrots) {
        const pill = document.createElement("span");
        pill.className = "inv-pill";
        pill.textContent = `🥕 胡萝卜 ${state.collected.length} / ${state.carrots.length}`;
        inv.append(pill);
      }
    } else {
      inv.hidden = true;
    }

    grid(state.rows, state.cols, (b, i) => {
      const v = state.level.map[Math.floor(i / state.cols)][i % state.cols];
      if (state.cols >= 11) b.classList.add("small");
      if (v === "#") {
        b.classList.add("wall");
        b.disabled = true;
        b.setAttribute("aria-label", "墙");
      } else if (v === "I") {
        b.classList.add("ice");
        b.textContent = "🧊";
      } else if (v === "K" && !state.hasKey) {
        b.textContent = "🔑";
      } else if (v === "D") {
        b.classList.add(state.hasKey ? "door-open" : "door");
        b.textContent = state.hasKey ? "🔓" : "🚪";
      } else if (v === "*" && !state.collected.includes(i)) {
        b.textContent = "🥕";
      }
      if (state.history.includes(i)) b.classList.add("visited");
      if (i === state.goal) {
        b.textContent =
          state.carrots.length > state.collected.length ? "🏡" : "🏠";
        b.classList.add("target");
      }
      if (i === state.player) {
        b.textContent = "🐰";
        b.classList.add("player");
      }
      if (hint && C.nextCell(state, state.player, hint) === i)
        b.classList.add("hint");
    });
    finish();
  }

  for (const [d, label] of Object.entries({
    up: "↑ 上",
    down: "↓ 下",
    left: "← 左",
    right: "→ 右",
  }))
    $("controls").append(button(label, () => act(d)));

  // Continuous finger-drag walking across adjacent cells
  const boardEl = $("board");
  boardEl.addEventListener("pointerdown", (e) => {
    const cellBtn = e.target.closest("[data-cell]");
    if (!cellBtn || state.status === "won") return;
    const idx = Number(cellBtn.dataset.cell);
    if (idx === state.player) {
      draggingPath = true;
      e.preventDefault();
    }
  });
  boardEl.addEventListener("pointermove", (e) => {
    if (!draggingPath || state.status === "won") return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cellBtn = el?.closest?.("[data-cell]");
    if (!cellBtn) return;
    const idx = Number(cellBtn.dataset.cell);
    if (idx === state.player) return;
    for (const d of Object.keys(C.DIRS)) {
      if (C.nextCell(state, state.player, d) === idx) {
        act(d);
        break;
      }
    }
  });
  window.addEventListener("pointerup", () => {
    draggingPath = false;
  });
  window.addEventListener("pointercancel", () => {
    draggingPath = false;
  });

  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;
    const d = {
      ArrowUp: "up",
      ArrowDown: "down",
      ArrowLeft: "left",
      ArrowRight: "right",
      w: "up",
      W: "up",
      s: "down",
      S: "down",
      a: "left",
      A: "left",
      d: "right",
      D: "right",
    }[e.key];
    if (d) {
      e.preventDefault();
      act(d);
    }
  });

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle($("top-toolbar"));
  }
  reset();
})();
