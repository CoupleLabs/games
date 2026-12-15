/* Browser interaction stays separate from the pure rules. */
(() => {
  const C = window.PipeCore,
    baseLevels = window.PipeLevels,
    extraLevels = C.EXTRA_LEVELS || [];
  const $ = (id) => document.getElementById(id);
  const key = "mini-games:pipes:progress:v1";
  const extraKey = "mini-games:pipes:extra:v1";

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

  let pack = "classic";
  let levelIndex = Math.max(
    0,
    baseLevels.findIndex((l) => l.id === saved.last),
  );
  let state,
    hint = null,
    animWet = null,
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
        "pipes",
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
      const title = l.title ? ` · ${l.title}` : `（${l.size}×${l.size}）`;
      o.textContent = `第 ${i + 1} 关${title}${st}`;
      sel.append(o);
    });
    if (levelIndex >= list.length) levelIndex = 0;
    sel.value = String(levelIndex);
  }

  function finish(trace) {
    const list = currentLevels();
    const lvl = list[levelIndex];
    const minM = C.minRotations(lvl);
    const moves = state.history.length;
    const doneSet = pack === "extra" ? extraCompleted : completed;
    const starMap = pack === "extra" ? extraStars : bestStars;

    if (state.status === "won") {
      const firstWin = !celebrated;
      celebrated = true;
      doneSet.add(lvl.id);
      const stars = C.calcStars(moves, minM, hintUsed);
      starMap[lvl.id] = Math.max(starMap[lvl.id] || 0, stars);
      persist(firstWin);
      syncOptions();
      const starText = window.KidsShell ? window.KidsShell.starString(stars) : "";
      say(
        `🌸 水流稳稳浇灌花园！旋转 ${moves} 次（理想 ${minM} 次）${starText}。可以挑战下一关！`,
      );
      if (firstWin && window.KidsShell) {
        window.KidsShell.celebrate(
          "花园开满鲜花啦！",
          `旋转 ${moves} 次 · 滴水不漏`,
          stars,
        );
      }
    }
    const leakHint =
      state.status === "won"
        ? "已接通 🌸"
        : `漏水口 ${trace.leaks.length} 处`;
    $("progress").textContent =
      `第 ${levelIndex + 1} / ${list.length} 关 · 旋转 ${moves} 次 · ${leakHint} · 已通关 ${doneSet.size}`;
  }

  function reset() {
    animWet = null;
    epoch++;
    hint = null;
    hintUsed = false;
    celebrated = false;
    syncOptions();
    const list = currentLevels();
    state = C.createGame(list[levelIndex]);
    $("level").value = String(levelIndex);
    persist(false);
    say(
      list[levelIndex].instruction ||
        "点击可旋转管道，观察蓝色实时水流，消除所有橙色漏水点！",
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
      animWet = null;
      state = C.undo(state);
      hint = null;
      if (window.KidsAudio) window.KidsAudio.tap();
      say("已撤销上一次旋转。");
      render();
    }
  };
  $("hint").onclick = () => {
    hint = C.getHint?.(state);
    hintUsed = true;
    if (window.KidsAudio) window.KidsAudio.hint();
    say(hint?.text || "管道已经全部接通啦！");
    render();
  };

  function onCell(i) {
    if (state.status === "won") return;
    if (state.cells[i]?.locked) {
      say(
        i === state.level.source
          ? "这是固定水源口，请旋转旁边的管道来接水哦！"
          : "这是固定花园接口，请旋转旁边的管道把水送过来！",
      );
      return;
    }
    epoch++;
    animWet = null;
    const prev = state;
    state = C.rotateCell(state, i);
    hint = null;
    if (state !== prev) {
      state = C.checkAnswer(state);
      if (state.status !== "won" && window.KidsAudio) {
        window.KidsAudio.flip();
      }
    }
    render();
  }

  function render() {
    const n = state.level.size;
    const trace = C.traceWater(state);
    const wetSet = new Set(animWet !== null ? animWet : trace.path);
    const leakSet = new Set(animWet !== null ? [] : trace.leaks);

    grid(n, n, (b, i) => {
      const cell = state.cells[i];
      const m = C.mask(cell);
      if (!m) {
        b.disabled = true;
        b.classList.add("empty-pipe");
        return;
      }
      const isWet = wetSet.has(i);
      const isLeak = leakSet.has(i);
      const ports = [
        [20, 0],
        [40, 20],
        [20, 40],
        [0, 20],
      ];
      let lines = "";
      ports.forEach(([x, y], d) => {
        if (m & (1 << d)) lines += `<path d="M20 20 L${x} ${y}"/>`;
      });
      const stroke = isWet ? "#38bdf8" : "#94b8a6";
      const leakDot = isLeak
        ? '<circle cx="33" cy="7" r="4" fill="#fb923c" stroke="#182b25" stroke-width="1.2"/>'
        : "";
      const endpointBadge =
        i === state.level.source
          ? '<circle cx="20" cy="20" r="11" fill="#0369a1" stroke="#7dd3fc" stroke-width="1.5"/><text x="20" y="24" text-anchor="middle" font-size="12" fill="white">💧</text>'
          : i === state.level.goal
            ? `<circle cx="20" cy="20" r="11" fill="${state.status === "won" ? "#15803d" : "#1e382b"}" stroke="#86efac" stroke-width="1.5"/><text x="20" y="24" text-anchor="middle" font-size="12" fill="white">${state.status === "won" ? "🌸" : "🌱"}</text>`
            : `<circle cx="20" cy="20" r="3.8" fill="${stroke}"/>`;
      b.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="${stroke}" stroke-width="7.5" stroke-linecap="round" fill="none">${lines}</g>${endpointBadge}${leakDot}</svg>`;
      if (cell.locked) b.classList.add("given");
      if (isWet) b.classList.add("wet-cell");
      b.setAttribute(
        "aria-label",
        i === state.level.source
          ? "固定水源"
          : i === state.level.goal
            ? "固定花园"
            : `管道 ${i + 1}，点击旋转`,
      );
      if (hint?.index === i) b.classList.add("hint");
    });
    finish(trace);
  }

  $("controls").append(
    button("🚰 播放水流动画", () => {
      const token = ++epoch;
      const t = C.traceWater(state);
      let at = 0;
      say("看看水流到了哪里……");
      function step() {
        if (token !== epoch) return;
        animWet = t.path.slice(0, ++at);
        if (window.KidsAudio) window.KidsAudio.tap();
        render();
        if (
          at < t.path.length &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          setTimeout(step, 95);
        else {
          animWet = null;
          state = C.checkAnswer(state);
          if (!t.won) {
            say(`水流停住了，还有 ${t.leaks.length} 处管口漏水（右上角带橙色圆点），点提示看看！`);
          }
          render();
        }
      }
      step();
    }),
  );

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle($("top-toolbar"));
  }
  reset();
})();
