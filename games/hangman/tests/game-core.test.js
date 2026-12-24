const test = require("node:test");
const assert = require("node:assert/strict");
const {
  CATEGORIES,
  BANK,
  filterByLevel,
  createGame,
  useClue,
  guessLetter,
} = require("../game-core.js");

test("createGame picks a word and initializes hidden mask", () => {
  const game = createGame({ words: ["CODE"], randomFn: () => 0 });
  assert.equal(game.word, "CODE");
  assert.equal(game.mask, "____");
  assert.equal(game.status, "playing");
  assert.equal(game.remaining, 6);
});

test("guessLetter reveals all matching letters", () => {
  let game = createGame({ words: ["APPLE"], randomFn: () => 0 });
  game = guessLetter(game, "P");

  assert.equal(game.mask, "_PP__");
  assert.equal(game.remaining, 6);
  assert.equal(game.guesses.has("P"), true);
});

test("guessLetter decrements remaining for wrong guess", () => {
  let game = createGame({ words: ["APPLE"], randomFn: () => 0 });
  game = guessLetter(game, "Z");

  assert.equal(game.remaining, 5);
  assert.equal(game.mask, "_____");
});

test("guessLetter wins when all letters guessed", () => {
  let game = createGame({ words: ["HI"], randomFn: () => 0 });
  game = guessLetter(game, "H");
  game = guessLetter(game, "I");

  assert.equal(game.status, "won");
  assert.equal(game.mask, "HI");
});

test("guessLetter loses when remaining reaches zero", () => {
  let game = createGame({ words: ["A"], randomFn: () => 0, maxWrong: 2 });
  game = guessLetter(game, "B");
  game = guessLetter(game, "C");

  assert.equal(game.status, "lost");
  assert.equal(game.remaining, 0);
});

test("BANK has >= 80 unique uppercase elementary entries with valid metadata", () => {
  assert.ok(BANK.length >= 80, `expected >= 80, got ${BANK.length}`);
  const seen = new Set();
  for (const entry of BANK) {
    assert.match(entry.word, /^[A-Z]+$/);
    assert.equal(seen.has(entry.word), false, `duplicate word ${entry.word}`);
    seen.add(entry.word);
    assert.ok(entry.zh.length > 0);
    assert.ok(entry.emoji.length > 0);
    assert.ok(Object.hasOwn(CATEGORIES, entry.category));
  }
});

test("filterByLevel filters easy (3-4) and hard (>=5) pools with >= 15 entries each", () => {
  const easy = filterByLevel(BANK, "easy");
  assert.ok(easy.length >= 15);
  assert.ok(easy.every((e) => e.word.length >= 3 && e.word.length <= 4));

  const hard = filterByLevel(BANK, "hard");
  assert.ok(hard.length >= 15);
  assert.ok(hard.every((e) => e.word.length >= 5));

  const ket = filterByLevel(BANK, "ket");
  assert.equal(ket.length, 20);
  assert.ok(ket.every((e) => e.category === "ket" && e.word.length >= 5));
});

test("revealFirst reveals the first letter in initial mask", () => {
  const game = createGame({ words: ["APPLE"], randomFn: () => 0, revealFirst: true });
  assert.equal(game.mask, "A____");
  assert.equal(game.guesses.has("A"), true);
});

test("useClue decrements remaining once, is idempotent, and refuses at remaining 1", () => {
  let game = createGame({ words: ["APPLE"], randomFn: () => 0, maxWrong: 3, clueShown: false });
  assert.equal(game.clueShown, false);
  const after = useClue(game);
  assert.equal(after.clueShown, true);
  assert.equal(after.remaining, 2);
  assert.equal(useClue(after), after);

  const low = createGame({ words: ["APPLE"], randomFn: () => 0, maxWrong: 1, clueShown: false });
  assert.equal(useClue(low), low);
});

test("object entries preserve entry metadata in createGame", () => {
  const game = createGame({
    words: [{ word: "PANDA", zh: "熊猫", emoji: "🐼", category: "animals" }],
    randomFn: () => 0,
  });
  assert.equal(game.word, "PANDA");
  assert.equal(game.entry.zh, "熊猫");
});
