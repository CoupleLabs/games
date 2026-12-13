const test = require("node:test");
const assert = require("node:assert/strict");
const { createGame, play, undo } = require("../game-core");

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
