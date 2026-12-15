/* Browser interaction stays separate from the pure rules. */
(() => {
  const C = window.TangramCore,
    G = window.TangramGeometry,
    baseLevels = window.TangramLevels,
    extraLevels = C.EXTRA_LEVELS || [];
  const $ = (id) => document.getElementById(id);
  const key = "mini-games:tangram:progress:v1";
  const extraKey = "mini-games:tangram:extra:v1";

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

  let pack = "classic"; // "classic" | "extra" | "free"
  let levelIndex = Math.max(
    0,
    baseLevels.findIndex((l) => l.id === saved.last),
  );
  let assistMode = "auto";
  let state,
    hint = null,
    selected = 0,
    hintUsed = false,
    celebrated = false,
    epoch = 0;

  const colors = [
    "#f29e74",
    "#6fd0b3",
    "#c6aaf0",
    "#ffd972",
    "#7ec0eb",
    "#ea97b8",
    "#aed67c",
  ];
  const pieceNames = [
    "1号大三角",
    "2号大三角",
    "3号中三角",
    "4号正方形",
    "5号平行四边形",
    "6号小三角",
    "7号小三角",
  ];

  function currentLevels() {
    return pack === "extra" ? extraLevels : baseLevels;
  }

  function levelTitle(lvl, idx) {
    if (lvl.title) return lvl.title;
    if (pack === "classic" && C.LEVEL_TITLES?.[idx]) return C.LEVEL_TITLES[idx];
    return `图形 ${idx + 1}`;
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
      } else if (pack === "extra") {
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
      const stars = completed.size * 3 + extraCompleted.size * 3;
      window.KidsShell.reportProgress(
        "tangram",
        {
          completed: completed.size,
          total: baseLevels.length,
          stars,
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

  function syncLevelOptions() {
    const sel = $("level");
    sel.replaceChildren();
    if (pack === "free") {
      $("level-wrap").hidden = true;
      $("assist-wrap").hidden = true;
      $("hint").disabled = true;
      $("next").disabled = true;
      return;
    }
    $("level-wrap").hidden = false;
    $("assist-wrap").hidden = false;
    $("hint").disabled = false;
    $("next").disabled = false;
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

  function finish() {
    if (pack === "free") {
      $("progress").textContent = "🎨 自由创意画板 · 随意拖动、旋转和翻面";
      return;
    }
    const list = currentLevels();
    const lvl = list[levelIndex];
    const doneSet = pack === "extra" ? extraCompleted : completed;
    const ratio = C.coverageRatio ? C.coverageRatio(state) : 0;
    if (state.status === "won") {
      const firstWin = !celebrated;
      celebrated = true;
      doneSet.add(lvl.id);
      persist(firstWin);
      const stars = assistMode === "silhouette" ? 3 : hintUsed ? 2 : 3;
      say(
        `🎉 拼出「${levelTitle(lvl, levelIndex)}」啦！${window.KidsShell ? window.KidsShell.starString(stars) : ""} 可以挑战纯剪影或下一关！`,
      );
      if (firstWin && window.KidsShell) {
        window.KidsShell.celebrate(
          `拼出「${levelTitle(lvl, levelIndex)}」！`,
          assistMode === "silhouette" ? "纯剪影空间大师！" : "严丝合缝，太棒啦！",
          stars,
        );
      }
    }
    $("progress").textContent =
      `第 ${levelIndex + 1} / ${list.length} 关 · 拼合度 ${ratio}% · 已完成 ${doneSet.size} 关`;
  }

  function reset() {
    epoch++;
    hint = null;
    hintUsed = false;
    celebrated = false;
    syncLevelOptions();
    if (pack === "free") {
      state = C.createFreeGame();
    } else {
      const list = currentLevels();
      state = C.createGame(list[levelIndex]);
      $("level").value = String(levelIndex);
      persist(false);
    }
    say(
      state.level.instruction ||
        "拖动图块放入上方目标轮廓，轻点已选中图块可快速旋转 90°。",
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
  $("assist").onchange = () => {
    assistMode = $("assist").value;
    if (window.KidsAudio) window.KidsAudio.tap();
    render();
  };
  $("restart").onclick = () => {
    if (window.KidsAudio) window.KidsAudio.tap();
    reset();
  };
  $("next").onclick = () => {
    if (pack === "free") return;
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
      say("已撤销上一步。");
      render();
    }
  };
  $("hint").onclick = () => {
    if (pack === "free") return;
    hint = C.getHint?.(state);
    hintUsed = true;
    if (window.KidsAudio) window.KidsAudio.hint();
    say(
      hint
        ? `💡 黄色虚线标出了「${pieceNames[hint.index]}」的一种参考位置，把它转到相同角度放进去试试！`
        : "所有位置都已经拼好啦！",
    );
    render();
  };

  function act(change, soundKind = "tap") {
    const prev = state;
    let nextChange = change;
    if (
      change.x === undefined &&
      change.y === undefined &&
      (change.rotation !== undefined || change.flipped !== undefined) &&
      C.clampToBoard
    ) {
      const cur = state.pieces[selected];
      const rot =
        change.rotation !== undefined
          ? ((change.rotation % 4) + 4) % 4
          : cur.rotation;
      const flipped =
        change.flipped !== undefined ? change.flipped : cur.flipped;
      const clamped = C.clampToBoard(C.SHAPES[selected], {
        ...cur,
        rotation: rot,
        flipped,
      });
      nextChange = { ...change, x: clamped.x, y: clamped.y };
    }
    state = C.transformPiece(state, selected, nextChange);
    hint = null;
    if (state !== prev && window.KidsAudio && state.status !== "won") {
      if (soundKind === "flip") window.KidsAudio.flip();
      else if (soundKind === "snap") window.KidsAudio.good();
      else window.KidsAudio.tap();
    }
    render();
  }

  function targetStrokeForPiece(pieceIdx) {
    let mode = assistMode;
    if (mode === "auto") {
      if (pack === "extra") mode = levelIndex < 2 ? "half" : "silhouette";
      else mode = levelIndex < 4 ? "lines" : levelIndex < 8 ? "half" : "silhouette";
    }
    if (mode === "lines") return "#8fb3a3";
    if (mode === "half") return pieceIdx < 3 ? "#8fb3a3" : "#2c463b";
    return "#2c463b";
  }

  function render() {
    const board = $("board");
    board.className = "board big-board";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 20 20");
    svg.setAttribute(
      "aria-label",
      pack === "free" ? "自由七巧板创作画布" : "上方是目标轮廓，下方是七块可拖动图形",
    );
    svg.style.touchAction = "none";

    // Subtle 1-unit background dot/grid lines for spatial alignment
    const gridGroup = document.createElementNS(svg.namespaceURI, "g");
    gridGroup.setAttribute("stroke", "rgba(156, 228, 194, 0.08)");
    gridGroup.setAttribute("stroke-width", "0.03");
    for (let g = 2; g < 20; g += 2) {
      const h = document.createElementNS(svg.namespaceURI, "line");
      h.setAttribute("x1", "0");
      h.setAttribute("y1", String(g));
      h.setAttribute("x2", "20");
      h.setAttribute("y2", String(g));
      const v = document.createElementNS(svg.namespaceURI, "line");
      v.setAttribute("x1", String(g));
      v.setAttribute("y1", "0");
      v.setAttribute("x2", String(g));
      v.setAttribute("y2", "20");
      gridGroup.append(h, v);
    }
    svg.append(gridGroup);

    const make = (poly, attrs) => {
      const e = document.createElementNS(svg.namespaceURI, "polygon");
      e.setAttribute("points", poly.map((p) => p.join(",")).join(" "));
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
      svg.append(e);
      return e;
    };

    if (!state.level.free) {
      const target = C.polys(state.level.solution);
      target.forEach((p, i) =>
        make(p, {
          fill: "#2c463b",
          stroke: targetStrokeForPiece(i),
          "stroke-width": 0.07,
          "stroke-linejoin": "round",
        }),
      );
    }

    if (hint) {
      make(G.transform(C.SHAPES[hint.index], hint.piece), {
        fill: "rgba(255, 220, 134, 0.14)",
        stroke: "#ffdc86",
        "stroke-width": 0.16,
        "stroke-dasharray": ".35 .2",
      });
    }

    // Live snap ghost preview during active pointer drag
    const snapGhost = make(
      [
        [0, 0],
        [0, 0],
        [0, 0],
      ],
      {
        fill: "rgba(255, 255, 255, 0.12)",
        stroke: "#a7f3d0",
        "stroke-width": 0.12,
        "stroke-dasharray": ".28 .18",
        visibility: "hidden",
        "pointer-events": "none",
      },
    );

    const piecePolys = C.polys(state.pieces);
    piecePolys.forEach((poly, i) => {
      const e = make(poly, {
        fill: colors[i],
        stroke: selected === i ? "#ffffff" : "#101c17",
        "stroke-width": selected === i ? 0.18 : 0.07,
        "stroke-linejoin": "round",
        "data-piece": i,
      });
      const label = document.createElementNS(svg.namespaceURI, "text");
      const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length;
      const cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
      label.setAttribute("x", cx);
      label.setAttribute("y", cy + 0.2);
      label.setAttribute("font-size", ".65");
      label.setAttribute("font-weight", "700");
      label.setAttribute("fill", "#102019");
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("pointer-events", "none");
      label.textContent = i + 1;
      svg.append(label);

      e.onpointerdown = (ev) => {
        ev.preventDefault();
        const wasSelected = selected === i;
        selected = i;
        const rect = svg.getBoundingClientRect(),
          start = { x: ev.clientX, y: ev.clientY },
          old = state.pieces[i],
          token = epoch;
        let movedPx = 0;
        let latestSnap = { x: old.x, y: old.y, snapped: false };
        e.classList.add("dragging");
        try {
          svg.setPointerCapture(ev.pointerId);
        } catch (_) {}

        svg.onpointermove = (mv) => {
          if (token !== epoch) return;
          const dxPx = mv.clientX - start.x;
          const dyPx = mv.clientY - start.y;
          movedPx = Math.max(movedPx, Math.hypot(dxPx, dyPx));
          if (movedPx < 4) return;
          const rawX = old.x + (dxPx * 20) / Math.max(1, rect.width);
          const rawY = old.y + (dyPx * 20) / Math.max(1, rect.height);
          latestSnap = C.snapCoords
            ? C.snapCoords(state, i, rawX, rawY)
            : { x: Math.round(rawX), y: Math.round(rawY), snapped: false };
          const floatPoly = G.transform(C.SHAPES[i], old).map(([px, py]) => [
            px + (rawX - old.x),
            py + (rawY - old.y),
          ]);
          e.setAttribute("points", floatPoly.map((p) => p.join(",")).join(" "));
          const fcx = floatPoly.reduce((a, p) => a + p[0], 0) / floatPoly.length;
          const fcy = floatPoly.reduce((a, p) => a + p[1], 0) / floatPoly.length;
          label.setAttribute("x", fcx);
          label.setAttribute("y", fcy + 0.2);

          const snapPoly = G.transform(C.SHAPES[i], {
            ...old,
            x: latestSnap.x,
            y: latestSnap.y,
          });
          snapGhost.setAttribute(
            "points",
            snapPoly.map((p) => p.join(",")).join(" "),
          );
          snapGhost.setAttribute(
            "stroke",
            latestSnap.snapped ? "#fde047" : "#a7f3d0",
          );
          snapGhost.setAttribute("visibility", "visible");
        };

        svg.onpointerup = (up) => {
          svg.onpointermove = null;
          svg.onpointerup = null;
          svg.onpointercancel = null;
          if (token !== epoch) return;
          const dxPx = up.clientX - start.x;
          const dyPx = up.clientY - start.y;
          movedPx = Math.max(movedPx, Math.hypot(dxPx, dyPx));
          if (movedPx < 5) {
            // Quick tap: if already selected, rotate 90 deg; otherwise select it
            if (wasSelected) {
              act({ rotation: old.rotation + 1 }, "flip");
            } else {
              if (window.KidsAudio) window.KidsAudio.tap();
              render();
            }
            return;
          }
          const rawX = old.x + (dxPx * 20) / Math.max(1, rect.width);
          const rawY = old.y + (dyPx * 20) / Math.max(1, rect.height);
          const finalSnap = C.snapCoords
            ? C.snapCoords(state, i, rawX, rawY)
            : { x: Math.round(rawX), y: Math.round(rawY), snapped: false };
          act(
            { x: finalSnap.x, y: finalSnap.y },
            finalSnap.snapped ? "snap" : "tap",
          );
        };

        svg.onpointercancel = () => {
          svg.onpointermove = null;
          svg.onpointerup = null;
          svg.onpointercancel = null;
          render();
        };
      };
    });

    board.replaceChildren(svg);
    $("controls").replaceChildren();
    for (let i = 0; i < 7; i++) {
      const b = button("图块 " + (i + 1), () => {
        selected = i;
        if (window.KidsAudio) window.KidsAudio.tap();
        render();
      });
      if (i === selected) b.classList.add("selected");
      $("controls").append(b);
    }
    for (const [name, dx, dy] of [
      ["←", -1, 0],
      ["→", 1, 0],
      ["↑", 0, -1],
      ["↓", 0, 1],
    ]) {
      $("controls").append(
        button(name, () =>
          act({
            x: state.pieces[selected].x + dx,
            y: state.pieces[selected].y + dy,
          }),
        ),
      );
    }
    $("controls").append(
      button("↻ 旋转 90°", () =>
        act({ rotation: state.pieces[selected].rotation + 1 }, "flip"),
      ),
      button("⇄ 翻面", () => {
        if (selected === 4)
          act({ flipped: !state.pieces[4].flipped }, "flip");
        else say("小发现：其他图块都是轴对称图形，只有 5 号平行四边形翻面后会变成镜像形状哦！");
      }),
    );
    finish();
  }

  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;
    if (e.key >= "1" && e.key <= "7") {
      selected = Number(e.key) - 1;
      if (window.KidsAudio) window.KidsAudio.tap();
      render();
      return;
    }
    if (e.key === "r" || e.key === "R") {
      e.preventDefault();
      act({ rotation: state.pieces[selected].rotation + 1 }, "flip");
      return;
    }
    if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      if (selected === 4) act({ flipped: !state.pieces[4].flipped }, "flip");
      else say("只有 5 号平行四边形翻面后会改变镜像方向哦！");
      return;
    }
    const d = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (d) {
      e.preventDefault();
      act({
        x: state.pieces[selected].x + d[0],
        y: state.pieces[selected].y + d[1],
      });
    }
  });

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle($("top-toolbar"));
  }
  reset();
})();
