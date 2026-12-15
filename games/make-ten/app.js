/* global KidsAudio, KidsShell */
(() => {
  const C = window.MakeTenCore,
    levels = C.MODES;
  const $ = (id) => document.getElementById(id);
  const key = "mini-games:make-ten:progress:v1";
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch (_) {}
  if (!saved || saved.version !== 1) saved = {};

  const completed = new Set(
    Array.isArray(saved.completed)
      ? saved.completed.filter((id) => levels.some((l) => l.id === id))
      : []
  );
  const bestStars =
    saved.stars && typeof saved.stars === "object" ? { ...saved.stars } : {};

  // Default 8yo players to 凑 10 or saved mode
  const savedIdx = levels.findIndex((l) => l.id === saved.last);
  let levelIndex = savedIdx >= 0 ? savedIdx : 1;
  let numbers = saved.numbers !== false;
  let rounds =
    Number.isSafeInteger(saved.rounds) && saved.rounds >= 0 ? saved.rounds : 0;

  let state,
    hint = null,
    epoch = 0,
    wonEpoch = -1;

  function persist() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          completed: [...completed],
          stars: bestStars,
          last: levels[levelIndex].id,
          numbers,
          rounds,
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
    b.onclick = () => {
      fn();
      if (!b.isConnected && document.activeElement === document.body) {
        const replacement = [...document.querySelectorAll("button")].find(
          (x) => x.textContent === text && !x.disabled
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
    for (let i = 0; i < rows * cols; i += 1) {
      const b = button(
        "",
        () => onCell(i),
        `第 ${Math.floor(i / cols) + 1} 行，第 ${(i % cols) + 1} 列`
      );
      b.className = "cell";
      b.dataset.cell = i;
      draw(b, i);
      $("board").append(b);
    }
    if (focus !== undefined) {
      $("board")
        .querySelector(`[data-cell="${focus}"]`)
        ?.focus({ preventScroll: true });
    }
  }

  levels.forEach((l, i) => {
    const o = document.createElement("option");
    o.value = i;
    o.textContent = l.name || `第 ${i + 1} 关`;
    $("level").append(o);
  });

  $("undo").hidden = true;
  if (typeof KidsShell !== "undefined") {
    KidsShell.mountSoundToggle($("level").closest(".toolbar"));
  }

  function reset() {
    epoch += 1;
    hint = null;
    const mode = levels[levelIndex];
    state = C.createGame(mode);
    $("level").value = levelIndex;
    persist();
    say(mode.instruction || "点两张卡片配对，已选卡片再点一次可取消。");
    render();
  }

  $("level").onchange = () => {
    levelIndex = Number($("level").value);
    reset();
  };
  $("restart").onclick = reset;
  $("next").onclick = () => {
    levelIndex = (levelIndex + 1) % levels.length;
    reset();
  };
  $("hint").onclick = () => {
    hint = C.getHint(state);
    if (typeof KidsAudio !== "undefined") KidsAudio.hint();
    say(hint?.text || "全都配好啦！");
    render();
  };

  function onCell(i) {
    const card = state.cards[i];
    if (!card || state.locked || state.matchedIds.includes(card.id)) return;

    // Click an already-selected card to deselect it!
    if (state.selectedIds.includes(card.id)) {
      state = C.deselectCard(state, card.id);
      if (typeof KidsAudio !== "undefined") KidsAudio.tap();
      say("已取消选择这张卡片。");
      render();
      return;
    }

    const prevMatched = state.matchedIds.length;
    state = C.selectCard(state, card.id);
    hint = null;

    if (state.locked) {
      const token = epoch;
      if (typeof KidsAudio !== "undefined") KidsAudio.bad();
      say(`再算算看：${state.lastEquation}`);
      render();
      setTimeout(() => {
        if (token !== epoch) return;
        state = C.resolveAttempt(state);
        render();
      }, 950);
      return;
    }

    if (state.matchedIds.length > prevMatched) {
      if (typeof KidsAudio !== "undefined" && state.status !== "won") KidsAudio.good();
      say(`配对成功：${state.lastEquation}`);
    } else if (typeof KidsAudio !== "undefined") {
      KidsAudio.tap();
    }
    render();
  }

  function render() {
    const mode = levels[levelIndex];
    const canTenFrame = mode.kind === "sum" && mode.target <= 10;
    const showNumbers = numbers || !canTenFrame;

    grid(2, 4, (b, i) => {
      const card = state.cards[i];
      b.style.aspectRatio = "auto";
      b.style.minHeight = "104px";
      const display = card.label || String(card.value);
      b.setAttribute("aria-label", `卡片 ${i + 1}：${display}`);
      if (showNumbers) {
        b.textContent = display;
        if (display.length >= 5) b.style.fontSize = "clamp(15px, 2.6vw, 22px)";
      } else {
        const frame = document.createElement("span");
        frame.className = "ten-frame";
        for (let n = 0; n < 10; n += 1) {
          const dot = document.createElement("span");
          dot.textContent = n < card.value ? "●" : "·";
          frame.append(dot);
        }
        b.append(frame);
      }
      if (state.selectedIds.includes(card.id)) b.classList.add("selected");
      if (state.matchedIds.includes(card.id)) {
        b.style.visibility = "hidden";
        b.disabled = true;
      }
      if (hint?.ids.includes(card.id)) b.classList.add("hint");
    });

    $("controls").replaceChildren();
    if (canTenFrame) {
      $("controls").append(
        button(numbers ? "切换十格点阵图" : "切换数字卡片", () => {
          numbers = !numbers;
          persist();
          render();
        })
      );
    }

    if (state.status === "won" && wonEpoch !== epoch) {
      wonEpoch = epoch;
      rounds += 1;
      completed.add(mode.id);
      const earned = C.starsFor(state);
      bestStars[mode.id] = Math.max(bestStars[mode.id] || 0, earned);
      persist();
      const totalStars = Object.values(bestStars).reduce((a, b) => a + b, 0);
      if (typeof KidsShell !== "undefined") {
        KidsShell.celebrate("配对通关！", `${mode.name} · 共尝试 ${state.attempts} 次`, earned);
        KidsShell.reportProgress("make-ten", {
          completed: completed.size,
          total: levels.length,
          stars: totalStars,
        });
      }
      say(`🎉 完成啦！本局获得 ${earned} 颗星（尝试 ${state.attempts} 次），可再玩一局或点「下一关」！`);
    }

    const modeStar = bestStars[mode.id] || 0;
    const starBadge = modeStar > 0 ? ` · 最佳 ${"★".repeat(modeStar)}${"☆".repeat(3 - modeStar)}` : "";
    $("progress").textContent = `${mode.name} · 已完成 ${completed.size}/${levels.length} 档（累计 ${rounds} 局）${starBadge}`;
  }

  reset();
})();
