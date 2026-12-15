const test = require("node:test");
const assert = require("node:assert/strict");
const { LEVELS, createGame, play, undo, threats, chooseMove } = require("../game-core");

function rngOf(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

for (const size of [9, 13, 15]) {
  test(size + " board checks both diagonals, horizontal and vertical at the edges", () => {
    for (const [start, step] of [[0, 1], [size - 1, size], [0, size + 1], [size - 1, size - 1]]) {
      let game = createGame(size);
      for (let i = 0; i < 4; i++) {
        game = play(game, start + i * step);
        game = play(game, size * (size - 1) + i);
      }
      const won = play(game, start + 4 * step);
      assert.equal(won.over, true);
      assert.equal(won.line.length, 5);
      assert.equal(play(won, size), won);
      assert.deepEqual(undo(won), game);
    }
  });
}

test("invalid and occupied points are inert, rows never wrap", () => {
  assert.throws(() => createGame(10), RangeError);
  const game = [6, 50, 7, 51, 8, 52, 9, 53, 10].reduce(play, createGame());
  assert.equal(game.over, false);
  for (const n of [-1, 0.5, 6, 81]) assert.equal(play(game, n), game);
});

test("white can join a six in the middle", () => {
  const game = [29, 0, 31, 1, 39, 2, 47, 4, 55, 5, 18, 3].reduce(play, createGame());
  assert.equal(game.line.length, 6);
  assert.equal(game.board[game.line[0]], -1);
});

test("full board without a line is a draw and can be undone", () => {
  const ids = Array.from({ length: 81 }, (_, i) => i);
  const black = ids.filter((i) => (i % 9 + 2 * Math.floor(i / 9)) % 4 < 2);
  const white = ids.filter((i) => !black.includes(i));
  let game = createGame();
  for (let i = 0; i < 81; i++) {
    assert.ok(!game.over);
    game = play(game, i % 2 ? white.shift() : black.shift());
  }
  assert.ok(game.over);
  assert.deepEqual(game.line, []);
  assert.equal(undo(game).turn, 1);
});

test("15x15 all AI levels complete an immediate five", () => {
  const size = 15;
  const idx = (r, c) => r * size + c;
  let game = createGame(size);
  // Black at (7,5),(7,6),(7,7),(7,8), White elsewhere
  const seq = [idx(7, 5), idx(0, 0), idx(7, 6), idx(0, 1), idx(7, 7), idx(0, 2), idx(7, 8), idx(0, 3)];
  for (const m of seq) game = play(game, m);
  for (const level of LEVELS) {
    const move = chooseMove(game, level, rngOf(7));
    assert.ok(move === idx(7, 4) || move === idx(7, 9), `expected winning end, got ${move}`);
  }
});

test("15x15 normal and hard block opponent four with one blocked end", () => {
  const size = 15;
  const idx = (r, c) => r * size + c;
  let game = createGame(size);
  // White blocks (7,4), Black has (7,5)-(7,8), White to move must play (7,9)
  const seq = [idx(7, 5), idx(7, 4), idx(7, 6), idx(0, 0), idx(7, 7), idx(0, 1), idx(7, 8)];
  for (const m of seq) game = play(game, m);
  assert.equal(chooseMove(game, "normal", rngOf(1)), idx(7, 9));
  assert.equal(chooseMove(game, "hard", rngOf(1)), idx(7, 9));
  assert.ok(threats(game.board, size, 1).win.includes(idx(7, 9)));
});

test("15x15 normal and hard block opponent open three at either end", () => {
  const size = 15;
  const idx = (r, c) => r * size + c;
  let game = createGame(size);
  // Black has open three at (7,6),(7,7),(7,8); White scattered at corners
  const seq = [idx(7, 6), idx(0, 0), idx(7, 7), idx(0, 14), idx(7, 8)];
  for (const m of seq) game = play(game, m);
  const ends = [idx(7, 5), idx(7, 9)];
  assert.ok(ends.includes(chooseMove(game, "normal", rngOf(2))));
  assert.ok(ends.includes(chooseMove(game, "hard", rngOf(2))));
});

test("15x15 empty board plays center", () => {
  const game = createGame(15);
  assert.equal(chooseMove(game, "normal", rngOf(3)), 7 * 15 + 7);
});

test("15x15 hard AI on mid-game runs under 500ms and returns empty cell", () => {
  const size = 15;
  const rng = rngOf(9001);
  let game = createGame(size);
  for (let i = 0; i < 20 && !game.over; i += 1) {
    const r = 3 + Math.floor(rng() * 9);
    const c = 3 + Math.floor(rng() * 9);
    const idx = r * size + c;
    if (game.board[idx] === 0) {
      game = play(game, idx);
    }
  }
  const start = Date.now();
  const move = chooseMove(game, "hard", rng);
  const elapsed = Date.now() - start;
  assert.equal(game.board[move], 0);
  assert.ok(elapsed < 500, `hard took ${elapsed}ms`);
});
