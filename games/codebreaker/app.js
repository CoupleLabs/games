/* global CodebreakerCore */
(function () {
  const { COLORS, GEMS, createGame, submitGuess, deduceHint } = CodebreakerCore;

  const TIERS = {
    easy: {
      codeLength: 3,
      allowDuplicates: false,
      maxAttempts: 8,
      desc: "推理隐藏的 3 位【不重复】宝石密码（0–5）。● 表示位置和宝石都对，○ 表示有这颗宝石但位置不对。",
    },
    normal: {
      codeLength: 4,
      allowDuplicates: false,
      maxAttempts: 10,
      desc: "推理隐藏的 4 位【不重复】宝石密码（0–5）。综合每次反馈用排除法锁定答案！",
    },
    hard: {
      codeLength: 4,
      allowDuplicates: true,
      maxAttempts: 10,
      desc: "推理隐藏的 4 位宝石密码（0–5，【允许重复】同一颗宝石）。注意计算重复宝石的数量哦！",
    },
  };
  const progressKey = "mini-games:codebreaker:progress:v1";
  let wins = { easy: 0, normal: 0, hard: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(progressKey) || "{}");
    if (raw && typeof raw === "object") wins = { ...wins, ...raw };
  } catch {}

  const boardEl = document.getElementById("history");
  const statusEl = document.getElementById("status");
  const attemptsEl = document.getElementById("attempts");
  const pickerEl = document.getElementById("picker");
  const scratchpadEl = document.getElementById("scratchpad");
  const currentEl = document.getElementById("current");
  const backspaceEl = document.getElementById("backspace");
  const submitEl = document.getElementById("submit");
  const hintBtnEl = document.getElementById("hint-btn");
  const resetEl = document.getElementById("reset");
  const revealEl = document.getElementById("reveal");
  const ruleDescEl = document.getElementById("rule-desc");
  const coachMsgEl = document.getElementById("coach-msg");

  let tier = "easy";
  let game;
  let draft = [];
  let cursor = 0;
  let crossed = new Set();
  let celebrated = false;

  function gemLabel(v) {
    return GEMS?.[v] ? `${GEMS[v].icon}${v}` : v;
  }

  function reportProgress(creditSolve) {
    try {
      localStorage.setItem(progressKey, JSON.stringify(wins));
    } catch {}
    if (window.KidsShell) {
      const done = ["easy", "normal", "hard"].filter((k) => wins[k] > 0).length;
      window.KidsShell.reportProgress(
        "codebreaker",
        {
          completed: done,
          total: 3,
          stars: done * 3,
        },
        creditSolve,
      );
    }
  }

  function startNew() {
    const cfg = TIERS[tier];
    game = createGame({
      codeLength: cfg.codeLength,
      allowDuplicates: cfg.allowDuplicates,
      maxAttempts: cfg.maxAttempts,
    });
    draft = Array(cfg.codeLength).fill("");
    cursor = 0;
    crossed = new Set();
    celebrated = false;
    if (ruleDescEl) ruleDescEl.textContent = cfg.desc;
    if (coachMsgEl) {
      coachMsgEl.textContent =
        "💡 侦探技巧：如果某次猜测得到「● 0 / ○ 0」，说明那几颗宝石全都不在密码里，快在排除板上划掉它们！";
    }
    render();
  }

  function isDraftComplete() {
    return draft.length === game.codeLength && draft.every((v) => COLORS.includes(v));
  }

  function renderDraft() {
    currentEl.innerHTML = "";
    for (let i = 0; i < game.codeLength; i += 1) {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "peg draft" + (i === cursor ? " active-slot" : "");
      slot.dataset.value = draft[i] || "";
      slot.textContent = draft[i] !== "" ? gemLabel(draft[i]) : "_";
      slot.style.width = "54px";
      slot.addEventListener("click", () => {
        if (game.status !== "playing") return;
        if (cursor === i && draft[i] !== "") {
          draft[i] = "";
        } else {
          cursor = i;
        }
        if (window.KidsAudio) window.KidsAudio.tap();
        renderDraft();
      });
      currentEl.appendChild(slot);
    }
    submitEl.disabled = !isDraftComplete() || game.status !== "playing";
    if (backspaceEl) {
      backspaceEl.disabled =
        draft.every((v) => v === "") || game.status !== "playing";
    }
  }

  function renderPickers() {
    pickerEl.innerHTML = "";
    COLORS.forEach((value) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip" + (crossed.has(value) ? " crossed" : "");
      button.dataset.value = value;
      button.style.width = "54px";
      button.textContent = gemLabel(value);
      button.addEventListener("click", () => {
        if (game.status !== "playing") return;
        if (!game.allowDuplicates) {
          const dupIdx = draft.indexOf(value);
          if (dupIdx >= 0 && dupIdx !== cursor) {
            draft[dupIdx] = "";
          }
        }
        draft[cursor] = value;
        // Advance cursor to next empty slot or next index
        const nextEmpty = draft.findIndex((v, idx) => idx > cursor && v === "");
        const anyEmpty = draft.findIndex((v) => v === "");
        if (nextEmpty >= 0) cursor = nextEmpty;
        else if (anyEmpty >= 0) cursor = anyEmpty;
        else cursor = Math.min(game.codeLength - 1, cursor + 1);
        if (window.KidsAudio) window.KidsAudio.tap();
        renderDraft();
      });
      pickerEl.appendChild(button);
    });

    if (scratchpadEl) {
      scratchpadEl.innerHTML = "";
      COLORS.forEach((value) => {
        const b = document.createElement("button");
        b.type = "button";
        const isOut = crossed.has(value);
        b.className = "chip" + (isOut ? " crossed" : "");
        b.dataset.value = value;
        b.style.width = "54px";
        b.textContent = isOut ? `✕${value}` : gemLabel(value);
        b.addEventListener("click", () => {
          if (crossed.has(value)) crossed.delete(value);
          else crossed.add(value);
          if (window.KidsAudio) window.KidsAudio.tap();
          renderPickers();
        });
        scratchpadEl.appendChild(b);
      });
    }
  }

  function renderHistory() {
    boardEl.innerHTML = "";
    game.guesses
      .slice()
      .reverse()
      .forEach((entry, revIdx) => {
        const stepNum = game.guesses.length - revIdx;
        const row = document.createElement("div");
        row.className = "guess-row";

        const code = document.createElement("div");
        code.className = "guess-code";
        const numTag = document.createElement("span");
        numTag.className = "label";
        numTag.style.alignSelf = "center";
        numTag.textContent = `#${stepNum}`;
        code.appendChild(numTag);

        entry.guess.forEach((value) => {
          const peg = document.createElement("span");
          peg.className = "peg";
          peg.dataset.value = value;
          peg.style.width = "50px";
          peg.textContent = gemLabel(value);
          code.appendChild(peg);
        });

        const feedback = document.createElement("span");
        feedback.className = "feedback";
        feedback.textContent = `● 位置对 ${entry.feedback.exact} / ○ 宝石对 ${entry.feedback.present}`;

        row.append(code, feedback);
        boardEl.appendChild(row);
      });
  }

  function renderStatus() {
    attemptsEl.textContent = `${game.guesses.length}/${game.maxAttempts}`;
    revealEl.textContent =
      game.status === "playing"
        ? "*".repeat(game.codeLength)
        : game.secret.map(gemLabel).join(" ");
    if (game.status === "won") {
      statusEl.textContent = "破案成功 🎉";
    } else if (game.status === "lost") {
      statusEl.textContent = "次数用完";
    } else {
      statusEl.textContent = "推理中";
    }
  }

  function render() {
    renderDraft();
    renderPickers();
    renderHistory();
    renderStatus();
  }

  function doBackspace() {
    if (game.status !== "playing") return;
    if (draft[cursor] !== "") {
      draft[cursor] = "";
    } else if (cursor > 0) {
      cursor -= 1;
      draft[cursor] = "";
    }
    if (window.KidsAudio) window.KidsAudio.tap();
    renderDraft();
  }

  function doSubmit() {
    if (!isDraftComplete() || game.status !== "playing") return;
    game = submitGuess(game, draft);
    draft = Array(game.codeLength).fill("");
    cursor = 0;

    if (game.status === "won" && !celebrated) {
      celebrated = true;
      wins[tier] = (wins[tier] || 0) + 1;
      reportProgress(true);
      const tries = game.guesses.length;
      const stars = tries <= 4 ? 3 : tries <= 7 ? 2 : 1;
      if (coachMsgEl) {
        coachMsgEl.textContent = `🎉 大侦探破案成功！只用了 ${tries} 次推理就解开了密码 ${game.secret.map(gemLabel).join(" ")}！`;
      }
      if (window.KidsShell) {
        window.KidsShell.celebrate(
          "宝石密码破译成功！",
          `共推理 ${tries} 次`,
          stars,
        );
      }
    } else if (game.status === "lost") {
      if (window.KidsAudio) window.KidsAudio.bad();
      if (coachMsgEl) {
        coachMsgEl.textContent = `密码箱揭晓：${game.secret.map(gemLabel).join(" ")}。别灰心，善用排除板和「💡 侦探提示」再来一题！`;
      }
    } else {
      const last = game.guesses[game.guesses.length - 1];
      if (window.KidsAudio) window.KidsAudio.flip();
      if (coachMsgEl && last) {
        if (last.feedback.exact === 0 && last.feedback.present === 0) {
          coachMsgEl.textContent = "✨ 重大线索：刚才猜的几颗宝石全都不在答案里！快在排除板上把它们划掉 ✕ 吧！";
        } else {
          coachMsgEl.textContent = `记录 #${game.guesses.length}：${last.feedback.exact} 颗位置全对，${last.feedback.present} 颗放错位置。`;
        }
      }
    }
    render();
  }

  if (backspaceEl) backspaceEl.addEventListener("click", doBackspace);
  submitEl.addEventListener("click", doSubmit);
  resetEl.addEventListener("click", () => {
    if (window.KidsAudio) window.KidsAudio.tap();
    startNew();
  });

  if (hintBtnEl) {
    hintBtnEl.addEventListener("click", () => {
      if (game.status !== "playing") return;
      const h = deduceHint(game);
      if (!h) return;
      if (window.KidsAudio) window.KidsAudio.hint();
      if (Array.isArray(h.eliminated)) {
        h.eliminated.forEach((c) => crossed.add(c));
      }
      if (coachMsgEl) coachMsgEl.textContent = h.text;
      render();
    });
  }

  document.querySelectorAll("[data-tier]").forEach((btn) => {
    btn.addEventListener("click", () => {
      tier = btn.dataset.tier;
      document
        .querySelectorAll("[data-tier]")
        .forEach((b) => b.classList.toggle("active", b === btn));
      if (window.KidsAudio) window.KidsAudio.tap();
      startNew();
    });
  });

  window.addEventListener("keydown", (event) => {
    if (COLORS.includes(event.key) && game.status === "playing") {
      if (!game.allowDuplicates) {
        const dupIdx = draft.indexOf(event.key);
        if (dupIdx >= 0 && dupIdx !== cursor) draft[dupIdx] = "";
      }
      draft[cursor] = event.key;
      const anyEmpty = draft.findIndex((v) => v === "");
      if (anyEmpty >= 0) cursor = anyEmpty;
      else cursor = Math.min(game.codeLength - 1, cursor + 1);
      if (window.KidsAudio) window.KidsAudio.tap();
      renderDraft();
    } else if (event.key === "Backspace") {
      doBackspace();
    } else if (event.key === "Enter" && isDraftComplete()) {
      doSubmit();
    }
  });

  if (window.KidsShell) {
    window.KidsShell.mountSoundToggle(document.getElementById("actions-bar"));
  }
  reportProgress(false);
  startNew();
})();
