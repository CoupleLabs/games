const { test } = require("node:test");
const assert = require("node:assert/strict");
const { dailyPuzzle } = require("../game-core");
const levels = require("../levels");

test("daily puzzles use UTC, including on both sides of midnight", () => {
  const before = dailyPuzzle(new Date("2026-12-31T23:59:59Z"), levels.length);
  const after = dailyPuzzle(new Date("2027-01-01T00:00:00Z"), levels.length);
  assert.equal(before.date, "2026-12-31");
  assert.equal(after.index, (before.index + 1) % levels.length);
  assert.deepEqual(after, dailyPuzzle(new Date("2026-12-31T16:00:00-08:00"), levels.length));
});

test("rotation covers the full bank then repeats, including leap days", () => {
  const indices = Array.from({ length: levels.length + 1 }, (_, day) =>
    dailyPuzzle(new Date(Date.UTC(2028, 1, 25 + day)), levels.length).index);
  assert.equal(indices[0], indices.at(-1));
  assert.equal(new Set(indices).size, levels.length);
  assert.throws(() => dailyPuzzle(new Date(), 0), RangeError);
});
