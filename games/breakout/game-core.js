(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./levels"));
  } else {
    root.BreakoutCore = factory(root.BreakoutLevels);
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function (BreakoutLevels) {
  "use strict";

  const LEVELS = BreakoutLevels.LEVELS;
  const VIEW_W = 360;
  const VIEW_H = 480;
  const PADDLE_Y = 440;
  const PADDLE_H = 10;
  const BALL_R = 6;
  const PADDLE_SPEED = 420;
  const MAX_ANGLE = 60;
  const COLS = 8;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function randInt(min, max, rng) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function pick(list, rng) {
    return list[Math.floor(rng() * list.length)];
  }

  function matchesRule(rule, value) {
    if (!rule || rule.kind === "all") return true;
    if (rule.kind === "even") return value % 2 === 0;
    if (rule.kind === "odd") return Math.abs(value % 2) === 1;
    if (rule.kind === "mult") return value % rule.n === 0;
    if (rule.kind === "gt") return value > rule.n;
    return true;
  }

  function explainMiss(rule, value) {
    if (!rule || rule.kind === "all") return "";
    if (rule.kind === "even") {
      return `${value} 是奇数（${value} ÷ 2 余 1），不能打碎`;
    }
    if (rule.kind === "odd") {
      return `${value} 是偶数（${value} ÷ 2 = ${value / 2}），不能打碎`;
    }
    if (rule.kind === "mult") {
      const n = rule.n;
      return `${value} ÷ ${n} = ${Math.floor(value / n)} 余 ${value % n}，不是 ${n} 的倍数`;
    }
    if (rule.kind === "gt") {
      return `${value} 没有大于 ${rule.n}`;
    }
    return "";
  }

  function buildBricks(level, rng = Math.random) {
    const fn = typeof rng === "function" ? rng : Math.random;
    const [min, max] = level.range;
    const margin = 12;
    const gap = 4;
    const w = (VIEW_W - margin * 2 - gap * (COLS - 1)) / COLS;
    const h = 20;
    const top = 56;
    const bricks = [];

    for (let row = 0; row < level.rows; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        bricks.push({
          row,
          x: margin + col * (w + gap),
          y: top + row * (h + gap),
          w,
          h,
          value: randInt(min, max, fn),
          alive: true,
          flash: 0,
        });
      }
    }

    if (level.rule && level.rule.kind !== "all") {
      const matchingVals = [];
      const nonMatchingVals = [];
      for (let v = min; v <= max; v += 1) {
        if (matchesRule(level.rule, v)) matchingVals.push(v);
        else nonMatchingVals.push(v);
      }

      if (matchingVals.length > 0 && nonMatchingVals.length > 0) {
        const minCount = Math.ceil(bricks.length * 0.35);
        const maxCount = Math.floor(bricks.length * 0.65);

        let matchIdx = [];
        let nonMatchIdx = [];
        for (let i = 0; i < bricks.length; i += 1) {
          if (matchesRule(level.rule, bricks[i].value)) matchIdx.push(i);
          else nonMatchIdx.push(i);
        }

        while (matchIdx.length < minCount && nonMatchIdx.length > 0) {
          const pickPos = Math.floor(fn() * nonMatchIdx.length);
          const idx = nonMatchIdx.splice(pickPos, 1)[0];
          bricks[idx].value = pick(matchingVals, fn);
          matchIdx.push(idx);
        }

        while (matchIdx.length > maxCount && matchIdx.length > 0) {
          const pickPos = Math.floor(fn() * matchIdx.length);
          const idx = matchIdx.splice(pickPos, 1)[0];
          bricks[idx].value = pick(nonMatchingVals, fn);
          nonMatchIdx.push(idx);
        }
      }
    }

    return bricks;
  }

  function createGame(options = {}) {
    const rawIdx = Number.isInteger(options.levelIndex) ? options.levelIndex : 0;
    const levelIndex = clamp(rawIdx, 0, LEVELS.length - 1);
    const level = LEVELS[levelIndex];
    const rng = typeof options.rng === "function" ? options.rng : Math.random;
    const bricks = Array.isArray(options.bricks)
      ? options.bricks.map((b) => ({ flash: 0, alive: true, ...b }))
      : buildBricks(level, rng);

    return {
      levelIndex,
      level,
      bricks,
      paddle: { x: VIEW_W / 2, w: level.paddleW, h: PADDLE_H },
      ball: { x: VIEW_W / 2, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0, r: BALL_R },
      speed: level.speed,
      phase: "serve",
      lives: 3,
      score: 0,
      wrongHits: 0,
      lastAngle: null,
      events: [],
    };
  }

  function hasRemainingTarget(bricks, rule) {
    for (let i = 0; i < bricks.length; i += 1) {
      if (bricks[i].alive && matchesRule(rule, bricks[i].value)) {
        return true;
      }
    }
    return false;
  }

  function step(state, input = {}, dt = 1 / 120) {
    const events = [];
    const bricks = state.bricks.map((b) =>
      b.flash > 0 ? { ...b, flash: Math.max(0, b.flash - dt) } : { ...b }
    );

    if (state.phase === "won" || state.phase === "lost") {
      return {
        ...state,
        bricks,
        events,
      };
    }

    const paddle = { ...state.paddle };
    const halfW = paddle.w / 2;
    if (Number.isFinite(input.targetX)) {
      paddle.x = clamp(input.targetX, halfW, VIEW_W - halfW);
    } else {
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      paddle.x = clamp(paddle.x + dir * PADDLE_SPEED * dt, halfW, VIEW_W - halfW);
    }

    const ball = { ...state.ball };
    const r = ball.r;

    if (state.phase === "serve") {
      ball.x = paddle.x;
      ball.y = PADDLE_Y - r - 1;
      if (input.launch) {
        const rad = (20 * Math.PI) / 180;
        ball.vx = state.speed * Math.sin(rad);
        ball.vy = -state.speed * Math.cos(rad);
        return {
          ...state,
          bricks,
          paddle,
          ball,
          phase: "play",
          events,
        };
      }
      return {
        ...state,
        bricks,
        paddle,
        ball,
        events,
      };
    }

    let phase = state.phase;
    let lives = state.lives;
    let score = state.score;
    let wrongHits = state.wrongHits;
    let lastAngle = state.lastAngle;

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Walls
    if (ball.x - r < 0) {
      ball.x = r;
      ball.vx = Math.abs(ball.vx);
    } else if (ball.x + r > VIEW_W) {
      ball.x = VIEW_W - r;
      ball.vx = -Math.abs(ball.vx);
    }
    if (ball.y - r < 0) {
      ball.y = r;
      ball.vy = Math.abs(ball.vy);
    }

    // Paddle hit
    if (
      ball.vy > 0 &&
      ball.y + r >= PADDLE_Y &&
      ball.y - r <= PADDLE_Y + PADDLE_H &&
      Math.abs(ball.x - paddle.x) <= halfW + r
    ) {
      const offset = clamp((ball.x - paddle.x) / halfW, -1, 1);
      const deg = offset * MAX_ANGLE;
      const rad = (deg * Math.PI) / 180;
      ball.vx = state.speed * Math.sin(rad);
      ball.vy = -state.speed * Math.cos(rad);
      ball.y = PADDLE_Y - r;
      lastAngle = Math.round(deg);
      events.push({ type: "paddle", angle: lastAngle });
    }

    // Brick hit (at most one per step)
    for (let i = 0; i < bricks.length; i += 1) {
      const b = bricks[i];
      if (!b.alive) continue;
      const cx = clamp(ball.x, b.x, b.x + b.w);
      const cy = clamp(ball.y, b.y, b.y + b.h);
      const dx = ball.x - cx;
      const dy = ball.y - cy;
      if (dx * dx + dy * dy < r * r) {
        if (Math.abs(dx) > Math.abs(dy)) {
          ball.vx = -ball.vx;
          ball.x = dx >= 0 ? b.x + b.w + r : b.x - r;
        } else {
          ball.vy = -ball.vy;
          ball.y = dy >= 0 ? b.y + b.h + r : b.y - r;
        }

        if (matchesRule(state.level.rule, b.value)) {
          b.alive = false;
          score += 10;
          events.push({ type: "break", value: b.value });
          if (!hasRemainingTarget(bricks, state.level.rule)) {
            phase = "won";
            events.push({ type: "win" });
          }
        } else {
          b.flash = 0.4;
          wrongHits += 1;
          events.push({
            type: "wrong",
            value: b.value,
            text: explainMiss(state.level.rule, b.value),
          });
        }
        break;
      }
    }

    // Bottom exit
    if (phase === "play" && ball.y - r > VIEW_H) {
      lives -= 1;
      events.push({ type: "lose" });
      if (lives <= 0) {
        lives = 0;
        phase = "lost";
      } else {
        phase = "serve";
        ball.x = paddle.x;
        ball.y = PADDLE_Y - r - 1;
        ball.vx = 0;
        ball.vy = 0;
      }
    }

    return {
      ...state,
      bricks,
      paddle,
      ball,
      phase,
      lives,
      score,
      wrongHits,
      lastAngle,
      events,
    };
  }

  function starsFor(state) {
    if (state.phase !== "won") return 0;
    if (state.lives === 3 && state.wrongHits <= 2) return 3;
    if (state.lives >= 2) return 2;
    return 1;
  }

  return {
    VIEW_W,
    VIEW_H,
    PADDLE_Y,
    PADDLE_H,
    BALL_R,
    PADDLE_SPEED,
    MAX_ANGLE,
    LEVELS,
    matchesRule,
    explainMiss,
    buildBricks,
    createGame,
    step,
    starsFor,
  };
});
