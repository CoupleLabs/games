/* global MemoryCore */
(() => {
  const $ = (id) => document.getElementById(id),
    key = "mini-games:memory:kids:v1";
  let pairCount = 6,
    theme = "english",
    players = 1,
    completedThemes = new Set(),
    game,
    celebrated = false,
    timer = null,
    epoch = 0;

  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.version === 1) {
      if ([2, 4, 6, 8].includes(saved.pairCount)) pairCount = saved.pairCount;
      if (saved.theme) theme = saved.theme;
      if (saved.players === 2) players = 2;
      if (Array.isArray(saved.completedThemes)) {
        completedThemes = new Set(saved.completedThemes);
      }
    }
  } catch (_) {}

  function persist(creditSolve = false) {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          pairCount,
          theme,
          players,
          completedThemes: [...completedThemes],
        }),
      );
    } catch (_) {}
    if (window.KidsShell) {
      window.KidsShell.reportProgress(
        "memory",
        {
          completed: completedThemes.size,
          total: 5,
          stars: completedThemes.size * 3,
        },
        creditSolve,
      );
    }
  }

  function start() {
    clearTimeout(timer);
    timer = null;
    celebrated = false;
    epoch++;
    game = MemoryCore.createGame({
      pairCount,
      theme: theme === "classic" ? null : theme,
      players,
    });
    $("mode").value = String(pairCount);
    $("theme").value = theme;
    $("players").value = String(players);
    persist(false);
    render();
  }

  function label(card) {
    return card.face || card.value;
  }

  function flip(i) {
    const prevMatched = game.matchedPairs;
    const prev = game;
    game = MemoryCore.flipCard(game, i);
    if (game === prev) return;

    if (game.matchedPairs > prevMatched) {
      if (game.status === "won" && !celebrated) {
        celebrated = true;
        completedThemes.add(theme);
        persist(true);
        const stars = MemoryCore.calcStars(game.moves, pairCount);
        const subtitle =
          players === 2
            ? game.scores[0] === game.scores[1]
              ? `双方 ${game.scores[0]} : ${game.scores[1]} 握手言和！`
              : `${game.scores[0] > game.scores[1] ? "1号选手" : "2号选手"} ${Math.max(...game.scores)} : ${Math.min(...game.scores)} 获胜！`
            : `共翻牌 ${game.moves} 回合`;
        if (window.KidsShell) {
          window.KidsShell.celebrate("全部配对成功！", subtitle, stars);
        }
      } else if (window.KidsAudio) {
        window.KidsAudio.good();
      }
    } else if (game.locked) {
      if (window.KidsAudio) window.KidsAudio.bad();
    } else if (window.KidsAudio) {
      window.KidsAudio.flip();
    }

    render();
    if (game.locked && timer === null) {
      const token = epoch;
      timer = setTimeout(
        () => {
          if (token !== epoch) return;
          timer = null;
          game = MemoryCore.resolveTurn(game);
          render();
        },
        1050,
      );
    }
  }

  function render() {
    const focused = document.activeElement?.dataset?.card;
    $("board").style.setProperty("--cols", pairCount === 2 ? 2 : 4);
    $("board").replaceChildren();
    game.cards.forEach((card, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cell card " + card.state;
      b.dataset.card = i;
      const text = label(card);
      b.textContent = card.state === "down" ? "？" : text;
      b.setAttribute(
        "aria-label",
        card.state === "down"
          ? "未翻开的第 " + (i + 1) + " 张牌"
          : text + (card.state === "matched" ? "，已配对" : "，已翻开"),
      );
      b.disabled =
        game.locked || card.state === "matched" || game.status === "won";
      if (card.state === "matched") b.classList.add("filled");
      b.onclick = () => flip(i);
      $("board").append(b);
    });
    if (focused !== undefined) {
      const b = $("board").querySelector(`[data-card="${focused}"]`);
      if (!b?.disabled) b?.focus({ preventScroll: true });
      else
        $("board")
          .querySelector("button:not(:disabled)")
          ?.focus({ preventScroll: true });
    }

    if (players === 2) {
      $("progress").textContent =
        `1号 ${game.scores[0]} 分 vs 2号 ${game.scores[1]} 分 · 剩余 ${pairCount - game.matchedPairs} 对`;
    } else {
      $("progress").textContent =
        `已配对 ${game.matchedPairs} / ${pairCount} · 尝试 ${game.moves} 回合`;
    }

    if (game.status === "won") {
      const stars = MemoryCore.calcStars(game.moves, pairCount);
      const starText = window.KidsShell ? window.KidsShell.starString(stars) : "";
      $("status").textContent =
        players === 2
          ? `🎉 比赛结束！1号 ${game.scores[0]} 对 : 2号 ${game.scores[1]} 对！`
          : `🎉 全部配对完成！共用了 ${game.moves} 回合 ${starText}！换个知识卡组继续挑战吧！`;
    } else if (game.locked) {
      $("status").textContent =
        players === 2
          ? `这两张不是一对，记住它们的位置，马上轮到 ${game.turn === 0 ? "2号" : "1号"} 选手！`
          : "这两张不是一对，趁现在记住它们的位置！";
    } else {
      $("status").textContent =
        players === 2
          ? `👉 轮到【${game.turn === 0 ? "1号选手" : "2号选手"}】翻牌（翻对可继续翻）！`
          : "翻开两张卡片，找出互相配对的知识伙伴！";
    }
  }

  $("restart").onclick = () => {
    if (window.KidsAudio) window.KidsAudio.tap();
    start();
  };
  $("mode").onchange = () => {
    pairCount = Number($("mode").value);
    if (window.KidsAudio) window.KidsAudio.tap();
    start();
  };
  $("theme").onchange = () => {
    theme = $("theme").value;
    if (window.KidsAudio) window.KidsAudio.tap();
    start();
  };
  $("players").onchange = () => {
    players = Number($("players").value);
    if (window.KidsAudio) window.KidsAudio.tap();
    start();
  };

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle($("top-toolbar"));
  }
  start();
})();
