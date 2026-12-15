/* global KidsAudio, KidsShell */
(() => {
  const C = window.NonogramCore,
    levels5 = window.NonogramLevels.map((l, idx) => ({
      ...l,
      title: l.title || C.TITLES_5X5?.[idx] || `像素画 #${idx + 1}`,
    })),
    levels7 = C.SEVEN_LEVELS || [],
    levels10 = C.TEN_LEVELS || [];
  const $ = (id) => document.getElementById(id);
  const key = "mini-games:nonogram:progress:v1";
  const extraKey = "mini-games:nonogram:extra:v1";
  const dailyKey = "mini-games:nonogram:daily:v1";
  const today = () => C.dailyPuzzle(new Date(), levels5.length);

  let daily = null;
  const cachedStates = { 5: null, 7: null, 10: null };
  let dailyState = null;

  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch (_) {}
  if (!saved || saved.version !== 1) saved = {};

  let extra = {};
  try {
    extra = JSON.parse(localStorage.getItem(extraKey)) || {};
  } catch (_) {}
  if (!extra || typeof extra !== "object") extra = {};

  const allValidIds = new Set([...levels5, ...levels7, ...levels10].map((l) => l.id));
  const completed = new Set(
    [...(Array.isArray(saved.completed) ? saved.completed : []), ...(Array.isArray(extra.completed) ? extra.completed : [])].filter(
      (id) => allValidIds.has(id)
    )
  );
  const bestStars =
    extra.stars && typeof extra.stars === "object" ? { ...extra.stars } : {};

  let tier = [5, 7, 10].includes(Number(extra.tier)) ? Number(extra.tier) : 5;
  const indices = {
    5: Math.max(0, levels5.findIndex((l) => l.id === saved.last)),
    7: Math.max(0, levels7.findIndex((l) => l.id === extra.last7)),
    10: Math.max(0, levels10.findIndex((l) => l.id === extra.last10)),
  };

  let state,
    hint = null,
    tool = 1,
    wonNotified = false;

  function listForTier(t = tier) {
    if (t === 7) return levels7;
    if (t === 10) return levels10;
    return levels5;
  }

  function persist() {
    if (daily) return;
    try {
      const done5 = [...completed].filter((id) => levels5.some((l) => l.id === id));
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          completed: done5,
          last: levels5[indices[5]]?.id || levels5[0].id,
        })
      );
      localStorage.setItem(
        extraKey,
        JSON.stringify({
          version: 1,
          tier,
          completed: [...completed],
          stars: bestStars,
          last7: levels7[indices[7]]?.id || levels7[0]?.id,
          last10: levels10[indices[10]]?.id || levels10[0]?.id,
        })
      );
    } catch (_) {}
  }

  function say(text) {
    $("status").textContent = text;
  }

  function button(text, fn, label) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = text;
    if (label) b.setAttribute("aria-label", label);
    b.onclick = fn;
    return b;
  }

  function rebuildSelect() {
    const list = listForTier();
    $("level").replaceChildren();
    list.forEach((l, i) => {
      const o = document.createElement("option");
      o.value = i;
      const done = completed.has(l.id);
      o.textContent = done ? `第 ${i + 1} 关 · ${l.title} ✓` : `第 ${i + 1} 关 · 神秘图案`;
      $("level").append(o);
    });
  }

  $("board-slot").append($("board"));
  if (typeof KidsShell !== "undefined") {
    KidsShell.mountSoundToggle($("picker").closest(".toolbar"));
  }

  // Pointer drag continuous painting across cells
  let dragging = false;
  let dragValue = 1;
  let strokeSnapshot = null;

  function applyDragAtCell(cellIdx) {
    if (!Number.isInteger(cellIdx) || state.status === "won") return;
    const prev = state.cells[cellIdx];
    if (prev === dragValue) return;
    state = C.setCell(state, cellIdx, dragValue, false);
    hint = null;
    if (typeof KidsAudio !== "undefined") KidsAudio.tap();
    render();
  }

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    if (strokeSnapshot) {
      state = C.pushSnapshot(state, strokeSnapshot);
      strokeSnapshot = null;
      render();
    }
  }

  $("board").addEventListener("pointerdown", (e) => {
    if (e.button === 2 || state.status === "won") return;
    const cellEl = e.target.closest("[data-cell]");
    if (!cellEl) return;
    e.preventDefault();
    const idx = Number(cellEl.dataset.cell);
    dragging = true;
    strokeSnapshot = state.cells.slice();
    // Clicking an already-painted cell with the same tool toggles it back to blank (-1)
    dragValue = state.cells[idx] === tool ? -1 : tool;
    applyDragAtCell(idx);
  });

  $("board").addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cellEl = el && el.closest && el.closest("[data-cell]");
    if (cellEl && $("board").contains(cellEl)) {
      applyDragAtCell(Number(cellEl.dataset.cell));
    }
  });

  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  function reportTotalProgress(earned = 0) {
    const totalAll = levels5.length + levels7.length + levels10.length;
    const totalStars = Object.values(bestStars).reduce((a, b) => a + b, 0);
    if (typeof KidsShell !== "undefined") {
      KidsShell.reportProgress("nonogram", {
        completed: completed.size,
        total: totalAll,
        stars: totalStars || earned,
      });
    }
  }

  function finish() {
    const picName = state.level.title || "神秘像素画";
    if (daily) {
      if (state.status === "won") {
        daily.completed = true;
        try {
          const previous = localStorage.getItem(dailyKey);
          if (!previous || !/^\d{4}-\d{2}-\d{2}$/.test(previous) || previous < daily.date) {
            localStorage.setItem(dailyKey, daily.date);
          }
        } catch {}
        if (!wonNotified) {
          wonNotified = true;
          const earned = C.starsFor(state);
          if (typeof KidsShell !== "undefined") {
            KidsShell.celebrate("每日一题揭晓！", picName, earned);
          }
          reportTotalProgress(earned);
        }
        say(`🎉 完成每日一题！画出来的是【${picName}】！`);
      }
      $("progress").textContent = `${daily.date} · ${daily.completed ? `已完成（${picName}）` : "待挑战"}`;
      return;
    }

    const list = listForTier();
    const curIdx = indices[tier];
    if (state.status === "won") {
      completed.add(state.level.id);
      const earned = C.starsFor(state);
      bestStars[state.level.id] = Math.max(bestStars[state.level.id] || 0, earned);
      persist();
      if (!wonNotified) {
        wonNotified = true;
        rebuildSelect();
        $("level").value = curIdx;
        if (typeof KidsShell !== "undefined") {
          KidsShell.celebrate("像素画揭晓！", picName, earned);
        }
        reportTotalProgress(earned);
      }
      say(`🎉 画出来啦！这幅画是【${picName}】（获得 ${earned} 颗星），点「下一关」继续吧！`);
    }
    const tierDone = list.filter((l) => completed.has(l.id)).length;
    $("progress").textContent = `${state.size}×${state.size} 第 ${curIdx + 1}/${list.length} 幅 · 本档已绘 ${tierDone} 幅（总 ${completed.size}/${levels5.length + levels7.length + levels10.length}）`;
  }

  function reset() {
    hint = null;
    wonNotified = false;
    const list = listForTier();
    state = C.createGame(daily ? levels5[daily.index] : list[indices[tier]]);
    rebuildSelect();
    $("level").value = indices[tier];
    persist();
    say(state.level.instruction || "按住格子滑动可以连续涂色或标叉；猜不出时点「提示」看推导理由！");
    render();
  }

  $("level").onchange = () => {
    indices[tier] = Number($("level").value);
    cachedStates[tier] = null;
    reset();
  };
  $("restart").onclick = () => {
    if (daily) dailyState = null;
    else cachedStates[tier] = null;
    reset();
  };
  $("next").onclick = () => {
    const list = listForTier();
    indices[tier] = (indices[tier] + 1) % list.length;
    cachedStates[tier] = null;
    reset();
  };
  $("undo").onclick = () => {
    state = C.undo(state);
    hint = null;
    if (typeof KidsAudio !== "undefined") KidsAudio.tap();
    say("已撤销上一步。");
    render();
  };
  $("hint").onclick = () => {
    hint = C.getHint(state);
    if (hint && !hint.error) {
      state = { ...state, hintsUsed: (state.hintsUsed || 0) + 1 };
    }
    if (typeof KidsAudio !== "undefined") KidsAudio.hint();
    say(hint?.text || "目前没有可以直接确定的格子，检查已有标记或试着撤销。");
    render();
  };

  function render() {
    const size = state.size;
    const layout = document.querySelector(".nonogram-layout");
    if (layout) layout.style.setProperty("--nono-cols", size);

    const focus = document.activeElement?.dataset?.cell;
    const board = $("board");
    board.replaceChildren();
    board.style.setProperty("--cols", size);
    for (let i = 0; i < size * size; i += 1) {
      const r = Math.floor(i / size);
      const c = i % size;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cell";
      b.dataset.cell = i;
      b.setAttribute("aria-label", `第 ${r + 1} 行，第 ${c + 1} 列`);
      b.textContent = state.cells[i] === 0 ? "×" : "";
      if (state.cells[i] === 1) b.classList.add("filled");
      if (hint && (hint.index === i || hint.indices?.includes(i))) b.classList.add("hint");
      // Keyboard Enter/Space fallback when not using pointerdown
      b.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          const nextV = state.cells[i] === tool ? -1 : tool;
          state = C.setCell(state, i, nextV);
          hint = null;
          render();
        }
      });
      b.oncontextmenu = (e) => {
        e.preventDefault();
        state = C.setCell(state, i, state.cells[i] === 0 ? -1 : 0);
        render();
      };
      board.append(b);
    }
    if (focus !== undefined) {
      board.querySelector(`[data-cell="${focus}"]`)?.focus({ preventScroll: true });
    }

    const l = state.level;
    $("col-clues").replaceChildren();
    l.colClues.forEach((clue, i) => {
      const s = document.createElement("span");
      s.textContent = clue.join("\n");
      s.style.whiteSpace = "pre-line";
      if (C.isLineSatisfied(l, state.cells, false, i)) s.classList.add("clue-done");
      s.setAttribute("aria-label", `第 ${i + 1} 列线索 ${clue.join("、")}`);
      $("col-clues").append(s);
    });
    $("row-clues").replaceChildren();
    l.rowClues.forEach((clue, i) => {
      const s = document.createElement("span");
      s.textContent = clue.join(" ");
      if (C.isLineSatisfied(l, state.cells, true, i)) s.classList.add("clue-done");
      s.setAttribute("aria-label", `第 ${i + 1} 行线索 ${clue.join("、")}`);
      $("row-clues").append(s);
    });

    $("controls").replaceChildren();
    for (const [v, t] of [
      [1, "⬛ 涂格"],
      [0, "× 标空"],
      [-1, "橡皮擦"],
    ]) {
      const b = button(t, () => {
        tool = v;
        render();
      });
      if (tool === v) b.classList.add("selected");
      $("controls").append(b);
    }
    finish();
  }

  function switchMode(useDaily, nextTier = tier) {
    if (daily) dailyState = { puzzle: daily, state };
    else if (state) cachedStates[tier] = state;

    daily = null;
    if (useDaily) {
      const puzzle = today();
      if (dailyState?.puzzle.date === puzzle.date) {
        daily = dailyState.puzzle;
        state = dailyState.state;
      } else {
        daily = puzzle;
        try {
          daily.completed = localStorage.getItem(dailyKey) === daily.date;
        } catch {}
        state = C.createGame(levels5[daily.index]);
      }
    } else {
      tier = nextTier;
      const list = listForTier();
      rebuildSelect();
      state = cachedStates[tier] || C.createGame(list[indices[tier]]);
      $("level").value = indices[tier];
      persist();
    }
    hint = null;
    wonNotified = state.status === "won";
    tool = 1;
    $("daily-info").hidden = !daily;
    $("picker").hidden = $("next").hidden = !!daily;
    $("practice").setAttribute("aria-pressed", String(!daily && tier === 5));
    if ($("tier-7")) $("tier-7").setAttribute("aria-pressed", String(!daily && tier === 7));
    if ($("tier-10")) $("tier-10").setAttribute("aria-pressed", String(!daily && tier === 10));
    $("daily").setAttribute("aria-pressed", String(!!daily));
    say(state.level.instruction || "慢慢观察，按住滑动可以连续涂格或标空！");
    render();
  }

  function selectMode(useDaily, nextTier = 5) {
    switchMode(useDaily, nextTier);
    if (location.protocol === "file:") return;
    const url = new URL(location.href);
    if (useDaily) url.searchParams.set("daily", "1");
    else url.searchParams.delete("daily");
    history.replaceState(null, "", url);
  }

  $("practice").onclick = () => selectMode(false, 5);
  if ($("tier-7")) $("tier-7").onclick = () => selectMode(false, 7);
  if ($("tier-10")) $("tier-10").onclick = () => selectMode(false, 10);
  $("daily").onclick = () => selectMode(true, 5);
  rebuildSelect();
  switchMode(new URLSearchParams(location.search).get("daily") === "1", tier);
})();
