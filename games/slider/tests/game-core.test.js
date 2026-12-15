const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createGame,
  createWarmupGame,
  move,
  slideLine,
  getHint,
  undo,
  restart,
  neighbors,
} = require("../game-core");

for (const size of [3, 4]) {
  test(size + "x" + size + " shuffles are complete, unsolved and have solvable parity", () => {
    const goal = Array.from({ length: size * size }, (_, i) => (i + 1) % (size * size));
    let seed = 42;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 100; i++) {
      const { board } = createGame(size, i === 0 ? () => 0 : rand);
      assert.notDeepEqual(board, goal);
      assert.deepEqual([...board].sort(), [...goal].sort());
      const tiles = board.filter(Boolean);
      const inversions = tiles.reduce((n, tile, j) =>
        n + tiles.slice(j + 1).filter((v) => v < tile).length, 0);
      const row = size - Math.floor(board.indexOf(0) / size);
      assert.equal(size % 2 ? inversions % 2 : (inversions + row) % 2, size % 2 ? 0 : 1);
    }
  });

  test(size + "x" + size + " legal moves, undo, restart and win lock", () => {
    const board = Array.from({ length: size * size }, (_, i) => i + 1);
    board.splice(-2, 2, 0, board.length - 1);
    const initial = { ...createGame(size), board, initial: board };
    assert.equal(undo(initial), initial);
    const first = move(initial, board.length - 3);
    assert.equal(first.moves, 1);
    assert.equal(undo(first), initial);
    assert.deepEqual(restart(move(first, board.length - 2)), initial);
    const won = move(initial, board.length - 1);
    assert.equal(won.won, true);
    assert.equal(won.moves, 1);
    assert.equal(move(won, board.length - 2), won);
    assert.equal(undo(won), initial);
    assert.equal(initial.board.at(-2), 0);
  });
}

test("no row wrapping, jumping or invalid dimensions", () => {
  assert.throws(() => createGame(5), RangeError);
  assert.deepEqual(neighbors(3, 3), [0, 4, 6]);
  const state = { ...createGame(), board: [1, 2, 3, 0, 4, 6, 7, 5, 8] };
  for (const index of [-1, 2, 3, 5, 8, 10]) assert.equal(move(state, index), state);
});

test("slideLine pushes multi-tile row/column segment and getHint solves 3x3 warmup", () => {
  const state = { ...createGame(3), board: [1, 2, 3, 0, 4, 6, 7, 5, 8], won: false, moves: 0 };
  const slid = slideLine(state, 5);
  assert.deepEqual(slid.board, [1, 2, 3, 4, 6, 0, 7, 5, 8]);
  assert.equal(slid.moves, 2);

  let w = createWarmupGame(5, () => 0.3);
  let guard = 20;
  while (!w.won && guard-- > 0) {
    const h = getHint(w);
    assert(h);
    w = move(w, h.index);
  }
  assert.equal(w.won, true);
});
