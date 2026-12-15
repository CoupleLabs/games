/* global SimonCore */
(() => {
  const C = SimonCore,
    $ = (id) => document.getElementById(id),
    key = "mini-games:simon:kids:v1",
    symbols = ["●", "▲", "■", "★"],
    solfege = ["Do", "Mi", "Sol", "Do'"],
    colors = ["#52ab7b", "#d67473", "#dfbd65", "#739bd9"];
  let mode = "kids",
    targetLength = 6,
    reverse = false,
    bestLen = 0,
    game,
    celebrated = false,
    epoch = 0,
    timers = new Set(),
    playback = false,
    active = null;

  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.version === 1) {
      if (["classic", "kids"].includes(saved.mode)) mode = saved.mode;
      if ([6, 8, 10].includes(saved.targetLength))
        targetLength = saved.targetLength;
      if (typeof saved.reverse === "boolean") reverse = saved.reverse;
      if (Number.isInteger(saved.bestLen) && saved.bestLen > 0)
        bestLen = saved.bestLen;
    }
  } catch (_) {}

  function persist(creditSolve = false) {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ version: 1, mode, targetLength, reverse, bestLen }),
      );
    } catch (_) {}
    if (window.KidsShell) {
      const stars = bestLen >= 10 ? 3 : bestLen >= 8 ? 2 : bestLen >= 6 ? 1 : 0;
      window.KidsShell.reportProgress(
        "simon",
        {
          completed: bestLen >= 6 ? 1 : 0,
          total: 1,
          best: bestLen,
          stars,
        },
        creditSolve,
      );
    }
  }

  function playPadNote(color, dur = 0.28) {
    if (!window.KidsAudio) return;
    const idx = C.NOTE_INDEX?.[color] ?? 0;
    window.KidsAudio.note(idx, dur);
  }

  function cancel() {
    epoch++;
    for (const t of timers) clearTimeout(t);
    timers.clear();
    active = null;
    playback = false;
  }

  function later(fn, ms) {
    const token = epoch;
    const t = setTimeout(() => {
      timers.delete(t);
      if (token === epoch) fn();
    }, ms);
    timers.add(t);
  }

  function reset() {
    cancel();
    celebrated = false;
    game = C.createGame({ mode, targetLength, reverse });
    $("mode").value = mode;
    $("target-len").value = String(targetLength);
    $("target-wrap").hidden = mode !== "kids";
    $("order").value = reverse ? "reverse" : "forward";
    persist(false);
    render();
  }

  function render() {
    const orderHint = reverse ? "【倒序（从最后一个往回弹）】" : "【正序】";
    const texts = {
      idle: `点击「开始」，先听${reverse ? "旋律再倒过来反奏" : "并记住亮起的音符顺序"}！`,
      input: `👉 轮到你了！请按${orderHint}弹奏（第 ${game.inputIndex + 1} / ${game.sequence.length} 个音）`,
      "round-complete": "🎵 弹得真准！点击「下一轮」增加一个新音符。",
      "game-over": `本局记到了 ${game.score} 个音符（最高纪录 ${bestLen}），点击「开始」再挑战！`,
      retry: "没关系，音符顺序差一点点！点「重试」或「再听一遍」继续试。",
      won: `🎉 恭喜通关！你成功${reverse ? "倒序" : "正序"}记住了 ${game.targetLength} 个音符！`,
    };
    $("status").textContent = playback
      ? "🎧 请仔细听音阶、看亮光，播放完再点击……"
      : texts[game.status];
    $("progress").textContent =
      `当前 ${game.sequence.length} 音 · 已过 ${game.score} 音 · 最高 ${bestLen} 音`;
    $("start-next").textContent =
      game.status === "round-complete"
        ? "下一轮 +1音"
        : game.status === "retry"
          ? "重试本轮"
          : "开始";
    $("start-next").disabled =
      playback || ["input", "won"].includes(game.status);
    $("replay").hidden = mode !== "kids";
    $("replay").disabled =
      playback || !["input", "retry"].includes(game.status);
    for (const b of $("board").children) {
      b.disabled = playback || game.status !== "input";
      b.classList.toggle("active", b.dataset.color === active);
    }
  }

  function play() {
    cancel();
    playback = true;
    const beat = mode === "kids" ? 780 : 500,
      lit = mode === "kids" ? 500 : 260;
    game.sequence.forEach((color, i) => {
      later(
        () => {
          active = color;
          playPadNote(color, lit / 1000);
          render();
        },
        240 + i * beat,
      );
      later(
        () => {
          active = null;
          render();
        },
        240 + i * beat + lit,
      );
    });
    later(
      () => {
        playback = false;
        active = null;
        render();
      },
      240 + game.sequence.length * beat,
    );
    render();
  }

  function input(color) {
    if (playback || game.status !== "input") return;
    game = C.inputColor(game, color);
    active = color;

    if (game.status === "retry" || game.status === "game-over") {
      if (window.KidsAudio) window.KidsAudio.bad();
    } else {
      playPadNote(color, 0.2);
      if (game.score > bestLen) {
        bestLen = game.score;
        persist(false);
      }
      if (game.status === "won" && !celebrated) {
        celebrated = true;
        persist(true);
        const stars = targetLength >= 10 || reverse ? 3 : targetLength >= 8 ? 2 : 2;
        later(() => {
          if (window.KidsShell) {
            window.KidsShell.celebrate(
              `${reverse ? "倒序" : "音阶"}记忆通关！`,
              `准确记住 ${game.targetLength} 个音符`,
              stars,
            );
          }
        }, 220);
      }
    }

    render();
    later(() => {
      active = null;
      render();
    }, 150);
  }

  $("board").style.setProperty("--cols", 2);
  C.COLORS.forEach((color, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "cell pad";
    b.dataset.color = color;
    b.innerHTML = `<span>${symbols[i]}</span><small>♪ ${solfege[i]}</small>`;
    b.style.background = colors[i];
    b.style.color = "#15291f";
    b.setAttribute(
      "aria-label",
      `${symbols[i]} ${solfege[i]} ` +
        ["绿色圆形", "红色三角", "黄色方形", "蓝色星形"][i],
    );
    b.onclick = () => input(color);
    $("board").append(b);
  });

  $("start-next").onclick = () => {
    if (playback) return;
    if (game.status === "game-over")
      game = C.createGame({ mode, targetLength, reverse });
    if (game.status === "retry") game = C.replayRound(game);
    else game = C.startRound(game);
    play();
  };
  $("replay").onclick = () => {
    if (playback) return;
    game = C.replayRound(game);
    play();
  };
  $("restart").onclick = () => {
    if (window.KidsAudio) window.KidsAudio.tap();
    reset();
  };
  $("mode").onchange = () => {
    mode = $("mode").value;
    reset();
  };
  $("target-len").onchange = () => {
    targetLength = Number($("target-len").value);
    reset();
  };
  $("order").onchange = () => {
    reverse = $("order").value === "reverse";
    reset();
  };

  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "SELECT") return;
    const c = {
      g: "green",
      r: "red",
      y: "yellow",
      b: "blue",
      1: "green",
      2: "red",
      3: "yellow",
      4: "blue",
    }[e.key.toLowerCase()];
    if (c) input(c);
  });

  window.addEventListener("guardian:pause", () => {
    if (playback) {
      cancel();
      render();
    }
  });

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle($("top-toolbar"));
  }
  reset();
})();
