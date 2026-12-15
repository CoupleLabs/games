const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createGame,
  makeMove,
  nextToVanish,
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

test("createGame initializes empty board and X turn", () => {
  const game = createGame();
  assert.equal(game.board.length, 9);
  assert.equal(game.current, "X");
  assert.equal(game.status, "playing");
  assert.equal(game.winner, null);
});

test("makeMove places mark and switches turn", () => {
  const game = createGame();
  const next = makeMove(game, 0);

  assert.equal(next.board[0], "X");
  assert.equal(next.current, "O");
  assert.equal(next.status, "playing");
});

test("makeMove ignores occupied cells", () => {
  const game = createGame();
  const first = makeMove(game, 0);
  const next = makeMove(first, 0);

  assert.deepEqual(next.board, first.board);
  assert.equal(next.current, first.current);
});

test("makeMove detects winner", () => {
  let game = createGame();
  game = makeMove(game, 0); // X
  game = makeMove(game, 3); // O
  game = makeMove(game, 1); // X
  game = makeMove(game, 4); // O
  game = makeMove(game, 2); // X wins

  assert.equal(game.status, "won");
  assert.equal(game.winner, "X");
  assert.deepEqual(game.winningLine, [0, 1, 2]);
});

test("makeMove detects draw", () => {
  let game = createGame();
  const sequence = [0, 1, 2, 4, 3, 5, 7, 6, 8];
  for (const move of sequence) {
    game = makeMove(game, move);
  }

  assert.equal(game.status, "draw");
  assert.equal(game.winner, null);
});

test("hard AI as O never loses against any X sequence in classic mode", () => {
  function explore(game) {
    if (game.status !== "playing") {
      assert.notEqual(game.winner, "X");
      return;
    }
    if (game.current === "X") {
      for (let i = 0; i < 9; i += 1) {
        if (game.board[i] === null) {
          explore(makeMove(game, i));
        }
      }
    } else {
      const aiMove = chooseMove(game, "hard");
      assert.notEqual(aiMove, null);
      explore(makeMove(game, aiMove));
    }
  }
  explore(createGame());
});

test("vanish mode removes oldest mark on 4th placement and predicts nextToVanish", () => {
  let game = createGame({ variant: "vanish" });
  game = makeMove(game, 0); // X: [0]
  game = makeMove(game, 4); // O: [4]
  game = makeMove(game, 8); // X: [0, 8]
  game = makeMove(game, 2); // O: [4, 2]
  game = makeMove(game, 6); // X: [0, 8, 6]
  game = makeMove(game, 3); // O: [4, 2, 3]

  assert.equal(nextToVanish(game), 0);
  game = makeMove(game, 5); // X's 4th mark removes 0
  assert.equal(game.board[0], null);
  assert.equal(game.removed, 0);
  assert.equal(game.status, "playing");
  assert.deepEqual(game.moves.X, [8, 6, 5]);
});

test("vanish mode never reports a draw over 200 random seeded moves", () => {
  const rng = rngOf(12345);
  let game = createGame({ variant: "vanish" });
  for (let step = 0; step < 200; step += 1) {
    if (game.status !== "playing") {
      assert.notEqual(game.status, "draw");
      game = createGame({ variant: "vanish" });
    }
    const empties = [];
    for (let i = 0; i < 9; i += 1) {
      if (game.board[i] === null) empties.push(i);
    }
    const pick = empties[Math.floor(rng() * empties.length)];
    game = makeMove(game, pick);
    assert.notEqual(game.status, "draw");
  }
});

test("normal AI blocks immediate threat and easy AI returns legal moves", () => {
  let game = createGame();
  game = makeMove(game, 0); // X
  game = makeMove(game, 4); // O
  game = makeMove(game, 1); // X threatens 2
  assert.equal(chooseMove(game, "normal", rngOf(1)), 2);

  const easyMove = chooseMove(game, "easy", rngOf(99));
  assert.equal(game.board[easyMove], null);
});

test("hintFor detects fork in classic mode", () => {
  let game = createGame();
  game = makeMove(game, 0); // X
  game = makeMove(game, 1); // O
  game = makeMove(game, 5); // X
  game = makeMove(game, 6); // O
  const hint = hintFor(game);
  assert.equal(hint.kind, "fork");
  assert.equal(hint.index, 4);
});
