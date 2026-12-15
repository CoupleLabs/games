(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SimonCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";
  const COLORS = ["green", "red", "yellow", "blue"];
  // Musical scale index in KidsAudio.SCALE_HZ: Do (C4=0), Re (D4=1 -> E4=2), Mi/Sol (G4=3 -> C5=5)
  const NOTE_INDEX = {
    green: 0, // Do (C4)
    red: 2, // Mi (E4)
    yellow: 3, // Sol (G4)
    blue: 5, // High Do (C5)
  };

  function createGame(initial = {}) {
    const targetLength =
      Number.isInteger(initial.targetLength) && initial.targetLength >= 4
        ? initial.targetLength
        : 6;
    return {
      mode: initial.mode === "kids" ? "kids" : "classic",
      reverse: Boolean(initial.reverse),
      targetLength,
      sequence: Array.isArray(initial.sequence) ? initial.sequence.slice() : [],
      status: initial.status || "idle",
      round: Number.isInteger(initial.round) ? initial.round : 0,
      score: Number.isInteger(initial.score) ? initial.score : 0,
      inputIndex: Number.isInteger(initial.inputIndex) ? initial.inputIndex : 0,
    };
  }

  function pickColor(randomFn = Math.random) {
    const raw = Math.floor(randomFn() * COLORS.length);
    const index = Math.max(0, Math.min(COLORS.length - 1, raw));
    return COLORS[index];
  }

  function startRound(game, randomFn = Math.random) {
    if (!["idle", "round-complete"].includes(game.status)) {
      return game;
    }

    const sequence = game.sequence.concat(pickColor(randomFn));
    return {
      ...game,
      sequence,
      round: sequence.length,
      inputIndex: 0,
      status: "input",
    };
  }

  function inputColor(game, color) {
    if (game.status !== "input" || !COLORS.includes(color)) {
      return game;
    }

    const targetIdx = game.reverse
      ? game.sequence.length - 1 - game.inputIndex
      : game.inputIndex;
    const expected = game.sequence[targetIdx];
    if (color !== expected) {
      return {
        ...game,
        status: game.mode === "kids" ? "retry" : "game-over",
      };
    }

    const nextIndex = game.inputIndex + 1;
    const goalLen = game.targetLength || 6;
    if (nextIndex >= game.sequence.length) {
      return {
        ...game,
        inputIndex: 0,
        score: game.sequence.length,
        status:
          game.mode === "kids" && game.sequence.length >= goalLen
            ? "won"
            : "round-complete",
      };
    }

    return {
      ...game,
      inputIndex: nextIndex,
    };
  }

  function replayRound(game) {
    if (game.mode !== "kids" || !["input", "retry"].includes(game.status))
      return game;
    return { ...game, inputIndex: 0, status: "input" };
  }

  return {
    replayRound,
    COLORS,
    NOTE_INDEX,
    createGame,
    startRound,
    inputColor,
  };
});
