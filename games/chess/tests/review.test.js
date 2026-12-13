const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../game-core");
globalThis.Chess = require("../vendor/chess.min").Chess;

test("reviewing a game never changes the live board or its history", () => {
  const moves = ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "O-O"];
  const game = core.createGameFromSetup(moves);
  const before = game.fen();
  const start = core.reviewPosition(game, 0);
  assert.equal(start.fen(), core.createEngine().fen());
  const mid = core.reviewPosition(game, 3);
  assert.deepEqual(mid.history(), moves.slice(0, 3));
  mid.move("d6");
  const end = core.reviewPosition(game, moves.length);
  assert.notEqual(end, game);
  assert.equal(end.fen(), before);
  assert.equal(game.fen(), before);
  assert.deepEqual(game.history(), moves);
  assert.deepEqual(core.getLastMoveSquareSet(end), new Set(["e1", "g1"]));
});

test("replay retains threefold repetition and checkmate", () => {
  const game = core.createGameFromSetup(["Nf3", "Nf6", "Ng1", "Ng8", "Nf3", "Nf6", "Ng1", "Ng8"]);
  assert.ok(!core.isDraw(core.reviewPosition(game, 7)));
  assert.ok(core.isDraw(core.reviewPosition(game, 8)));
  const mate = core.createGameFromSetup(["f3", "e5", "g4", "Qh4#"]);
  assert.ok(core.isCheckmate(core.reviewPosition(mate, 4)));
  assert.ok(!core.isCheckmate(core.reviewPosition(mate, 3)));
});

test("rejects invalid ply numbers without affecting en passant", () => {
  const game = core.createGameFromSetup(["e4", "a6", "e5", "d5", "exd6"]);
  const before = game.fen();
  for (const ply of [-1, 1.2, 6]) assert.throws(() => core.reviewPosition(game, ply), RangeError);
  assert.equal(core.reviewPosition(game, 5).fen(), before);
  assert.equal(game.fen(), before);
});
