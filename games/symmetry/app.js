/* Browser interaction stays separate from the pure rules. */
(() => {
  const C = window.SymmetryCore,
    baseLevels = window.SymmetryLevels,
    extraLevels = C.EXTRA_LEVELS || [];
  const $ = (id) => document.getElementById(id);
  const key = "mini-games:symmetry:progress:v1";
  const extraKey = "mini-games:symmetry:extra:v1";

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

  let extraSaved = {};
  try {
    extraSaved = JSON.parse(localStorage.getItem(extraKey)) || {};
  } catch (_) {}
  const extraCompleted = new Set(
    Array.isArray(extraSaved.completed)
      ? extraSaved.completed.filter((id) => extraLevels.some((l) => l.id === id))
      : [],
  );

  let pack = "classic";
  let levelIndex = Math.max(
    0,
    baseLevels.findIndex((l) => l.id === saved.last),
  );
  let state,
    hint = null,
    conflicts = [],
    color = 1,
    hintUsed = false,
    celebrated = false,
    strokePaintValue = null,
    strokeRecorded = false,
    epoch = 0;

  const glyph = ["", "●", "▲", "■"],
    colors = ["#182b25", "#8bd5b2", "#f2b880", "#c3b5f5"];

  function currentLevels() {
    return pack === "extra" ? extraLevels : baseLevels;
  }

  function levelTitle(lvl, idx) {
    if (lvl.title) return lvl.title;
    if (pack === "classic" && C.LEVEL_TITLES?.[idx]) return C.LEVEL_TITLES[idx];
    return `图案 ${idx + 1}`;
  }

  function persist(creditSolve = false) {
    try {
      if (pack === "classic") {
        localStorage.setItem(
          key,
          JSON.stringify({
            version: 1,
            completed: [...completed],
            last: baseLevels[levelIndex]?.id || baseLevels[0].id,
          }),
        );
      } else {
        localStorage.setItem(
          extraKey,
          JSON.stringify({
            version: 1,
            completed: [...extraCompleted],
            last: extraLevels[levelIndex]?.id || extraLevels[0]?.id,
          }),
        );
      }
    } catch (_) {}
    if (window.KidsShell) {
      window.KidsShell.reportProgress(
        "symmetry",
        {
          completed: completed.size,
          total: baseLevels.length,
          stars: (completed.size + extraCompleted.size) * 3,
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
    const doneSet = pack === "extra" ? extraCompleted : completed;
    list.forEach((l, i) => {
      const o = document.createElement("option");
      o.value = i;
      const mark = doneSet.has(l.id) ? " ★" : "";
      o.textContent = `第 ${i + 1} 关 · ${levelTitle(l, i)}${mark}`;
      sel.append(o);
    });
    if (levelIndex >= list.length) levelIndex = 0;
    sel.value = String(levelIndex);
  }

  function axisDescription(axis) {
    if (axis === "vertical") return "🪞 左右竖轴镜面对称";
    if (axis === "horizontal") return "🪞 上下横轴镜面对称";
    if (axis === "quad") return "✨ 十字双轴 · 四象限对称";
    return "🔄 180° 中心点旋转对称";
  }

  function finish() {
    const list = currentLevels();
    const lvl = list[levelIndex];
    const doneSet = pack === "extra" ? extraCompleted : completed;
    if (state.status === "won") {
      const firstWin = !celebrated;
      celebrated = true;
      doneSet.add(lvl.id);
      persist(firstWin);
      syncOptions();
      const stars = hintUsed ? 2 : 3;
      const starText = window.KidsShell ? window.KidsShell.starString(stars) : "";
      say(`🎨 完成对称作品「${levelTitle(lvl, levelIndex)}」！${starText} 可以欣赏一下或进入下一关！`);
      if (firstWin && window.KidsShell) {
        window.KidsShell.celebrate(
          `画好「${levelTitle(lvl, levelIndex)}」啦！`,
          axisDescription(lvl.axis),
          stars,
        );
      }
    }
    $("progress").textContent =
      `第 ${levelIndex + 1} / ${list.length} 关 · 已完成 ${doneSet.size} 关`;
  }

  function reset() {
    epoch++;
    hint = null;
    conflicts = [];
    hintUsed = false;
    celebrated = false;
    syncOptions();
    const list = currentLevels();
    state = C.createGame(list[levelIndex]);
    $("level").value = String(levelIndex);
    persist(false);
    say(
      list[levelIndex].instruction ||
        "按对称轴补全所有色块，按住滑动可连续上色。",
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
      conflicts = [];
      if (window.KidsAudio) window.KidsAudio.tap();
      say("已撤销上一笔。");
      render();
    }
  };
  $("hint").onclick = () => {
    hint = C.getHint?.(state);
    hintUsed = true;
    conflicts = [];
    if (window.KidsAudio) window.KidsAudio.hint();
    if (hint) {
      const targetColor = state.level.target[hint.index];
      const actionText =
        targetColor === 0
          ? "应该留空（擦除）"
          : `应该涂上 ${glyph[targetColor]}`;
      say(
        state.level.axis === "rot180"
          ? `💡 比较两个虚线格：它们绕金色中心点旋转 180° 对应，待填格${actionText}！`
          : `💡 比较两个虚线格：它们到对称轴的距离相等，待填格${actionText}！`,
      );
    } else {
      say("图案已经完全对称啦！");
    }
    render();
  };

  function applyPaint(i, val, recordHistory) {
    if (state.status === "won" || state.level.readonly.includes(i)) return;
    const prev = state;
    state = C.paintCell(state, i, val, recordHistory);
    if (state !== prev) {
      hint = null;
      conflicts = [];
      state = C.checkAnswer(state);
      if (state.status !== "won" && window.KidsAudio) {
        window.KidsAudio.tap();
      }
      render();
    }
  }

  function maxPaletteColor() {
    const maxInTarget = Math.max(1, ...state.level.target);
    return Math.min(3, maxInTarget);
  }

  function render() {
    const maxC = maxPaletteColor();
    if (color > maxC) color = 1;
    const l = state.level;
    $("axis-badge").textContent = axisDescription(l.axis);

    const board = $("board");
    const focus = document.activeElement?.dataset?.cell;
    board.replaceChildren();
    board.style.setProperty("--cols", l.size);

    for (let i = 0; i < l.size * l.size; i++) {
      const b = button(
        "",
        () => {},
        `第 ${Math.floor(i / l.size) + 1} 行，第 ${(i % l.size) + 1} 列`,
      );
      b.className = "cell";
      b.dataset.cell = i;
      b.textContent = glyph[state.cells[i]];
      b.style.background = colors[state.cells[i]];
      if (state.cells[i]) b.style.color = "#13241c";
      if (l.readonly.includes(i)) {
        b.disabled = true;
        b.classList.add("given");
      }
      if (hint && (hint.index === i || hint.source === i)) {
        b.classList.add("hint");
      }
      if (conflicts.includes(i)) {
        b.classList.add("conflict");
      }
      if (
        (l.axis === "vertical" || l.axis === "quad") &&
        i % l.size === l.size / 2 - 1
      ) {
        b.style.borderRight = "4px solid #ffd477";
      }
      if (
        (l.axis === "horizontal" || l.axis === "quad") &&
        Math.floor(i / l.size) === l.size / 2 - 1
      ) {
        b.style.borderBottom = "4px solid #ffd477";
      }
      if (
        l.axis === "rot180" &&
        Math.floor(i / l.size) === l.size / 2 - 1
      ) {
        b.style.borderBottom = "2px dashed rgba(255, 212, 119, 0.55)";
      }

      // Keyboard Enter / Space support
      b.onclick = (ev) => {
        if (ev.detail === 0) {
          const targetVal = state.cells[i] === color ? 0 : color;
          applyPaint(i, targetVal, true);
        }
      };

      board.append(b);
    }

    if (l.axis === "rot180") {
      const dot = document.createElement("span");
      dot.className = "rot-center-dot";
      dot.title = "180° 旋转对称中心";
      board.append(dot);
    }

    if (focus !== undefined)
      board
        .querySelector(`[data-cell="${focus}"]`)
        ?.focus({ preventScroll: true });

    $("controls").replaceChildren();
    for (let v = 1; v <= maxC; v++) {
      const b = button(`画笔 ${glyph[v]}`, () => {
        color = v;
        if (window.KidsAudio) window.KidsAudio.tap();
        render();
      });
      b.style.borderBottom = `4px solid ${colors[v]}`;
      if (v === color) b.classList.add("selected");
      $("controls").append(b);
    }
    const eraser = button("🧽 橡皮", () => {
      color = 0;
      if (window.KidsAudio) window.KidsAudio.tap();
      render();
    });
    if (color === 0) eraser.classList.add("selected");
    $("controls").append(eraser);

    $("controls").append(
      button("🔍 检查错误", () => {
        state = C.checkAnswer(state);
        if (state.status === "won") {
          conflicts = [];
          render();
          return;
        }
        const bad = C.mismatchCells ? C.mismatchCells(state) : [];
        conflicts = bad.filter((idx) => state.cells[idx] !== 0);
        if (window.KidsAudio) window.KidsAudio.bad();
        if (conflicts.length) {
          say(`发现 ${conflicts.length} 个涂错的位置（红框标出），快对照另一边改过来吧！`);
        } else {
          say(`已经涂上的格子都对啦！还有 ${bad.length} 个位置需要补全哦。`);
        }
        render();
      }),
    );
    finish();
  }

  // Pointer drag continuous painting across #board
  const boardEl = $("board");
  boardEl.addEventListener("pointerdown", (e) => {
    const cellBtn = e.target.closest("[data-cell]");
    if (!cellBtn || cellBtn.disabled || state.status === "won") return;
    e.preventDefault();
    const idx = Number(cellBtn.dataset.cell);
    strokePaintValue = color === 0 ? 0 : state.cells[idx] === color ? 0 : color;
    strokeRecorded = false;
    const prev = state;
    applyPaint(idx, strokePaintValue, true);
    if (state !== prev) strokeRecorded = true;
  });

  boardEl.addEventListener("pointermove", (e) => {
    if (strokePaintValue === null || state.status === "won") return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cellBtn = el?.closest?.("[data-cell]");
    if (!cellBtn || cellBtn.disabled) return;
    const idx = Number(cellBtn.dataset.cell);
    const prev = state;
    applyPaint(idx, strokePaintValue, !strokeRecorded);
    if (state !== prev) strokeRecorded = true;
  });

  window.addEventListener("pointerup", () => {
    strokePaintValue = null;
    strokeRecorded = false;
  });
  window.addEventListener("pointercancel", () => {
    strokePaintValue = null;
    strokeRecorded = false;
  });

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle($("top-toolbar"));
  }
  reset();
})();
