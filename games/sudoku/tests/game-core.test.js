const { test } = require("node:test");
const assert = require("node:assert/strict");
const C = require("../game-core.js");
const L = require("../levels.js");
test("all 24 puzzles have one solution and can be solved by single deductions", () => {
  assert.equal(L.length, 24);
  for (const l of L) {
    assert.equal(C.countSolutions(l.givens), 1);
    let s = C.createGame(l),
      guard = 16;
    while (s.status !== "won" && guard--) {
      const h = C.getHint(s);
      assert(h?.value);
      s = C.setCell(s, h.index, h.value);
    }
    assert.equal(s.status, "won");
    assert.deepEqual(s.cells, l.solution);
    assert.equal(C.undo(s).status, "playing");
  }
});
test("givens protected, conflicts never win, invalid and same values ignored", () => {
  let s = C.createGame(L[0]);
  const fixed = s.cells.findIndex(Boolean),
    empty = s.cells.indexOf(0);
  assert.equal(C.setCell(s, fixed, 4), s);
  assert.equal(C.setCell(s, 17, 2), s);
  s = C.setCell(
    s,
    empty,
    s.cells.find((v, i) => Math.floor(i / 4) === Math.floor(empty / 4) && v),
  );
  assert(C.conflicts(s.cells).length);
  assert.equal(s.status, "playing");
  assert.equal(C.getHint(s).index, empty);
  assert.deepEqual(C.undo(s).cells, L[0].givens);
});
test("solver detects impossible and ambiguous boards", () => {
  assert.equal(C.countSolutions(Array(16).fill(0)), 2);
  assert.equal(C.countSolutions([1, 1, ...Array(14).fill(0)]), 0);
});

test("6x6 (12 levels) and 9x9 (8 levels) have unique single-deduction solutions and support pencil notes", () => {
  assert.equal(C.SIX_LEVELS.length, 12);
  assert.equal(C.NINE_LEVELS.length, 8);
  for (const l of [...C.SIX_LEVELS, ...C.NINE_LEVELS]) {
    assert.equal(C.countSolutions(l.givens), 1, `non-unique ${l.id}`);
    let s = C.createGame(l);
    let guard = l.givens.length + 2;
    while (s.status !== "won" && guard--) {
      const h = C.getHint(s);
      assert.ok(h && h.value, `stuck on ${l.id}`);
      s = C.setCell(s, h.index, h.value);
    }
    assert.equal(s.status, "won");
    assert.deepEqual(s.cells, l.solution);
  }

  // Pencil notes toggle and auto-clear on setCell
  let g6 = C.createGame(C.SIX_LEVELS[0]);
  const emptyIdx = g6.cells.indexOf(0);
  g6 = C.toggleNote(g6, emptyIdx, 3);
  g6 = C.toggleNote(g6, emptyIdx, 5);
  assert.deepEqual(g6.notes[emptyIdx], [3, 5]);
  g6 = C.toggleNote(g6, emptyIdx, 3);
  assert.deepEqual(g6.notes[emptyIdx], [5]);
  g6 = C.setCell(g6, emptyIdx, g6.level.solution[emptyIdx]);
  assert.deepEqual(g6.notes[emptyIdx], []);
});
