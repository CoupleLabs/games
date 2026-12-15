const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createGame,
  move,
  undo,
  strategyCoach,
  hasAvailableMoves,
  isWinningBoard,
} = require("../game-core.js");

function makeGame(board, score = 0) {
  return { board, score, won: false, over: false };
}

test("createGame starts with exactly two tiles", () => {
  const game = createGame(() => 0);
  const nonZero = game.board.flat().filter((n) => n !== 0);
  assert.equal(nonZero.length, 2);
});

test("move left merges once per pair and updates score", () => {
  const game = makeGame([
    [2, 2, 2, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ]);

  const next = move(game, "left", () => 0.9999);
  assert.deepEqual(next.board[0], [4, 2, 0, 0]);
  assert.equal(next.score, 4);
  assert.deepEqual(next.merges, [4]);
});

test("move without board change does not spawn new tile", () => {
  const board = [
    [2, 4, 8, 16],
    [32, 64, 128, 256],
    [512, 1024, 2, 4],
    [8, 16, 32, 64],
  ];
  const game = makeGame(board, 0);
  const next = move(game, "left", () => 0.75);

  assert.deepEqual(next.board, board);
  assert.equal(next.score, 0);
});

test("hasAvailableMoves detects when game is blocked", () => {
  const blocked = [
    [2, 4, 8, 16],
    [32, 64, 128, 256],
    [512, 1024, 2, 4],
    [8, 16, 32, 64],
  ];

  const playable = [
    [2, 4, 8, 16],
    [32, 64, 128, 256],
    [512, 1024, 2, 2],
    [8, 16, 32, 64],
  ];

  assert.equal(hasAvailableMoves(blocked), false);
  assert.equal(hasAvailableMoves(playable), true);
});

test("isWinningBoard detects 2048 tile", () => {
  assert.equal(
    isWinningBoard([
      [2, 4, 8, 16],
      [32, 64, 128, 256],
      [512, 1024, 2048, 4],
      [8, 16, 32, 64],
    ]),
    true,
  );
});

test("3x undo restores previous board and decrements undoLeft, and strategyCoach checks corner lock", () => {
  let g = createGame(() => 0);
  const initialBoard = g.board.map((r) => r.slice());
  g = move(g, "down", () => 0.5);
  assert.equal(g.moved, true);
  const restored = undo(g);
  assert.deepEqual(restored.board, initialBoard);
  assert.equal(restored.undoLeft, 2);
  assert(strategyCoach([[64, 4, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]).includes("64"));
  assert(strategyCoach([[2, 64, 2, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]).includes("离开角落"));
});
