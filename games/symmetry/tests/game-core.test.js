const { test } = require("node:test");
const assert = require("node:assert/strict");
const C = require("../game-core.js");
const L = require("../levels.js");
test("18 targets mirror exactly and allow painting to completion", () => {
  assert.equal(L.length, 18);
  for (const l of L) {
    let s = C.createGame(l);
    for (let i = 0; i < s.cells.length; i++) {
      assert.equal(C.mirror(l, C.mirror(l, i)), i);
      assert.equal(l.target[i], l.target[C.mirror(l, i)]);
      s = C.paintCell(s, i, l.target[i]);
    }
    assert.equal(C.checkAnswer(s).status, "won");
    assert.equal(C.undo(s).status, "playing");
  }
});
test("read-only side, blank errors and undo", () => {
  let s = C.createGame(L[0]);
  assert.equal(C.paintCell(s, 0, 2), s);
  const i = s.cells.findIndex((v, i) => !s.level.readonly.includes(i));
  let n = C.paintCell(s, i, 3);
  assert.equal(C.checkAnswer(n).status, "playing");
  assert.deepEqual(C.undo(n), s);
  assert.equal(C.getHint(s).source, C.mirror(s.level, C.getHint(s).index));
});
test("8 extra quad and rot180 symmetry levels validate and solve cleanly", () => {
  assert.equal(C.EXTRA_LEVELS.length, 8);
  for (const l of C.EXTRA_LEVELS) {
    let s = C.createGame(l);
    const h = C.getHint(s);
    assert(h, l.id);
    assert(l.readonly.includes(h.source), `${l.id} hint source is readonly`);
    for (let i = 0; i < s.cells.length; i++) {
      assert.equal(l.target[i], l.target[C.mirror(l, i)]);
      s = C.paintCell(s, i, l.target[i]);
    }
    assert.equal(C.checkAnswer(s).status, "won", l.id);
  }
});
