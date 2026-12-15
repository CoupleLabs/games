const { test } = require("node:test");
const assert = require("node:assert/strict");
const C = require("../game-core.js");
const L = require("../levels.js");
test("24 questions have unique choices following explicit period", () => {
  assert.equal(L.length, 24);
  for (const l of L) {
    assert(C.validate(l));
    let s = C.createGame(l);
    s = C.answer(
      s,
      l.options.find((v) => v !== l.answerId),
    );
    assert.equal(s.status, "playing");
    s = C.answer(s, l.answerId);
    assert.equal(s.status, "won");
    assert.equal(C.answer(s, l.answerId), s);
    assert.deepEqual(C.getHint(s), l.unit);
  }
});
test("unknown option is ignored", () => {
  const s = C.createGame(L[0]);
  assert.equal(C.answer(s, 100), s);
});

test("16 Grade 2-3 advanced pattern & matrix levels validate and award stars", () => {
  assert.equal(C.ADVANCED_LEVELS.length, 16);
  const ids = new Set();
  for (const l of C.ADVANCED_LEVELS) {
    assert.equal(ids.has(l.id), false);
    ids.add(l.id);
    assert.equal(C.validate(l), true, `invalid advanced level ${l.id}`);
    assert.ok(l.hint1 && l.hint2);
    let s = C.createGame(l);
    s = C.answer(s, l.answerId);
    assert.equal(s.status, "won");
    assert.equal(C.starsFor(s), 3);
  }
});
