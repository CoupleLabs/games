const test = require("node:test");
const assert = require("node:assert/strict");
const {
  LEVELS,
  createGame,
  dropDisc,
  legalColumns,
  unsafeColumns,
  chooseMove,
  hintFor,
} = require("../game-core.js");

function rngOf(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("createGame initializes empty 7x6 board", () => {
  const game = createGame();
  assert.equal(game.rows, 6);
  assert.equal(game.cols, 7);
  assert.equal(game.board.length, 6);
  assert.equal(game.board[0].length, 7);
  assert.equal(game.current, "R");
  assert.equal(game.status, "playing");
});

test("dropDisc places disc at bottom and switches turn", () => {
  const game = createGame();
  const next = dropDisc(game, 0);

  assert.equal(next.board[5][0], "R");
  assert.equal(next.current, "Y");
});

test("dropDisc stacks discs in same column", () => {
  let game = createGame();
  game = dropDisc(game, 0);
  game = dropDisc(game, 0);

  assert.equal(game.board[5][0], "R");
  assert.equal(game.board[4][0], "Y");
});

test("dropDisc detects horizontal win", () => {
  let game = createGame();
  game = dropDisc(game, 0); // R
  game = dropDisc(game, 0); // Y
  game = dropDisc(game, 1); // R
  game = dropDisc(game, 1); // Y
  game = dropDisc(game, 2); // R
  game = dropDisc(game, 2); // Y
  game = dropDisc(game, 3); // R wins

  assert.equal(game.status, "won");
  assert.equal(game.winner, "R");
  assert.deepEqual(game.winningCells, [
    [5, 0],
    [5, 1],
    [5, 2],
    [5, 3],
  ]);
});

test("dropDisc ignores full column", () => {
  let game = createGame();
  for (let i = 0; i < 6; i += 1) {
    game = dropDisc(game, 0);
  }
  const before = game;
  const next = dropDisc(game, 0);

  assert.deepEqual(next.board, before.board);
  assert.equal(next.current, before.current);
});

test("all AI levels take an immediate win", () => {
  let game = createGame();
  game = dropDisc(game, 0); // R
  game = dropDisc(game, 0); // Y
  game = dropDisc(game, 1); // R
  game = dropDisc(game, 1); // Y
  game = dropDisc(game, 2); // R
  game = dropDisc(game, 2); // Y
  // R can win at col 3
  for (const level of LEVELS) {
    assert.equal(chooseMove(game, level, rngOf(42)), 3);
  }
  const hint = hintFor(game);
  assert.equal(hint.col, 3);
  assert.equal(hint.kind, "win");
});

test("normal and hard block an immediate opponent threat", () => {
  const base = createGame();
  const board = base.board.map((row) => row.slice());
  board[5][0] = "R";
  board[5][1] = "R";
  board[5][2] = "R";
  board[4][0] = "Y";
  board[4][1] = "Y";
  const game = { ...base, board, current: "Y" };

  assert.equal(chooseMove(game, "normal", rngOf(1)), 3);
  assert.equal(chooseMove(game, "hard", rngOf(1)), 3);
  const hint = hintFor(game);
  assert.equal(hint.col, 3);
  assert.equal(hint.kind, "block");
});

test("normal and hard avoid ladder column that hands opponent an immediate win", () => {
  const base = createGame();
  const board = base.board.map((row) => row.slice());
  board[5] = ["Y", "R", "Y", null, null, "R", "Y"];
  board[4] = ["R", "R", "R", null, null, null, "Y"];
  const game = { ...base, board, current: "Y" };

  assert.equal(unsafeColumns(game).includes(3), true);
  assert.notEqual(chooseMove(game, "normal", rngOf(7)), 3);
  assert.notEqual(chooseMove(game, "hard", rngOf(7)), 3);
});

test("hard AI returns a legal column from empty board under 1500ms", () => {
  const game = createGame();
  const start = Date.now();
  const col = chooseMove(game, "hard", rngOf(9));
  const elapsed = Date.now() - start;
  assert.equal(legalColumns(game.board).includes(col), true);
  assert.ok(elapsed < 1500, `hard took ${elapsed}ms`);
});

test("easy AI always returns a legal column over 50 mid-game positions", () => {
  const rng = rngOf(2026);
  let checked = 0;
  let attempts = 0;
  while (checked < 50 && attempts < 200) {
    attempts += 1;
    let game = createGame();
    const plies = 2 + Math.floor(rng() * 14);
    for (let p = 0; p < plies && game.status === "playing"; p += 1) {
      const legal = legalColumns(game.board);
      game = dropDisc(game, legal[Math.floor(rng() * legal.length)]);
    }
    if (game.status !== "playing") continue;
    const col = chooseMove(game, "easy", rng);
    assert.equal(legalColumns(game.board).includes(col), true);
    checked += 1;
  }
  assert.equal(checked, 50);
});
