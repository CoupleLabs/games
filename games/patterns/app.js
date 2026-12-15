/* global KidsAudio, KidsShell */
(() => {
  const C = window.PatternCore,
    basicLevels = window.PatternLevels,
    advLevels = C.ADVANCED_LEVELS || [];
  const $ = (id) => document.getElementById(id);
  const key = "mini-games:patterns:progress:v1";

  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(key)) || {};
  } catch (_) {}
  if (!saved || saved.version !== 1) saved = {};

  const allValidIds = new Set([...basicLevels, ...advLevels].map((l) => l.id));
  const completed = new Set(
    Array.isArray(saved.completed)
      ? saved.completed.filter((id) => allValidIds.has(id))
      : []
  );
  const bestStars =
    saved.stars && typeof saved.stars === "object" ? { ...saved.stars } : {};

  let pack = saved.pack === "adv" ? "adv" : "basic";
  const currentList = () => (pack === "adv" ? advLevels : basicLevels);

  let levelIndex = Math.max(
    0,
    currentList().findIndex((l) => l.id === saved.last)
  );

  let state,
    hintStage = 0;

  function persist() {
    const list = currentList();
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          pack,
          completed: [...completed],
          stars: bestStars,
          last: list[levelIndex]?.id || basicLevels[0].id,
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

  function glyph(l, v) {
    if (l.kind) return String(v);
    return l.dual
      ? ["小圆 ●", "大圆 ⬤", "小方 ▪", "大方 ■"][v]
      : ["●", "▲", "■", "★"][v];
  }

  function rebuildSelect() {
    const list = currentList();
    $("level").replaceChildren();
    list.forEach((l, i) => {
      const o = document.createElement("option");
      o.value = i;
      const doneMark = completed.has(l.id) ? " ✓" : "";
      o.textContent = l.title ? `第 ${i + 1} 关 · ${l.title}${doneMark}` : `第 ${i + 1} 关${doneMark}`;
      $("level").append(o);
    });
    if ($("pack-basic")) $("pack-basic").setAttribute("aria-pressed", String(pack === "basic"));
    if ($("pack-adv")) $("pack-adv").setAttribute("aria-pressed", String(pack === "adv"));
  }

  $("undo").hidden = true;
  if (typeof KidsShell !== "undefined") {
    KidsShell.mountSoundToggle($("level").closest(".toolbar"));
  }

  function reset() {
    const list = currentList();
    if (levelIndex >= list.length) levelIndex = 0;
    hintStage = 0;
    state = C.createGame(list[levelIndex]);
    rebuildSelect();
    $("level").value = levelIndex;
    persist();
    const l = state.level;
    say(
      l.title
        ? `【${l.title}】仔细观察规律，选出问号处的答案。`
        : l.instruction || "不画分组线啦——先自己找一找重复周期，需要帮忙可点「提示」！"
    );
    render();
  }

  if ($("pack-basic")) {
    $("pack-basic").onclick = () => {
      if (pack === "basic") return;
      pack = "basic";
      levelIndex = 0;
      reset();
    };
  }
  if ($("pack-adv")) {
    $("pack-adv").onclick = () => {
      if (pack === "adv") return;
      pack = "adv";
      levelIndex = 0;
      reset();
    };
  }

  $("level").onchange = () => {
    levelIndex = Number($("level").value);
    reset();
  };
  $("restart").onclick = reset;
  $("next").onclick = () => {
    levelIndex = (levelIndex + 1) % currentList().length;
    reset();
  };

  $("hint").onclick = () => {
    if (state.status === "won") return;
    hintStage = Math.min(2, hintStage + 1);
    state = C.useHint(state);
    if (typeof KidsAudio !== "undefined") KidsAudio.hint();
    const l = state.level;
    if (l.kind) {
      say(hintStage === 1 ? `💡 线索一：${l.hint1}` : `💡 线索二：${l.hint2}`);
    } else {
      const unit = C.getHint(state);
      if (hintStage === 1) {
        say(`💡 线索一：已用绿线标出每 ${unit.length} 个一组的重复周期，看看问号在每组的第几个？`);
      } else {
        say(
          `💡 线索二：每组重复「${unit.map((v) => glyph(l, v)).join(" → ")}」，问号在第 ${
            (l.blankIndex % unit.length) + 1
          } 个位置！`
        );
      }
    }
    render();
  };

  function render() {
    const board = $("board");
    const l = state.level;
    board.replaceChildren();

    if (l.kind === "matrix") {
      board.className = "board";
      board.style.setProperty("--cols", 3);
      board.style.maxWidth = "330px";
      for (let i = 0; i < l.sequence.length; i += 1) {
        const s = document.createElement("span");
        s.className = "cell";
        const isBlank = i === l.blankIndex && state.status !== "won";
        s.textContent = isBlank ? "？" : glyph(l, l.sequence[i]);
        if (i === l.blankIndex) s.classList.add(state.status === "won" ? "filled" : "active");
        board.append(s);
      }
    } else {
      // Flat continuous sequence: NO period line-wrap or green border unless hintStage >= 1!
      board.className = "sequence";
      board.style.maxWidth = "";
      for (let i = 0; i < l.sequence.length; i += 1) {
        const s = document.createElement("span");
        s.className = "piece";
        const isBlank = i === l.blankIndex && state.status !== "won";
        s.textContent = isBlank ? "？" : glyph(l, l.sequence[i]);
        if (i === l.blankIndex) {
          s.style.outline = "3px solid #ffd477";
        }
        if (!l.kind && hintStage >= 1 && i % l.unit.length === 0) {
          s.style.borderLeft = "4px solid #69e3ab";
          if (i > 0) s.style.marginLeft = "10px";
        }
        board.append(s);
      }
    }

    $("controls").replaceChildren();
    l.options.forEach((v) =>
      $("controls").append(
        button(
          glyph(l, v),
          () => {
            if (state.status === "won") return;
            state = C.answer(state, v);
            if (state.status === "won") {
              const earned = C.starsFor(state);
              completed.add(l.id);
              bestStars[l.id] = Math.max(bestStars[l.id] || 0, earned);
              persist();
              rebuildSelect();
              $("level").value = levelIndex;
              const totalCount = basicLevels.length + advLevels.length;
              const totalStars = Object.values(bestStars).reduce((a, b) => a + b, 0);
              if (typeof KidsShell !== "undefined") {
                KidsShell.celebrate("找对规律啦！", l.title || `第 ${levelIndex + 1} 关`, earned);
                KidsShell.reportProgress("patterns", {
                  completed: completed.size,
                  total: totalCount,
                  stars: totalStars,
                });
              }
              say(`🎉 回答正确！获得 ${earned} 颗星，点「下一关」继续挑战吧！`);
            } else {
              if (typeof KidsAudio !== "undefined") KidsAudio.bad();
              say("不对哦，再观察一下前后变化，或者点「提示」看看线索！");
            }
            render();
          },
          `选择 ${glyph(l, v)}`
        )
      )
    );

    const list = currentList();
    const curStars = bestStars[l.id] || 0;
    const starText = curStars > 0 ? ` · ${"★".repeat(curStars)}${"☆".repeat(3 - curStars)}` : "";
    $("progress").textContent = `第 ${levelIndex + 1} / ${list.length} 关${starText} · 总完成 ${completed.size}/${basicLevels.length + advLevels.length}`;
  }

  reset();
})();
