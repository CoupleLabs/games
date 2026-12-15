const test = require("node:test");
const assert = require("node:assert/strict");
const {
  VIEW_H,
  LEFT_FACE,
  RIGHT_FACE,
  BALL_R,
  createGame,
  step,
  interceptY,
  predictPath,
} = require("../game-core.js");

function rngOf(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("left paddle hit near top gives steep upward angle and center hit gives 0", () => {
  const base = createGame({ mode: "ai", level: "easy", rng: rngOf(1) });
  const topHit = step(
    {
      ...base,
      phase: "play",
      ball: {
        x: LEFT_FACE + BALL_R + 0.5,
        y: base.left.y - base.left.h / 2 + 1,
        vx: -260,
        vy: 0,
        r: BALL_R,
      },
    },
    {},
    1 / 120,
    rngOf(2)
  );
  assert.ok(topHit.ball.vy < 0);
  assert.ok(topHit.lastAngle >= -55 && topHit.lastAngle <= -40, `angle=${topHit.lastAngle}`);

  const centerHit = step(
    {
      ...base,
      phase: "play",
      ball: {
        x: LEFT_FACE + BALL_R + 0.5,
        y: base.left.y,
        vx: -260,
        vy: 0,
        r: BALL_R,
      },
    },
    {},
    1 / 120,
    rngOf(3)
  );
  assert.equal(centerHit.lastAngle, 0);
});

test("top wall reflects downward velocity", () => {
  const base = createGame({ rng: rngOf(4) });
  const next = step(
    {
      ...base,
      phase: "play",
      ball: { x: 240, y: BALL_R + 0.5, vx: 100, vy: -240, r: BALL_R },
    },
    {},
    1 / 60,
    rngOf(5)
  );
  assert.ok(next.ball.vy > 0);
  assert.ok(next.ball.y >= BALL_R);
});

test("ball past left edge scores for right and reaches won at 7", () => {
  const base = createGame({ rng: rngOf(6) });
  const scored = step(
    {
      ...base,
      phase: "play",
      ball: { x: -BALL_R - 1, y: 150, vx: -260, vy: 0, r: BALL_R },
    },
    {},
    1 / 120,
    rngOf(7)
  );
  assert.equal(scored.scoreR, 1);
  assert.equal(scored.phase, "serve");

  const won = step(
    {
      ...base,
      phase: "play",
      scoreR: 6,
      ball: { x: -BALL_R - 1, y: 150, vx: -260, vy: 0, r: BALL_R },
    },
    {},
    1 / 120,
    rngOf(8)
  );
  assert.equal(won.scoreR, 7);
  assert.equal(won.phase, "won");
  assert.equal(won.winner, "right");
});

test("interceptY matches predictPath end y within 0.5 for no-bounce and one-bounce balls", () => {
  const straight = { x: 100, y: 150, vx: 260, vy: 40, r: BALL_R };
  const p0 = predictPath(straight, 1);
  assert.equal(p0.length, 2);
  assert.ok(Math.abs(interceptY(straight, RIGHT_FACE) - p0.at(-1).y) <= 0.5);

  const bounced = { x: 100, y: 150, vx: 200, vy: 200, r: BALL_R };
  const p1 = predictPath(bounced, 1);
  assert.equal(p1.length, 3);
  assert.ok(Math.abs(interceptY(bounced, RIGHT_FACE) - p1.at(-1).y) <= 0.5);
});

test("easy CPU is beatable by angled left play within 120s", () => {
  const rng = rngOf(2026);
  let state = createGame({ mode: "ai", level: "easy", rng });
  const dt = 1 / 120;
  for (let i = 0; i < 120 * 120 && state.scoreL < 1; i += 1) {
    const leftTarget = state.ball.y + (state.ball.y < 150 ? 22 : -22);
    state = step(state, { leftTarget }, dt, rng);
  }
  assert.ok(state.scoreL >= 1, `expected scoreL >= 1, got ${state.scoreL}`);
});

test("hard CPU returns a moderate ball without conceding", () => {
  const rng = rngOf(99);
  let state = {
    ...createGame({ mode: "ai", level: "hard", rng }),
    phase: "play",
    cpuAim: 0,
    ball: { x: 300, y: 150, vx: 260, vy: 120, r: BALL_R },
  };
  let flipped = false;
  for (let i = 0; i < 240; i += 1) {
    state = step(state, {}, 1 / 120, rng);
    if (state.ball.vx < 0) {
      flipped = true;
      break;
    }
    if (state.scoreL > 0) break;
  }
  assert.equal(flipped, true);
  assert.equal(state.scoreL, 0);
});

test("duo mode moves right paddle only from rightDir and disables CPU", () => {
  const base = {
    ...createGame({ mode: "duo", rng: rngOf(11) }),
    phase: "play",
    ball: { x: 350, y: 40, vx: 260, vy: 0, r: BALL_R },
  };
  const idle = step(base, { rightDir: 0 }, 0.1, rngOf(12));
  assert.equal(idle.right.y, base.right.y);

  const moved = step(base, { rightDir: -1 }, 0.1, rngOf(12));
  assert.ok(moved.right.y < base.right.y);
});

test("paddle positions clamp inside table height", () => {
  const base = createGame({ mode: "duo", rng: rngOf(13) });
  const top = step(base, { leftDir: -1, rightDir: -1 }, 5, rngOf(14));
  assert.equal(top.left.y, base.left.h / 2);
  assert.equal(top.right.y, base.right.h / 2);

  const bottom = step(base, { leftDir: 1, rightDir: 1 }, 5, rngOf(14));
  assert.equal(bottom.left.y, VIEW_H - base.left.h / 2);
  assert.equal(bottom.right.y, VIEW_H - base.right.h / 2);
});
