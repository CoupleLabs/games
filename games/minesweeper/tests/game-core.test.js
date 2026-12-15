const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createGame,
  revealCell,
  toggleFlag,
  chordCell,
  deduceHint,
} = require("../game-core.js");

function read(g, r, c) {
  return g.cells[r][c];
}

test("createGame places exact number of mines", () => {
  const game = createGame({ rows: 4, cols: 4, mines: 3, minePositions: [0, 5, 10] });
  const count = game.cells.flat().filter((cell) => cell.mine).length;
  assert.equal(count, 3);
  assert.equal(game.status, "playing");
});

test("toggleFlag marks and unmarks hidden cells", () => {
  const game = createGame({ rows: 3, cols: 3, mines: 1, minePositions: [0] });
  const flagged = toggleFlag(game, 0, 0);
  assert.equal(read(flagged, 0, 0).flagged, true);

  const unflagged = toggleFlag(flagged, 0, 0);
  assert.equal(read(unflagged, 0, 0).flagged, false);
});

test("revealCell on mine ends game", () => {
  const game = createGame({ rows: 3, cols: 3, mines: 1, minePositions: [0] });
  const next = revealCell(game, 0, 0);

  assert.equal(next.status, "lost");
  assert.equal(read(next, 0, 0).revealed, true);
});

test("revealCell expands zero-adjacent area", () => {
  const game = createGame({ rows: 3, cols: 3, mines: 1, minePositions: [8] });
  const next = revealCell(game, 0, 0);

  assert.equal(read(next, 0, 0).revealed, true);
  assert.equal(read(next, 0, 1).revealed, true);
  assert.equal(read(next, 1, 0).revealed, true);
});

test("game is won when all safe cells are revealed", () => {
  let game = createGame({ rows: 2, cols: 2, mines: 1, minePositions: [3] });
  game = revealCell(game, 0, 0);
  game = revealCell(game, 0, 1);
  game = revealCell(game, 1, 0);

  assert.equal(game.status, "won");
});

test("safeFirstClick guarantees first revealed cell and its 8 neighbors have no mines", () => {
  for (let seed = 0; seed < 10; seed += 1) {
    let s = seed + 1;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    const game = createGame({ rows: 9, cols: 9, mines: 10, randomFn: rand, safeFirstClick: true });
    assert.equal(game.pendingMines, true);
    const next = revealCell(game, 4, 4);
    assert.equal(next.pendingMines, false);
    assert.notEqual(next.status, "lost");
    assert.equal(read(next, 4, 4).mine, false);
    assert.equal(read(next, 4, 4).adjacent, 0);
    assert.equal(next.cells.flat().filter((cell) => cell.mine).length, 10);
  }
});

test("shields save once by auto-flagging, chordCell opens neighbors, and deduceHint finds mine and safe deductions", () => {
  let g = createGame({ rows: 3, cols: 3, mines: 1, shields: 1, minePositions: [0] });
  g = revealCell(g, 0, 0);
  assert.equal(g.status, "playing");
  assert.equal(g.shields, 0);
  assert.equal(read(g, 0, 0).flagged, true);

  g = revealCell(g, 0, 1);
  assert.equal(read(g, 0, 1).adjacent, 1);
  const hSafe = deduceHint(g);
  assert.equal(hSafe.kind, "safe");
  g = chordCell(g, 0, 1);
  assert.equal(read(g, 1, 1).revealed, true);

  let g2 = createGame({ rows: 2, cols: 2, mines: 1, minePositions: [3] });
  g2 = revealCell(g2, 0, 0);
  g2 = revealCell(g2, 0, 1);
  g2 = revealCell(g2, 1, 0);
  // Before winning, test single-hidden-mine deduction:
  let g3 = createGame({ rows: 3, cols: 3, mines: 3, minePositions: [1, 3, 4] });
  g3 = revealCell(g3, 0, 0);
  assert.equal(deduceHint(g3).kind, "mine");
});
