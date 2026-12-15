/* Browser interaction stays separate from the pure rules. */
(() => {
  const C = window.TrafficCore,
    baseLevels = window.TrafficLevels,
    extraLevels = C.EXTRA_LEVELS || [];
  const $ = (id) => document.getElementById(id);
  const key = "mini-games:traffic:progress:v1";
  const extraKey = "mini-games:traffic:extra:v1";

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

  const CAR_PALETTE = {
    B: "#38bdf8",
    C: "#a78bfa",
    D: "#34d399",
    E: "#fbbf24",
    F: "#f472b6",
    G: "#60a5fa",
    H: "#a3e635",
    I: "#fb923c",
    J: "#2dd4bf",
    K: "#c084fc",
  };

  let pack = "classic";
  let levelIndex = Math.max(
    0,
    baseLevels.findIndex((l) => l.id === saved.last),
  );
  let state,
    hint = null,
    selected = "A",
    hintUsed = false,
    celebrated = false,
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
      } else {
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
        "traffic",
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

  function syncOptions() {
    const sel = $("level");
    sel.replaceChildren();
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
      const title = l.title ? ` · ${l.title}` : `（最优 ${C.optimalMoves(l)} 步）`;
      o.textContent = `第 ${i + 1} 关${title}${st}`;
      sel.append(o);
    });
    if (levelIndex >= list.length) levelIndex = 0;
    sel.value = String(levelIndex);
  }

  function finish() {
    const list = currentLevels();
    const lvl = list[levelIndex];
    const opt = C.optimalMoves(lvl);
    const doneSet = pack === "extra" ? extraCompleted : completed;
    const starMap = pack === "extra" ? extraStars : bestStars;
    if (state.status === "won") {
      const firstWin = !celebrated;
      celebrated = true;
      doneSet.add(lvl.id);
      const stars = C.calcStars(state.moves, opt, hintUsed);
      starMap[lvl.id] = Math.max(starMap[lvl.id] || 0, stars);
      persist(firstWin);
      syncOptions();
      const starText = window.KidsShell ? window.KidsShell.starString(stars) : "";
      say(
        `🚗 红车顺利出库！共 ${state.moves} 步（最优 ${opt} 步）${starText}。${stars === 3 ? "完美路线！" : "试试更少步数冲刺 ★★★ 吧！"}`,
      );
      if (firstWin && window.KidsShell) {
        window.KidsShell.celebrate(
          "红车顺利驶出！",
          `用时 ${state.moves} 步 · 最优 ${opt} 步`,
          stars,
        );
      }
    }
    $("progress").textContent =
      `第 ${levelIndex + 1} / ${list.length} 关 · 步数 ${state.moves} / 最优 ${opt} · 已通关 ${doneSet.size}`;
  }

  function reset() {
    epoch++;
    hint = null;
    hintUsed = false;
    celebrated = false;
    syncOptions();
    const list = currentLevels();
    state = C.createGame(list[levelIndex]);
    selected = state.level.targetId;
    $("level").value = String(levelIndex);
    persist(false);
    say(
      list[levelIndex].instruction ||
        `把 ★ 红车从右侧出口开出去吧（本关最优 ${C.optimalMoves(list[levelIndex])} 步）。`,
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
      say("已撤销一步。");
      render();
    }
  };

  function act(d) {
    if (!d) {
      render();
      return;
    }
    epoch++;
    const prev = state;
    state = C.moveVehicle(state, selected, d);
    hint = null;
    if (state !== prev && window.KidsAudio && state.status !== "won") {
      window.KidsAudio.flip();
    }
    render();
  }

  function render() {
    const board = $("board");
    const focus = document.activeElement?.dataset?.cell;
    board.replaceChildren();
    board.style.setProperty("--cols", 6);

    // Exit badge vertical alignment (exitRow out of 6 rows)
    const exitBadge = $("exit-badge");
    if (exitBadge) {
      exitBadge.style.top = `${((state.level.exitRow + 0.5) / 6) * 100}%`;
    }

    // 1. Underlying 6x6 road cells (preserves keyboard cell focus & accessibility)
    for (let i = 0; i < 36; i++) {
      const v = state.vehicles.find((w) => C.cells(w).includes(i));
      const b = button(
        "",
        () => {
          if (v) {
            selected = v.id;
            if (window.KidsAudio) window.KidsAudio.tap();
            render();
          }
        },
        `第 ${Math.floor(i / 6) + 1} 行，第 ${(i % 6) + 1} 列${v ? "，" + v.id + " 车" : ""}`,
      );
      b.className = "cell road-cell";
      b.dataset.cell = i;
      const r = Math.floor(i / 6),
        c = i % 6;
      if (r === state.level.exitRow && c === 5) {
        b.classList.add("exit-cell");
      }
      board.append(b);
    }

    // 2. Unified multi-cell vehicle layer with live clamped pointermove dragging!
    const layer = document.createElement("div");
    layer.className = "vehicles-layer";
    state.vehicles.forEach((v) => {
      const car = document.createElement("div");
      const isTarget = v.id === state.level.targetId;
      const w = v.axis === "h" ? v.length : 1;
      const h = v.axis === "v" ? v.length : 1;
      car.className = `car-piece axis-${v.axis} len-${v.length}${isTarget ? " is-target" : ""}${v.id === selected ? " is-selected" : ""}${hint?.id === v.id ? " is-hint" : ""}`;
      car.dataset.car = v.id;
      car.style.gridColumn = `${v.x + 1} / span ${w}`;
      car.style.gridRow = `${v.y + 1} / span ${h}`;
      car.style.setProperty(
        "--car-bg",
        isTarget ? "#ef4444" : CAR_PALETTE[v.id] || "#60a5fa",
      );

      const label = document.createElement("span");
      label.className = "car-label";
      label.textContent =
        (isTarget ? "★ " : "") + v.id + (v.axis === "h" ? " ↔" : " ↕");
      car.append(label);

      const token = epoch;
      car.onpointerdown = (e) => {
        e.preventDefault();
        selected = v.id;
        const startX = e.clientX;
        const startY = e.clientY;
        const boardRect = board.getBoundingClientRect();
        const unit = (v.axis === "h" ? boardRect.width : boardRect.height) / 6;
        let currentClamped = 0;
        let movedPx = 0;
        car.classList.add("dragging", "is-selected");
        board
          .querySelectorAll(".car-piece")
          .forEach((el) => el.classList.toggle("is-selected", el === car));
        try {
          car.setPointerCapture(e.pointerId);
        } catch (_) {}

        car.onpointermove = (mv) => {
          if (token !== epoch) return;
          const rawPx = v.axis === "h" ? mv.clientX - startX : mv.clientY - startY;
          movedPx = Math.max(movedPx, Math.abs(rawPx));
          const rawUnits = rawPx / Math.max(1, unit);
          currentClamped = C.clampDelta(state, v.id, rawUnits);
          const pxOffset = currentClamped * unit;
          car.style.transform =
            v.axis === "h"
              ? `translate3d(${pxOffset}px, 0, 0)`
              : `translate3d(0, ${pxOffset}px, 0)`;
        };

        car.onpointerup = (up) => {
          car.onpointermove = null;
          car.onpointerup = null;
          car.onpointercancel = null;
          if (token !== epoch) return;
          const rawPx = v.axis === "h" ? up.clientX - startX : up.clientY - startY;
          movedPx = Math.max(movedPx, Math.abs(rawPx));
          car.style.transform = "";
          if (movedPx < 6) {
            if (window.KidsAudio) window.KidsAudio.tap();
            render();
            return;
          }
          const snappedSteps = Math.round(
            C.clampDelta(state, v.id, rawPx / Math.max(1, unit)),
          );
          act(snappedSteps);
        };

        car.onpointercancel = () => {
          car.onpointermove = null;
          car.onpointerup = null;
          car.onpointercancel = null;
          car.style.transform = "";
          render();
        };
      };

      layer.append(car);
    });
    board.append(layer);

    if (focus !== undefined)
      board
        .querySelector(`[data-cell="${focus}"]`)
        ?.focus({ preventScroll: true });

    $("controls").replaceChildren();
    state.vehicles.forEach((v) => {
      const b = button((v.id === state.level.targetId ? "★ " : "") + v.id, () => {
        selected = v.id;
        if (window.KidsAudio) window.KidsAudio.tap();
        render();
      });
      if (v.id === selected) b.classList.add("selected");
      $("controls").append(b);
    });
    const activeCar =
      state.vehicles.find((v) => v.id === selected) || state.vehicles[0];
    $("controls").append(
      button(activeCar.axis === "h" ? "← 左移" : "↑ 上移", () => act(-1)),
      button(activeCar.axis === "h" ? "→ 右移" : "↓ 下移", () => act(1)),
    );
    finish();
  }

  $("hint").onclick = () => {
    const token = ++epoch;
    hintUsed = true;
    if (window.KidsAudio) window.KidsAudio.hint();
    const search = window.TrafficSolver.search(state);
    say("正在观察当前车库路线……");
    function tick() {
      if (token !== epoch) return;
      const r = search.step();
      if (r.status === "searching") {
        setTimeout(tick, 0);
        return;
      }
      hint = r.path?.[0] || null;
      if (hint) {
        selected = hint.id;
        const hv = state.vehicles.find((v) => v.id === hint.id);
        const dir =
          hv.axis === "h"
            ? hint.delta > 0
              ? "向右"
              : "向左"
            : hint.delta > 0
              ? "向下"
              : "向上";
        say(
          `💡 提示（距出库还需 ${r.path.length} 步）：先把闪烁的「${hint.id} 车」${dir}移动 ${Math.abs(hint.delta)} 格！`,
        );
      } else {
        say("当前已经出库，或可以先撤销几步再试。");
      }
      render();
    }
    tick();
  };

  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;
    const activeCar = state.vehicles.find((v) => v.id === selected);
    if (!activeCar) return;
    if (activeCar.axis === "h" && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
      e.preventDefault();
      act(e.key === "ArrowLeft" ? -1 : 1);
    } else if (
      activeCar.axis === "v" &&
      (e.key === "ArrowUp" || e.key === "ArrowDown")
    ) {
      e.preventDefault();
      act(e.key === "ArrowUp" ? -1 : 1);
    }
  });

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle($("top-toolbar"));
  }
  reset();
})();
