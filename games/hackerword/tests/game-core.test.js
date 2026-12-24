const test = require("node:test");
const assert = require("node:assert/strict");
const {
  BANK,
  KET_BANK,
  LEVELS,
  WORDS,
  createGame,
  scoreGuess,
  submitGuess,
  keyStates,
} = require("../game-core.js");

test("scoreGuess marks hits before traces", () => {
  assert.deepEqual(scoreGuess("array", "allay"), ["hit", "miss", "miss", "hit", "hit"]);
});

test("submitGuess accepts case-insensitive valid guesses", () => {
  const game = createGame({ secret: "trace" });
  const next = submitGuess(game, "TRACE");

  assert.equal(next.status, "won");
  assert.equal(next.guesses[0].word, "trace");
});

test("submitGuess rejects wrong length guesses", () => {
  const game = createGame({ secret: "trace" });
  const next = submitGuess(game, "traces");

  assert.equal(next, game);
});

test("submitGuess loses after max attempts", () => {
  let game = createGame({ secret: "trace" });
  for (let i = 0; i < game.maxAttempts; i += 1) {
    game = submitGuess(game, "array");
  }

  assert.equal(game.status, "lost");
});

test("BANK has >= 20 unique lowercase entries per level with valid lengths and metadata", () => {
  const seen = new Set();
  for (const lv of LEVELS) {
    const list = BANK[lv];
    assert.ok(list.length >= 20, `level ${lv} has ${list.length}`);
    for (const entry of list) {
      assert.match(entry.word, /^[a-z]+$/);
      assert.equal(entry.word.length, lv);
      assert.equal(seen.has(entry.word), false, `duplicate ${entry.word}`);
      seen.add(entry.word);
      assert.ok(entry.zh.length > 0);
      assert.ok(entry.emoji.length > 0);
    }
  }
  assert.equal(WORDS.length, 24);
  assert.ok(WORDS.every((w) => w.length === 5));
});

test("createGame supports level 3 and attaches entry metadata", () => {
  const game = createGame({ level: 3, randomFn: () => 0 });
  assert.equal(game.length, 3);
  assert.equal(game.secret, "cat");
  assert.equal(game.entry.zh, "猫");
});

test("keyStates prioritizes hit over trace over miss", () => {
  let game = createGame({ secret: "apple" });
  game = submitGuess(game, "plane");
  assert.equal(keyStates(game).p, "trace");
  assert.equal(keyStates(game).n, "miss");
  game = submitGuess(game, "apple");
  const states = keyStates(game);
  assert.equal(states.p, "hit");
  assert.equal(states.n, "miss");
});

test("KET_BANK has 20 unique 6-letter lowercase entries and createGame supports level ket", () => {
  assert.equal(KET_BANK.length, 20);
  assert.equal(BANK.ket, KET_BANK);
  const seen = new Set();
  for (const entry of KET_BANK) {
    assert.match(entry.word, /^[a-z]{6}$/);
    assert.equal(seen.has(entry.word), false, `duplicate ket word ${entry.word}`);
    seen.add(entry.word);
    assert.ok(entry.zh.length > 0 && entry.emoji.length > 0);
  }
  const game = createGame({ level: "ket", randomFn: () => 0 });
  assert.equal(game.length, 6);
  assert.equal(game.secret, "museum");
  assert.equal(game.entry.zh, "博物馆");
});
