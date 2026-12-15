(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.CodebreakerCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";
  const COLORS = ["0", "1", "2", "3", "4", "5"];
  const GEMS = {
    0: { icon: "🟢", name: "0·绿宝" },
    1: { icon: "🔵", name: "1·蓝宝" },
    2: { icon: "🟡", name: "2·黄宝" },
    3: { icon: "🩷", name: "3·粉宝" },
    4: { icon: "🟣", name: "4·紫宝" },
    5: { icon: "🔴", name: "5·红宝" },
  };
  const CODE_LENGTH = 4;
  const MAX_ATTEMPTS = 10;

  function makeSecret(
    randomFn = Math.random,
    codeLength = CODE_LENGTH,
    allowDuplicates = true,
  ) {
    if (!allowDuplicates) {
      const pool = COLORS.slice();
      const out = [];
      for (let i = 0; i < codeLength && pool.length; i++) {
        const raw = Math.floor(randomFn() * pool.length);
        const idx = Math.max(0, Math.min(pool.length - 1, raw));
        out.push(pool[idx]);
        pool.splice(idx, 1);
      }
      return out;
    }
    return Array.from({ length: codeLength }, () => {
      const index = Math.floor(randomFn() * COLORS.length);
      return COLORS[Math.max(0, Math.min(COLORS.length - 1, index))];
    });
  }

  function createGame(options = {}) {
    const codeLength = Array.isArray(options.secret)
      ? options.secret.length
      : Number.isInteger(options.codeLength) &&
          (options.codeLength === 3 || options.codeLength === 4)
        ? options.codeLength
        : CODE_LENGTH;
    const allowDuplicates =
      options.allowDuplicates !== undefined
        ? Boolean(options.allowDuplicates)
        : true;
    const maxAttempts = Number.isInteger(options.maxAttempts)
      ? options.maxAttempts
      : MAX_ATTEMPTS;
    const secret = Array.isArray(options.secret)
      ? options.secret.slice(0, codeLength).map(String)
      : makeSecret(options.randomFn, codeLength, allowDuplicates);
    return {
      secret,
      codeLength,
      allowDuplicates,
      guesses: [],
      status: "playing",
      maxAttempts,
    };
  }

  function scoreGuess(secret, guess) {
    const len = secret.length;
    const secretRemainder = [];
    const guessRemainder = [];
    let exact = 0;

    for (let i = 0; i < len; i += 1) {
      if (String(guess[i]) === String(secret[i])) {
        exact += 1;
      } else {
        secretRemainder.push(String(secret[i]));
        guessRemainder.push(String(guess[i]));
      }
    }

    const counts = new Map();
    secretRemainder.forEach((value) =>
      counts.set(value, (counts.get(value) || 0) + 1),
    );

    let present = 0;
    guessRemainder.forEach((value) => {
      const count = counts.get(value) || 0;
      if (count > 0) {
        present += 1;
        counts.set(value, count - 1);
      }
    });

    return { exact, present };
  }

  function isValidGuess(guess, expectedLen = CODE_LENGTH) {
    return (
      Array.isArray(guess) &&
      guess.length === expectedLen &&
      guess.every((value) => COLORS.includes(String(value)))
    );
  }

  function submitGuess(game, guess) {
    const len = game.codeLength || game.secret.length || CODE_LENGTH;
    if (game.status !== "playing" || !isValidGuess(guess, len)) {
      return game;
    }

    const normalizedGuess = guess.map(String);
    const feedback = scoreGuess(game.secret, normalizedGuess);
    const guesses = [...game.guesses, { guess: normalizedGuess, feedback }];
    let status = "playing";

    if (feedback.exact === len) {
      status = "won";
    } else if (guesses.length >= game.maxAttempts) {
      status = "lost";
    }

    return {
      ...game,
      guesses,
      status,
    };
  }

  function consistentSecrets(game) {
    const len = game.codeLength || game.secret.length || CODE_LENGTH;
    const allowDup =
      game.allowDuplicates !== undefined ? Boolean(game.allowDuplicates) : true;
    const out = [];
    const cur = [];
    function dfs() {
      if (cur.length === len) {
        const ok = game.guesses.every(({ guess, feedback }) => {
          const f = scoreGuess(cur, guess);
          return f.exact === feedback.exact && f.present === feedback.present;
        });
        if (ok) out.push(cur.slice());
        return;
      }
      for (const c of COLORS) {
        if (!allowDup && cur.includes(c)) continue;
        cur.push(c);
        dfs();
        cur.pop();
      }
    }
    dfs();
    return out;
  }

  function deduceHint(game) {
    if (!game || game.status !== "playing") return null;
    const len = game.codeLength || game.secret.length || CODE_LENGTH;
    if (!game.guesses.length) {
      const sample = COLORS.slice(0, len).join(" - ");
      return {
        eliminated: [],
        fixedSlot: null,
        remainingCount: null,
        text: `💡 侦探第一步：先试一组全不相同的宝石（比如 ${sample}），一次就能排查 ${len} 种颜色！`,
      };
    }

    const candidates = consistentSecrets(game);
    const count = candidates.length;
    const eliminated = COLORS.filter(
      (c) => !candidates.some((sec) => sec.includes(c)),
    );
    let fixedSlot = null;
    for (let pos = 0; pos < len; pos++) {
      const firstVal = candidates[0]?.[pos];
      if (firstVal !== undefined && candidates.every((sec) => sec[pos] === firstVal)) {
        // Check if player hasn't trivially locked all positions yet
        fixedSlot = { index: pos, value: firstVal };
        break;
      }
    }

    if (count === 1) {
      return {
        eliminated,
        fixedSlot,
        remainingCount: 1,
        text: `🎯 线索已经唯一锁定答案啦！第 1 个位置一定是 ${GEMS[candidates[0][0]].icon}${candidates[0][0]}，顺着每条记录核对就能一次猜中！`,
      };
    }
    if (fixedSlot) {
      return {
        eliminated,
        fixedSlot,
        remainingCount: count,
        text: `💡 综合所有记录，只剩 ${count} 种可能：其中第 ${fixedSlot.index + 1} 个位置一定是「${GEMS[fixedSlot.value].icon} ${fixedSlot.value}」！`,
      };
    }
    if (eliminated.length) {
      const labels = eliminated.map((c) => `${GEMS[c].icon}${c}`).join("、");
      return {
        eliminated,
        fixedSlot: null,
        remainingCount: count,
        text: `💡 排除法发现：${labels} 绝不会出现在密码里（可在排除板上划掉 ✕），目前还剩 ${count} 种可能密码！`,
      };
    }
    return {
      eliminated: [],
      fixedSlot: null,
      remainingCount: count,
      text: `💡 目前还有 ${count} 种可能密码。试试还没猜过的宝石颜色，先把不存在的颜色排除掉！`,
    };
  }

  return {
    COLORS,
    GEMS,
    CODE_LENGTH,
    MAX_ATTEMPTS,
    createGame,
    makeSecret,
    scoreGuess,
    submitGuess,
    consistentSecrets,
    deduceHint,
  };
});
