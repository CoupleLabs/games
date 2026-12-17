/* Browser interaction stays separate from the pure rules. */
(() => {
  const C = window.RobotCore,
    baseLevels = window.RobotLevels,
    extraLevels = C.EXTRA_LEVELS || [];
  const $ = (id) => document.getElementById(id);
  const key = "mini-games:robot:progress:v1";
  const extraKey = "mini-games:robot:extra:v1";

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
  if (new URLSearchParams(location.search).get("from") === "maze") {
    levelIndex = 0;
    $("from-maze").hidden = false;
  }

  let state,
    hint = null,
    program = [],
    f1Body = [],
    targetMode = "main", // "main" | "loop" | "f1"
    selected = -1,
    child = -1,
    f1Selected = -1,
    fastMode = false,
    hintUsed = false,
    celebrated = false,
    lastLevel = null,
    epoch = 0,
    runTimer = null,
    guardianPausedRun = false;

  function cancelAutoTimer() {
    clearTimeout(runTimer);
    runTimer = null;
    guardianPausedRun = false;
  }

  const names = {
    forward: "⬆ 前进",
    left: "↰ 左转",
    right: "↱ 右转",
    call: "📦 调用 F1",
  };
  $("undo").hidden = true;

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
        "robot",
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
        () => {},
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
      const title = l.title ? ` · ${l.title}` : "";
      o.textContent = `第 ${i + 1} 关${title}${st}`;
      sel.append(o);
    });
    if (levelIndex >= list.length) levelIndex = 0;
    sel.value = String(levelIndex);
  }

  function finish() {
    const list = currentLevels();
    const lvl = list[levelIndex];
    const doneSet = pack === "extra" ? extraCompleted : completed;
    const starMap = pack === "extra" ? extraStars : bestStars;
    const blocks = C.countBlocks(program, { f1: f1Body });
    const par = C.parBlocksFor(lvl);

    $("block-budget").textContent =
      `积木数 ${blocks} 块 · ★★★ 目标 ≤ ${par} 块`;

    if (state.status === "won") {
      const firstWin = !celebrated;
      celebrated = true;
      doneSet.add(lvl.id);
      const stars = C.calcStars(blocks, par, hintUsed);
      starMap[lvl.id] = Math.max(starMap[lvl.id] || 0, stars);
      persist(firstWin);
      syncOptions();
      const starText = window.KidsShell ? window.KidsShell.starString(stars) : "";
      say(
        `🤖 快递使命必达！共用了 ${blocks} 块积木（目标 ≤ ${par} 块）${starText}。${stars === 3 ? "超级精炼的好代码！" : "试试用循环或函数 F1 缩短代码冲刺 ★★★！"}`,
      );
      if (firstWin && window.KidsShell) {
        window.KidsShell.celebrate(
          "机器人送达成功！",
          `使用 ${blocks} 块积木 · 共执行 ${state.pc} 步`,
          stars,
        );
      }
    }
    $("progress").textContent =
      `第 ${levelIndex + 1} / ${list.length} 关 · 已完成 ${doneSet.size} 关`;
  }

  function reset() {
    cancelAutoTimer();
    epoch++;
    hint = null;
    celebrated = false;
    syncOptions();
    const list = currentLevels();
    state = C.createGame(list[levelIndex]);
    $("level").value = String(levelIndex);
    persist(false);
    say(
      list[levelIndex].instruction ||
        "编排指令积木后点击「运行」或「单步调试」。",
    );
    render();
  }

  document.querySelectorAll("#pack-bar [data-pack]").forEach((btn) => {
    btn.addEventListener("click", () => {
      pack = btn.dataset.pack;
      levelIndex = 0;
      lastLevel = null;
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
  $("hint").onclick = () => {
    hint = C.getHint?.(state);
    hintUsed = true;
    if (window.KidsAudio) window.KidsAudio.hint();
    say(hint);
    render();
  };
  $("speed").onclick = () => {
    fastMode = !fastMode;
    $("speed").textContent = fastMode ? "⚡ 速度 2×" : "⚡ 速度 1×";
    if (window.KidsAudio) window.KidsAudio.tap();
  };
  $("clear-prog").onclick = () => {
    program = [];
    f1Body = [];
    selected = -1;
    child = -1;
    f1Selected = -1;
    targetMode = "main";
    if (window.KidsAudio) window.KidsAudio.tap();
    changed("已清空程序积木。");
  };
  $("edit-f1-toggle").onclick = () => {
    targetMode = targetMode === "f1" ? "main" : "f1";
    if (window.KidsAudio) window.KidsAudio.tap();
    render();
  };

  function changed(msg = "程序已修改，机器人回到起点。") {
    cancelAutoTimer();
    epoch++;
    celebrated = false;
    state = C.createGame(currentLevels()[levelIndex]);
    hint = null;
    say(msg);
    render();
  }

  function activeList() {
    if (targetMode === "f1") return f1Body;
    if (targetMode === "loop" && program[selected]?.type === "repeat") {
      return program[selected].body;
    }
    return program;
  }

  function add(type) {
    if (type === "call" && targetMode === "f1") {
      say("函数 F1 不能自己调用自己哦，请切回主程序或循环体再添加「调用 F1」！");
      return;
    }
    if (targetMode === "f1" && f1Body.length >= 8) {
      say("函数 F1 最多放 8 条基础指令。");
      return;
    }
    activeList().push({ type });
    if (window.KidsAudio) window.KidsAudio.tap();
    changed();
  }

  function render() {
    if (lastLevel !== state.level.id) {
      lastLevel = state.level.id;
      program = [];
      f1Body = [];
      selected = -1;
      child = -1;
      f1Selected = -1;
      targetMode = "main";
      hintUsed = false;
    }
    const n = state.level.size;
    const starsList = Array.isArray(state.level.stars) ? state.level.stars : [];
    const collected = state.collected || [];
    const trail = state.trail || [];

    grid(n, n, (b, i) => {
      b.disabled = true;
      if (state.level.map[Math.floor(i / n)][i % n] === "#") {
        b.classList.add("wall");
      } else if (trail.includes(i) && i !== state.player) {
        b.classList.add("visited");
      }
      if (starsList.includes(i) && !collected.includes(i)) {
        b.textContent = "⭐";
        b.classList.add("star-cell");
      }
      if (i === state.level.goal) {
        b.textContent = "⚑";
        b.classList.add("target");
      }
      if (i === state.player) {
        b.textContent = ["🤖↑", "🤖→", "🤖↓", "🤖←"][state.direction];
        b.classList.add("player");
        b.style.fontSize = "clamp(14px, 2.5vw, 21px)";
      }
    });

    const active = state.status === "running" ? state.actions[state.pc] : null;
    const el = $("program");
    el.classList.toggle("active-target", targetMode !== "f1");
    el.replaceChildren();
    if (!program.length) {
      const empty = document.createElement("span");
      empty.className = "footnote";
      empty.style.margin = "4px 6px";
      empty.textContent = "（点击下方按钮往主程序添加积木）";
      el.append(empty);
    }
    program.forEach((node, i) => {
      const b = button(
        `${i + 1}. ` +
          (node.type === "repeat"
            ? `🔁 重复 ${node.count} 次`
            : names[node.type]),
        () => {
          if (
            node.type === "repeat" &&
            targetMode !== "f1" &&
            selected === i &&
            targetMode === "main"
          ) {
            node.count = node.count === 4 ? 2 : node.count + 1;
            if (window.KidsAudio) window.KidsAudio.tap();
            changed(`循环次数已切换为 ${node.count} 次。`);
            return;
          }
          selected = i;
          child = -1;
          targetMode = "main";
          if (window.KidsAudio) window.KidsAudio.tap();
          render();
        },
      );
      if (targetMode === "main" && i === selected) b.classList.add("selected");
      if (active?.index === i) b.classList.add("running-block");
      el.append(b);

      if (node.type === "repeat") {
        const sub = document.createElement("div");
        sub.className = "loop-body";
        node.body.forEach((x, j) => {
          const t = button(names[x.type], () => {
            selected = i;
            child = j;
            targetMode = "loop";
            if (window.KidsAudio) window.KidsAudio.tap();
            render();
          });
          if (targetMode === "loop" && i === selected && j === child)
            t.classList.add("selected");
          if (active?.index === i && active.childIndex === j)
            t.classList.add("running-block");
          sub.append(t);
        });
        const addInside = button("+ 循环内加积木", () => {
          selected = i;
          child = node.body.length - 1;
          targetMode = "loop";
          if (window.KidsAudio) window.KidsAudio.tap();
          render();
        });
        if (targetMode === "loop" && selected === i && child === -1) {
          addInside.classList.add("selected");
        }
        sub.append(addInside);
        el.append(sub);
      }
    });

    // Render F1 tray
    const f1El = $("f1-program");
    f1El.classList.toggle("active-target", targetMode === "f1");
    $("edit-f1-toggle").textContent =
      targetMode === "f1" ? "切回主程序" : "编辑函数 F1";
    f1El.replaceChildren();
    if (!f1Body.length) {
      const empty = document.createElement("span");
      empty.className = "footnote";
      empty.style.margin = "4px 6px";
      empty.textContent = "（可选：把常用动作组合放进 F1，主程序就能反复调用它）";
      f1El.append(empty);
    }
    f1Body.forEach((fnNode, mIdx) => {
      const b = button(`F1.${mIdx + 1} ${names[fnNode.type]}`, () => {
        f1Selected = mIdx;
        targetMode = "f1";
        if (window.KidsAudio) window.KidsAudio.tap();
        render();
      });
      if (targetMode === "f1" && f1Selected === mIdx) b.classList.add("selected");
      if (active?.macroIndex === mIdx) b.classList.add("running-block");
      f1El.append(b);
    });

    $("editing").textContent =
      targetMode === "f1"
        ? "正在编辑：📦 子程序「函数 F1」"
        : targetMode === "loop"
          ? `正在编辑：第 ${selected + 1} 条循环内部`
          : "正在编辑：主程序";

    $("controls").replaceChildren();
    ["forward", "left", "right", "call"].forEach((type) =>
      $("controls").append(button("添加 " + names[type], () => add(type))),
    );
    $("controls").append(
      button("🔁 添加重复", () => {
        if (targetMode !== "main") {
          say("重复循环只能放在主程序里（循环内部可以调用「函数 F1」来实现双层组合哦）！");
          return;
        }
        program.push({ type: "repeat", count: 2, body: [{ type: "forward" }] });
        selected = program.length - 1;
        child = -1;
        if (window.KidsAudio) window.KidsAudio.tap();
        changed();
      }),
      button(
        targetMode === "loop" ? "回到主程序" : "进入循环体",
        () => {
          if (targetMode === "loop") {
            targetMode = "main";
            child = -1;
          } else if (program[selected]?.type === "repeat") {
            targetMode = "loop";
            child = -1;
          } else {
            say("先在主程序里点选一条「🔁 重复」积木。");
            return;
          }
          if (window.KidsAudio) window.KidsAudio.tap();
          render();
        },
      ),
      button("次数 ×2/3/4", () => {
        const p = program[selected];
        if (p?.type === "repeat") {
          p.count = p.count === 4 ? 2 : p.count + 1;
          if (window.KidsAudio) window.KidsAudio.tap();
          changed(`循环次数已切换为 ${p.count} 次。`);
        } else {
          say("先点选一条「🔁 重复」积木（再次点击重复积木也能直接改次数）。");
        }
      }),
    );
    for (const [label, delta] of [
      ["← 前移", -1],
      ["后移 →", 1],
      ["✕ 删除", 0],
    ])
      $("controls").append(
        button(label, () => {
          const a = activeList();
          const i =
            targetMode === "f1"
              ? f1Selected
              : targetMode === "loop"
                ? child
                : selected;
          if (i < 0 || i >= a.length) return;
          if (!delta) {
            a.splice(i, 1);
            if (targetMode === "f1") f1Selected = -1;
            else if (targetMode === "loop") child = -1;
            else selected = -1;
          } else if (a[i + delta]) {
            [a[i], a[i + delta]] = [a[i + delta], a[i]];
            if (targetMode === "f1") f1Selected += delta;
            else if (targetMode === "loop") child += delta;
            else selected += delta;
          }
          if (window.KidsAudio) window.KidsAudio.tap();
          changed();
        }),
      );
    finish();
  }

  function step() {
    const lvl = currentLevels()[levelIndex];
    if (state.status !== "running") {
      try {
        state = C.createRun(lvl, program, { f1: f1Body });
      } catch (e) {
        if (window.KidsAudio) window.KidsAudio.bad();
        say(e.message);
        return false;
      }
    }
    const prevCollected = state.collected?.length || 0;
    state = C.stepRun(state);
    if (state.error) {
      if (window.KidsAudio) window.KidsAudio.bad();
      say(state.error);
    } else if (state.status === "running" && window.KidsAudio) {
      if ((state.collected?.length || 0) > prevCollected) window.KidsAudio.good();
      else window.KidsAudio.tap();
    }
    render();
    return state.status === "running";
  }

  function scheduleAutoTick(token) {
    clearTimeout(runTimer);
    runTimer = setTimeout(() => {
      runTimer = null;
      if (token !== epoch || guardianPausedRun) return;
      if (step()) scheduleAutoTick(token);
    }, fastMode ? 145 : 320);
  }

  $("run").onclick = () => {
    cancelAutoTimer();
    const token = ++epoch;
    celebrated = false;
    state = C.createGame(currentLevels()[levelIndex]);
    if (step() && !guardianPausedRun) scheduleAutoTick(token);
  };
  $("step").onclick = () => {
    cancelAutoTimer();
    epoch++;
    step();
  };
  $("stop").onclick = () => {
    cancelAutoTimer();
    epoch++;
    state = C.createGame(currentLevels()[levelIndex]);
    if (window.KidsAudio) window.KidsAudio.tap();
    say("已停止并回到起点，程序积木已保留。");
    render();
  };

  window.addEventListener("guardian:pause", () => {
    if (runTimer !== null) {
      clearTimeout(runTimer);
      runTimer = null;
      guardianPausedRun = true;
    }
  });
  window.addEventListener("guardian:resume", () => {
    if (guardianPausedRun) {
      guardianPausedRun = false;
      if (state && state.status === "running") {
        scheduleAutoTick(epoch);
      }
    }
  });

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle($("top-toolbar"));
  }
  reset();
})();
