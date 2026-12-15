const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createEmptyBoard,
  createGame,
  isSolved,
  solveOptimal,
  getHint,
  toggleBoard,
  toggleCell,
} = require("../game-core.js");

test("toggleBoard flips selected cell and orthogonal neighbors", () => {
  const board = createEmptyBoard(3);
  const next = toggleBoard(board, 1, 1);

  assert.equal(next[1][1], true);
  assert.equal(next[0][1], true);
  assert.equal(next[2][1], true);
  assert.equal(next[1][0], true);
  assert.equal(next[1][2], true);
  assert.equal(next[0][0], false);
});

test("same toggle twice restores board", () => {
  const board = createEmptyBoard(3);
  const next = toggleBoard(toggleBoard(board, 1, 1), 1, 1);

  assert.deepEqual(next, board);
  assert.equal(isSolved(next), true);
});

test("toggleCell increments moves and wins when board clears", () => {
  const board = toggleBoard(createEmptyBoard(3), 1, 1);
  const game = createGame({ size: 3, board });
  const next = toggleCell(game, 1, 1);

  assert.equal(next.moves, 1);
  assert.equal(next.status, "won");
});

test("createGame never produces an already-solved board when scrambled", () => {
  const game = createGame({ size: 5, randomFn: () => 0, moves: 12 });
  assert.equal(isSolved(game.board), false);
  assert.equal(game.status, "playing");
});

test("GF(2) solveOptimal and getHint clear scrambled 3x3, 4x4, and 5x5 boards in minimum steps", () => {
  let seed = 17;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (const size of [3, 4, 5]) {
    let g = createGame({ size, randomFn: rand, moves: 6 });
    const sol = solveOptimal(g.board);
    assert(sol && sol.length > 0 && sol.length <= 6);
    let guard = 30;
    while (g.status === "playing" && guard-- > 0) {
      const h = getHint(g);
      assert(h);
      g = toggleCell(g, h.row, h.col);
    }
    assert.equal(g.status, "won");
  }
});
