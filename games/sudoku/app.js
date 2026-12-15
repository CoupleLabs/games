/* global KidsAudio, KidsShell */
(() => {
  const C = window.SudokuCore,
    levels4 = window.SudokuLevels,
    levels6 = C.SIX_LEVELS || [],
    levels9 = C.NINE_LEVELS || [];
  const $ = (id) => document.getElementById(id);
  const key4 = "mini-games:sudoku:progress:v1";
  const extraKey = "mini-games:sudoku:extra:v1";
  const ANIMALS = ["", "兔", "猫", "鱼", "鸟"];

  let saved4 = {};
  try {
    saved4 = JSON.parse(localStorage.getItem(key4)) || {};
  } catch (_) {}
  if (!saved4 || saved4.version !== 1) saved4 = {};

  let extra = {};
  try {
    extra = JSON.parse(localStorage.getItem(extraKey)) || {};
  } catch (_) {}
  if (!extra || typeof extra !== "object") extra = {};

  const completed4 = new Set(
    Array.isArray(saved4.completed)
      ? saved4.completed.filter((id) => levels4.some((l) => l.id === id))
      : []
  );
  const allExtraIds = new Set([...levels6, ...levels9].map((l) => l.id));
  const completedExtra = new Set(
    Array.isArray(extra.completed)
      ? extra.completed.filter((id) => allExtraIds.has(id))
      : []
  );
  const bestStars =
    extra.stars && typeof extra.stars === "object" ? { ...extra.stars } : {};

  let tier = [4, 6, 9].includes(Number(extra.tier)) ? Number(extra.tier) : 4;
  let idx4 = Math.max(0, levels4.findIndex((l) => l.id === saved4.last));
  let idx6 = Math.max(0, levels6.findIndex((l) => l.id === extra.last6));
  let idx9 = Math.max(0, levels9.findIndex((l) => l.id === extra.last9));
  let numbers = saved4.numbers === true;
  let noteMode = false;
  let selected = 0;
  let state;
  let hint = null;
  let hintRevealed = false;
  let wonNotified = false;

  function listForTier(t = tier) {
    if (t === 6) return levels6;
    if (t === 9) return levels9;
    return levels4;
  }

  function indexForTier(t = tier) {
    if (t === 6) return idx6;
    if (t === 9) return idx9;
    return idx4;
  }

  function setIndexForTier(val) {
    if (tier === 6) idx6 = val;
    else if (tier === 9) idx9 = val;
    else idx4 = val;
  }

  function isCompleted(id) {
    return completed4.has(id) || completedExtra.has(id);
  }

  function persist() {
    try {
      localStorage.setItem(
        key4,
        JSON.stringify({
          version: 1,
          completed: [...completed4],
          last: levels4[idx4]?.id || levels4[0].id,
          numbers,
        })
      );
      localStorage.setItem(
        extraKey,
        JSON.stringify({
          version: 1,
          tier,
          completed: [...completedExtra],
          stars: bestStars,
          last6: levels6[idx6]?.id || levels6[0]?.id,
          last9: levels9[idx9]?.id || levels9[0]?.id,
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

  function sym(v) {
    if (!v) return "";
    if (tier === 4 && !numbers) return ANIMALS[v];
    return String(v);
  }

  function rebuildSelect() {
    const list = listForTier();
    $("level").replaceChildren();
    list.forEach((l, i) => {
      const o = document.createElement("option");
      o.value = i;
      const done = isCompleted(l.id) ? " ✓" : "";
      o.textContent = `第 ${i + 1} 关${done}`;
      $("level").append(o);
    });
    for (const t of [4, 6, 9]) {
      const btn = $(`tier-${t}`);
      if (btn) btn.setAttribute("aria-pressed", String(tier === t));
    }
  }

  if (typeof KidsShell !== "undefined") {
    KidsShell.mountSoundToggle($("level").closest(".toolbar"));
  }

  function reset() {
    const list = listForTier();
    const curIdx = Math.min(indexForTier(), list.length - 1);
    setIndexForTier(curIdx);
    state = C.createGame(list[curIdx]);
    selected = Math.max(0, state.cells.indexOf(0));
    hint = null;
    hintRevealed = false;
    wonNotified = false;
    rebuildSelect();
    $("level").value = curIdx;
    persist();
    say(
      state.level.instruction ||
        "先点空格，再点下方数字填入；开启「✏️ 笔记」可在格子内记候选数！"
    );
    render();
  }

  for (const t of [4, 6, 9]) {
    const btn = $(`tier-${t}`);
    if (btn) {
      btn.onclick = () => {
        if (tier === t) return;
        tier = t;
        noteMode = false;
        reset();
      };
    }
  }

  $("level").onchange = () => {
    setIndexForTier(Number($("level").value));
    reset();
  };
  $("restart").onclick = reset;
  $("next").onclick = () => {
    const list = listForTier();
    setIndexForTier((indexForTier() + 1) % list.length);
    reset();
  };
  $("undo").onclick = () => {
    state = C.undo(state);
    hint = null;
    hintRevealed = false;
    if (typeof KidsAudio !== "undefined") KidsAudio.tap();
    say("已撤销上一步。");
    render();
  };

  // Two-stage Socratic hint: 1st click points to cell & explains WHY; 2nd click reveals value!
  $("hint").onclick = () => {
    if (state.status === "won") return;
    const nextHint = C.getHint(state);
    if (!nextHint) {
      say("已经全部填好啦！");
      return;
    }
    if (typeof KidsAudio !== "undefined") KidsAudio.hint();
    if (!hint || hint.index !== nextHint.index || hintRevealed || !nextHint.value) {
      hint = nextHint;
      hintRevealed = !nextHint.value;
      selected = nextHint.index;
      state = { ...state, hintsUsed: (state.hintsUsed || 0) + 1 };
      say(`💡 观察线索：${nextHint.reason || nextHint.text}（再点一次「提示」揭晓答案）`);
    } else {
      hintRevealed = true;
      selected = nextHint.index;
      say(`💡 答案揭晓：这里可以填「${sym(nextHint.value)}」！`);
    }
    render();
  };

  function input(v) {
    if (state.status === "won") return;
    if (noteMode && v > 0) {
      state = C.toggleNote(state, selected, v);
      if (typeof KidsAudio !== "undefined") KidsAudio.tap();
      render();
      return;
    }
    const prev = state;
    state = C.setCell(state, selected, v);
    if (state === prev) return;
    hint = null;
    hintRevealed = false;
    const bad = C.conflicts(state.cells);
    if (bad.length) {
      if (typeof KidsAudio !== "undefined") KidsAudio.bad();
    } else if (v > 0 && state.status !== "won") {
      if (typeof KidsAudio !== "undefined") KidsAudio.tap();
    }
    render();
  }

  function render() {
    const geom = C.geometryForLength(state.cells.length);
    const size = geom.size;
    const bad = C.conflicts(state.cells);
    const peerSet = new Set(geom.peers[selected] || []);
    const selectedVal = state.cells[selected];

    const board = $("board");
    const focus = document.activeElement?.dataset?.cell;
    board.className = `board size-${size}`;
    board.style.setProperty("--cols", size);
    board.replaceChildren();

    for (let i = 0; i < geom.total; i += 1) {
      const v = state.cells[i];
      const r = Math.floor(i / size);
      const c = i % size;
      const b = button(
        "",
        () => {
          selected = i;
          render();
        },
        `第 ${r + 1} 行，第 ${c + 1} 列`
      );
      b.className = "cell";
      b.dataset.cell = i;

      if (v) {
        b.textContent = sym(v);
      } else if (state.notes && state.notes[i]?.length) {
        const noteWrap = document.createElement("span");
        noteWrap.className = "cell-notes";
        noteWrap.textContent = state.notes[i].map(sym).join(" ");
        b.appendChild(noteWrap);
      }

      if (state.level.givens[i]) b.classList.add("given");
      if (peerSet.has(i)) b.classList.add("peer");
      if (selectedVal && v === selectedVal && i !== selected) b.classList.add("same-val");
      if (i === selected) b.classList.add("selected");
      if (bad.includes(i)) b.classList.add("conflict");
      if (hint?.index === i) b.classList.add("hint");

      // Sub-box borders (2x2 for 4x4, 2x3 for 6x6, 3x3 for 9x9)
      if ((c + 1) % geom.boxC === 0 && c < size - 1) {
        b.style.borderRight = "3.5px solid #a5d9c0";
      }
      if ((r + 1) % geom.boxR === 0 && r < size - 1) {
        b.style.borderBottom = "3.5px solid #a5d9c0";
      }
      board.append(b);
    }

    if (focus !== undefined) {
      board.querySelector(`[data-cell="${focus}"]`)?.focus({ preventScroll: true });
    }

    $("controls").replaceChildren();
    for (let v = 1; v <= size; v += 1) {
      $("controls").append(button(sym(v), () => input(v)));
    }
    const noteBtn = button(noteMode ? "✏️ 笔记中" : "✏️ 笔记", () => {
      noteMode = !noteMode;
      say(noteMode ? "铅笔笔记已开启：点数字可在空格记录多个候选数。" : "已切回正式填入模式。");
      render();
    });
    noteBtn.setAttribute("aria-pressed", String(noteMode));
    $("controls").append(button("清除", () => input(0)), noteBtn);

    if (tier === 4) {
      $("controls").append(
        button(numbers ? "切换动物" : "切换数字", () => {
          numbers = !numbers;
          persist();
          render();
        })
      );
    }

    if (bad.length) {
      say("有重复的数字/图案，请检查标红的格子。");
    }

    const list = listForTier();
    const curLevel = list[indexForTier()];
    if (state.status === "won" && !wonNotified) {
      wonNotified = true;
      const earned = C.starsFor(state);
      if (tier === 4) completed4.add(curLevel.id);
      else completedExtra.add(curLevel.id);
      bestStars[curLevel.id] = Math.max(bestStars[curLevel.id] || 0, earned);
      persist();
      rebuildSelect();
      $("level").value = indexForTier();
      const totalDone = completed4.size + completedExtra.size;
      const totalAll = levels4.length + levels6.length + levels9.length;
      if (typeof KidsShell !== "undefined") {
        KidsShell.celebrate("数独破解成功！", `${size}×${size} 第 ${indexForTier() + 1} 关`, earned);
        // Report puzzle solve to Guardian while keeping library.js sudoku key intact
        if (window.Guardian && typeof window.Guardian.recordSolve === "function") {
          window.Guardian.recordSolve("sudoku");
        }
      }
      say(`🎉 完成啦！本关获得 ${earned} 颗星（总完成 ${totalDone}/${totalAll} 关），点「下一关」继续！`);
    }

    const tierDone = list.filter((l) => isCompleted(l.id)).length;
    const starVal = bestStars[curLevel.id] || 0;
    const starPart = starVal > 0 ? ` · ${"★".repeat(starVal)}${"☆".repeat(3 - starVal)}` : "";
    $("progress").textContent = `${size}×${size} 第 ${indexForTier() + 1} / ${list.length} 关${starPart} · 本档已完成 ${tierDone} 关`;
  }

  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "SELECT" || document.querySelector("dialog[open]")) return;
    const maxDigit = state ? state.size : 4;
    if (/^[1-9]$/.test(e.key) && Number(e.key) <= maxDigit) {
      input(Number(e.key));
    } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
      e.preventDefault();
      input(0);
    } else if (e.key === "n" || e.key === "N") {
      noteMode = !noteMode;
      render();
    }
  });

  reset();
})();
