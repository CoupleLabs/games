const test = require("node:test");
const assert = require("node:assert/strict");
const { WIN_SCORE, createGame, movePlayer, stepGame } = require("../game-core.js");

test("movePlayer clamps to board", () => {
  let game = createGame({ playerY: 0 });
  game = movePlayer(game, -20);
  assert.equal(game.playerY, 0);

  game = movePlayer(game, 99);
  assert.equal(game.playerY, game.height - game.paddleHeight);
});

test("stepGame bounces from player paddle", () => {
  const game = createGame({
    playerY: 5,
    ball: { x: 2, y: 6, dx: -1, dy: 0 },
  });
  const next = stepGame(game);

  assert.equal(next.ball.dx, 1);
});

test("stepGame scores for cpu when ball exits left", () => {
  const game = createGame({
    ball: { x: 0, y: 0, dx: -1, dy: 0 },
  });
  const next = stepGame(game);

  assert.equal(next.cpuScore, 1);
});

test("game ends when player reaches win score", () => {
  const game = createGame({
    playerScore: WIN_SCORE - 1,
    ball: { x: 27, y: 0, dx: 1, dy: 0 },
  });
  const next = stepGame(game);

  assert.equal(next.playerScore, WIN_SCORE);
  assert.equal(next.status, "won");
});

test("easy difficulty is beatable using a simple player tracking strategy", () => {
  let game = createGame({ difficulty: "easy" });
  let scored = false;
  for (let i = 0; i < 100000; i += 1) {
    // Aim with top/bottom edge alternation to angle returns past slower CPU
    const edgeOffset = Math.floor(i / 40) % 2 === 0 ? 0 : game.paddleHeight - 1;
    const target = game.ball.y - edgeOffset;
    const delta = target > game.playerY ? 1 : target < game.playerY ? -1 : 0;
    if (delta) game = movePlayer(game, delta);
    game = stepGame(game);
    if (game.playerScore > 0) {
      scored = true;
      break;
    }
    if (game.status !== "playing") {
      game = createGame({ difficulty: "easy", tick: i });
    }
  }
  assert.equal(scored, true);
});
