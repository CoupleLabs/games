(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.MemoryCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  const THEMES = {
    animals: [
      ["🐰 小兔", "🐰 小兔"],
      ["🐱 小猫", "🐱 小猫"],
      ["🐦 小鸟", "🐦 小鸟"],
      ["🐟 小鱼", "🐟 小鱼"],
      ["🐻 小熊", "🐻 小熊"],
      ["🦌 小鹿", "🦌 小鹿"],
      ["🐼 熊猫", "🐼 熊猫"],
      ["🦊 小狐", "🦊 小狐"],
    ],
    english: [
      ["🍎 apple", "苹果"],
      ["🍌 banana", "香蕉"],
      ["🐱 cat", "小猫"],
      ["🐶 dog", "小狗"],
      ["🌞 sun", "太阳"],
      ["🌙 moon", "月亮"],
      ["📚 book", "书本"],
      ["🌳 tree", "大树"],
    ],
    math: [
      ["3 × 4", "12"],
      ["5 × 6", "30"],
      ["7 × 8", "56"],
      ["9 × 4", "36"],
      ["6 × 7", "42"],
      ["8 × 8", "64"],
      ["9 × 7", "63"],
      ["6 × 8", "48"],
    ],
    hanzi: [
      ["木 + 木", "林（树林）"],
      ["日 + 月", "明（明亮）"],
      ["人 + 木", "休（休息）"],
      ["女 + 子", "好（友好）"],
      ["田 + 力", "男（男生）"],
      ["小 + 大", "尖（笔尖）"],
      ["禾 + 火", "秋（秋天）"],
      ["鱼 + 羊", "鲜（新鲜）"],
    ],
  };

  function shuffle(values, randomFn) {
    const list = values.slice();
    for (let i = list.length - 1; i > 0; i -= 1) {
      const raw = Math.floor(randomFn() * (i + 1));
      const j = Math.max(0, Math.min(i, raw));
      const temp = list[i];
      list[i] = list[j];
      list[j] = temp;
    }
    return list;
  }

  function cloneCards(cards) {
    return cards.map((card) => ({ ...card }));
  }

  function createDeck(pairCount, randomFn, deckValues, theme) {
    if (Array.isArray(deckValues) && deckValues.length > 0) {
      return deckValues.map((value) =>
        typeof value === "object" && value !== null
          ? { value: value.value, face: value.face ?? value.value }
          : { value, face: value },
      );
    }

    const themePairs = theme && THEMES[theme] ? THEMES[theme] : null;
    const entries = [];
    for (let i = 0; i < pairCount; i += 1) {
      const value =
        String.fromCharCode(65 + (i % 26)) + String(Math.floor(i / 26) || "");
      if (themePairs && themePairs[i]) {
        entries.push(
          { value, face: themePairs[i][0] },
          { value, face: themePairs[i][1] },
        );
      } else {
        entries.push({ value, face: value }, { value, face: value });
      }
    }
    return shuffle(entries, randomFn);
  }

  function createGame(options) {
    const {
      pairCount = 8,
      randomFn = Math.random,
      deckValues = null,
      theme = null,
      players = 1,
    } = options || {};
    const playerCount = players === 2 ? 2 : 1;
    const deck = createDeck(pairCount, randomFn, deckValues, theme);

    const cards = deck.map((item, index) => ({
      id: index,
      value: item.value,
      face: item.face,
      state: "down",
    }));

    return {
      cards,
      theme: theme || "classic",
      players: playerCount,
      turn: 0,
      scores: playerCount === 2 ? [0, 0] : [0],
      status: "playing",
      moves: 0,
      matchedPairs: 0,
      openIndexes: [],
      locked: false,
      pairCount: Math.floor(cards.length / 2),
    };
  }

  function flipCard(game, index) {
    if (
      game.status !== "playing" ||
      game.locked ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= game.cards.length
    ) {
      return game;
    }

    const target = game.cards[index];
    if (target.state === "matched" || target.state === "up") {
      return game;
    }

    const cards = cloneCards(game.cards);
    const open = game.openIndexes.slice();

    cards[index].state = "up";
    open.push(index);

    if (open.length === 1) {
      return {
        ...game,
        cards,
        openIndexes: open,
      };
    }

    const [a, b] = open;
    const moves = game.moves + 1;

    if (cards[a].value === cards[b].value) {
      cards[a].state = "matched";
      cards[b].state = "matched";
      const matchedPairs = game.matchedPairs + 1;
      const scores = Array.isArray(game.scores) ? game.scores.slice() : [0];
      const turn = game.turn || 0;
      scores[turn] = (scores[turn] || 0) + 1;

      return {
        ...game,
        cards,
        moves,
        matchedPairs,
        scores,
        openIndexes: [],
        status: matchedPairs >= game.pairCount ? "won" : "playing",
      };
    }

    return {
      ...game,
      cards,
      moves,
      openIndexes: open,
      locked: true,
    };
  }

  function resolveTurn(game) {
    if (!game.locked || game.openIndexes.length !== 2) {
      return game;
    }

    const cards = cloneCards(game.cards);
    for (const idx of game.openIndexes) {
      if (cards[idx].state === "up") {
        cards[idx].state = "down";
      }
    }

    const nextTurn =
      game.players === 2 ? ((game.turn || 0) === 0 ? 1 : 0) : 0;

    return {
      ...game,
      cards,
      turn: nextTurn,
      openIndexes: [],
      locked: false,
    };
  }

  function calcStars(moves, pairCount) {
    if (moves <= Math.ceil(pairCount * 1.6)) return 3;
    if (moves <= Math.ceil(pairCount * 2.3)) return 2;
    return 1;
  }

  return {
    THEMES,
    createGame,
    flipCard,
    resolveTurn,
    calcStars,
  };
});
