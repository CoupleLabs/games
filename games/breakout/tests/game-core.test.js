const test = require("node:test");
const assert = require("node:assert/strict");
const {
  VIEW_W,
  VIEW_H,
  PADDLE_Y,
  BALL_R,
  LEVELS,
  matchesRule,
  explainMiss,
  buildBricks,
  createGame,
  step,
  starsFor,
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

test("matchesRule and explainMiss handle all rule kinds", () => {
  assert.equal(matchesRule({ kind: "all" }, 7), true);
  assert.equal(explainMiss({ kind: "all" }, 7), "");

  assert.equal(matchesRule({ kind: "even" }, 8), true);
  assert.equal(matchesRule({ kind: "even" }, 7), false);
  assert.match(explainMiss({ kind: "even" }, 7), /奇数/);

  assert.equal(matchesRule({ kind: "odd" }, 7), true);
  assert.equal(matchesRule({ kind: "odd" }, 8), false);
  assert.match(explainMiss({ kind: "odd" }, 8), /偶数/);

  assert.equal(matchesRule({ kind: "mult", n: 5 }, 15), true);
  assert.equal(matchesRule({ kind: "mult", n: 5 }, 12), false);
  assert.match(explainMiss({ kind: "mult", n: 5 }, 12), /余 2/);

  assert.equal(matchesRule({ kind: "gt", n: 50 }, 51), true);
  assert.equal(matchesRule({ kind: "gt", n: 50 }, 50), false);
  assert.match(explainMiss({ kind: "gt", n: 50 }, 50), /大于 50/);
});

test("buildBricks generates valid counts, ranges, and matching fractions for all levels", () => {
  for (const level of LEVELS) {
    for (let seed = 1; seed <= 5; seed += 1) {
      const bricks = buildBricks(level, rngOf(seed * 31 + level.id));
      assert.equal(bricks.length, level.rows * 8);
      let matched = 0;
      for (const b of bricks) {
        assert.ok(b.value >= level.range[0] && b.value <= level.range[1]);
        if (matchesRule(level.rule, b.value)) matched += 1;
      }
      if (level.rule.kind !== "all") {
        const frac = matched / bricks.length;
        assert.ok(frac >= 0.35 && frac <= 0.65, `level ${level.id} frac=${frac}`);
      }
    }
  }
});

test("serve phase keeps ball on paddle and launch starts upward play", () => {
  let state = createGame({ levelIndex: 0, rng: rngOf(1) });
  assert.equal(state.phase, "serve");
  state = step(state, { right: true }, 0.1);
  assert.equal(state.ball.x, state.paddle.x);
  assert.ok(state.paddle.x > VIEW_W / 2);

  state = step(state, { launch: true }, 1 / 120);
  assert.equal(state.phase, "play");
  assert.ok(state.ball.vy < 0);
});

test("paddle hit angle reflects off-center edge and center accurately", () => {
  const base = createGame({ levelIndex: 0, rng: rngOf(2) });
  const rightEdge = {
    ...base,
    phase: "play",
    ball: {
      x: base.paddle.x + base.paddle.w / 2 - 1,
      y: PADDLE_Y - BALL_R - 0.5,
      vx: 0,
      vy: 240,
      r: BALL_R,
    },
  };
  const afterEdge = step(rightEdge, {}, 1 / 120);
  assert.ok(afterEdge.ball.vx > 0);
  assert.ok(afterEdge.lastAngle >= 40 && afterEdge.lastAngle <= 60, `angle=${afterEdge.lastAngle}`);

  const center = {
    ...base,
    phase: "play",
    ball: {
      x: base.paddle.x,
      y: PADDLE_Y - BALL_R - 0.5,
      vx: 0,
      vy: 240,
      r: BALL_R,
    },
  };
  const afterCenter = step(center, {}, 1 / 120);
  assert.equal(afterCenter.lastAngle, 0);
  assert.ok(Math.abs(afterCenter.ball.vx) < 1);
});

test("left wall and top wall reflect the ball", () => {
  const base = createGame({ levelIndex: 0, rng: rngOf(3) });
  const leftHit = step(
    { ...base, phase: "play", ball: { x: BALL_R + 0.5, y: 200, vx: -200, vy: 0, r: BALL_R } },
    {},
    1 / 60
  );
  assert.ok(leftHit.ball.vx > 0);
  assert.ok(leftHit.ball.x >= BALL_R);

  const topHit = step(
    { ...base, phase: "play", ball: { x: 180, y: BALL_R + 0.5, vx: 0, vy: -200, r: BALL_R } },
    {},
    1 / 60
  );
  assert.ok(topHit.ball.vy > 0);
  assert.ok(topHit.ball.y >= BALL_R);
});

test("matching brick breaks for +10 while non-matching brick flashes and explains miss", () => {
  const customBricks = [
    { row: 0, x: 100, y: 100, w: 40, h: 20, value: 4, alive: true, flash: 0 },
    { row: 0, x: 200, y: 100, w: 40, h: 20, value: 5, alive: true, flash: 0 },
    { row: 0, x: 10, y: 100, w: 40, h: 20, value: 8, alive: true, flash: 0 },
  ];
  // Level index 1 = even numbers
  const base = createGame({ levelIndex: 1, bricks: customBricks });

  const hitMatch = step(
    { ...base, phase: "play", ball: { x: 120, y: 125, vx: 0, vy: -200, r: BALL_R } },
    {},
    1 / 60
  );
  assert.equal(hitMatch.bricks[0].alive, false);
  assert.equal(hitMatch.score, 10);

  const hitWrong = step(
    { ...base, phase: "play", ball: { x: 220, y: 125, vx: 0, vy: -200, r: BALL_R } },
    {},
    1 / 60
  );
  assert.equal(hitWrong.bricks[1].alive, true);
  assert.equal(hitWrong.wrongHits, 1);
  const wrongEv = hitWrong.events.find((e) => e.type === "wrong");
  assert.ok(wrongEv && wrongEv.text.length > 0);
});

test("wins when last matching brick breaks even if non-matching bricks remain alive", () => {
  const customBricks = [
    { row: 0, x: 100, y: 100, w: 40, h: 20, value: 6, alive: true, flash: 0 },
    { row: 0, x: 200, y: 100, w: 40, h: 20, value: 7, alive: true, flash: 0 },
  ];
  const base = createGame({ levelIndex: 1, bricks: customBricks });
  const won = step(
    { ...base, phase: "play", ball: { x: 120, y: 125, vx: 0, vy: -200, r: BALL_R } },
    {},
    1 / 60
  );
  assert.equal(won.phase, "won");
  assert.equal(won.bricks[1].alive, true);
  assert.equal(starsFor(won), 3);
});

test("ball below bottom decrements lives to serve and loses at 0 lives", () => {
  const base = createGame({ levelIndex: 0, rng: rngOf(4) });
  const lostOne = step(
    { ...base, phase: "play", lives: 3, ball: { x: 180, y: VIEW_H + BALL_R + 1, vx: 0, vy: 200, r: BALL_R } },
    {},
    1 / 60
  );
  assert.equal(lostOne.lives, 2);
  assert.equal(lostOne.phase, "serve");

  const lostAll = step(
    { ...base, phase: "play", lives: 1, ball: { x: 180, y: VIEW_H + BALL_R + 1, vx: 0, vy: 200, r: BALL_R } },
    {},
    1 / 60
  );
  assert.equal(lostAll.lives, 0);
  assert.equal(lostAll.phase, "lost");
});

test("targetX beyond edges clamps paddle inside viewport", () => {
  const base = createGame({ levelIndex: 0, rng: rngOf(5) });
  const leftClamped = step(base, { targetX: -500 }, 1 / 120);
  assert.equal(leftClamped.paddle.x, base.paddle.w / 2);

  const rightClamped = step(base, { targetX: 999 }, 1 / 120);
  assert.equal(rightClamped.paddle.x, VIEW_W - base.paddle.w / 2);
});
