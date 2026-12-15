(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.PongCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  const VIEW_W = 480;
  const VIEW_H = 300;
  const PADDLE_W = 8;
  const LEFT_FACE = 28;
  const RIGHT_FACE = 452;
  const BALL_R = 6;
  const WIN_SCORE = 7;
  const BASE_SPEED = 260;
  const MAX_SPEED = 460;
  const PLAYER_SPEED = 360;
  const TARGET_SPEED = 520;
  const MAX_ANGLE = 55;

  const LEVELS = {
    easy: { cpuSpeed: 150, trackFrom: 0.5, error: 24, paddleH: 64 },
    normal: { cpuSpeed: 220, trackFrom: 0.35, error: 12, paddleH: 56 },
    hard: { cpuSpeed: 300, trackFrom: 0, error: 4, paddleH: 52 },
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function normalizeLevel(value) {
    return Object.hasOwn(LEVELS, value) ? value : "easy";
  }

  function createGame(options = {}) {
    const mode = options.mode === "duo" ? "duo" : "ai";
    const level = normalizeLevel(options.level);
    const h = mode === "ai" ? LEVELS[level].paddleH : 56;
    const rng = typeof options.rng === "function" ? options.rng : Math.random;
    const cpuAim = mode === "ai" ? (rng() * 2 - 1) * LEVELS[level].error : 0;

    return {
      mode,
      level,
      left: { y: VIEW_H / 2, h },
      right: { y: VIEW_H / 2, h },
      ball: { x: VIEW_W / 2, y: VIEW_H / 2, vx: 0, vy: 0, r: BALL_R },
      speed: BASE_SPEED,
      scoreL: 0,
      scoreR: 0,
      phase: "serve",
      serveTimer: 0.6,
      serveDir: 1,
      winner: null,
      lastAngle: null,
      cpuAim,
      events: [],
    };
  }

  function interceptY(ball, x) {
    const r = Number.isFinite(ball.r) ? ball.r : BALL_R;
    if (!ball.vx) return ball.y;
    const t = (x - ball.x) / ball.vx;
    if (t <= 0) return ball.y;
    const rawY = ball.y + ball.vy * t;
    const span = VIEW_H - 2 * r;
    const period = 2 * span;
    const m = (((rawY - r) % period) + period) % period;
    return r + (m <= span ? m : period - m);
  }

  function predictPath(ball, maxBounces = 1) {
    const r = Number.isFinite(ball.r) ? ball.r : BALL_R;
    let x = ball.x;
    let y = ball.y;
    let vx = ball.vx;
    let vy = ball.vy;
    const points = [{ x, y }];
    if (!vx) return points;

    const targetX = vx < 0 ? LEFT_FACE : RIGHT_FACE;
    let bounces = 0;

    while (true) {
      const tFace = (targetX - x) / vx;
      if (tFace <= 0) break;

      if (vy === 0) {
        points.push({ x: targetX, y });
        break;
      }

      const wallY = vy > 0 ? VIEW_H - r : r;
      const tWall = (wallY - y) / vy;

      if (tWall > 0 && tWall < tFace) {
        x += vx * tWall;
        y = wallY;
        points.push({ x, y });
        if (bounces >= maxBounces) {
          break;
        }
        vy = -vy;
        bounces += 1;
      } else {
        points.push({ x: targetX, y: y + vy * tFace });
        break;
      }
    }

    return points;
  }

  function movePaddle(paddle, dir, target, maxSpeed, dt) {
    const half = paddle.h / 2;
    let y = paddle.y;
    if (Number.isFinite(target)) {
      const goal = clamp(target, half, VIEW_H - half);
      const diff = goal - y;
      const stepDist = TARGET_SPEED * dt;
      y = Math.abs(diff) <= stepDist ? goal : y + Math.sign(diff) * stepDist;
    } else if (dir) {
      y = clamp(y + dir * maxSpeed * dt, half, VIEW_H - half);
    }
    return { ...paddle, y: clamp(y, half, VIEW_H - half) };
  }

  function step(state, input = {}, dt = 1 / 120, rng = Math.random) {
    const fn = typeof rng === "function" ? rng : Math.random;
    const events = [];

    if (state.phase === "won") {
      return { ...state, events };
    }

    const left = movePaddle(state.left, input.leftDir || 0, input.leftTarget, PLAYER_SPEED, dt);
    const cfg = LEVELS[state.level] || LEVELS.easy;
    let right;

    if (state.mode === "duo") {
      right = movePaddle(state.right, input.rightDir || 0, input.rightTarget, PLAYER_SPEED, dt);
    } else {
      const halfR = state.right.h / 2;
      let target = VIEW_H / 2;
      if (state.ball.vx > 0 && state.ball.x > VIEW_W * cfg.trackFrom) {
        const aimY = state.level === "hard" ? interceptY(state.ball, RIGHT_FACE) : state.ball.y;
        target = aimY + state.cpuAim;
      }
      const diff = target - state.right.y;
      const maxStep = cfg.cpuSpeed * dt;
      const nextY =
        Math.abs(diff) <= maxStep ? target : state.right.y + Math.sign(diff) * maxStep;
      right = { ...state.right, y: clamp(nextY, halfR, VIEW_H - halfR) };
    }

    if (state.phase === "serve") {
      const serveTimer = state.serveTimer - dt;
      const ball = { x: VIEW_W / 2, y: VIEW_H / 2, vx: 0, vy: 0, r: state.ball.r };
      if (serveTimer <= 0) {
        const deg = fn() * 50 - 25;
        const rad = (deg * Math.PI) / 180;
        ball.vx = state.serveDir * state.speed * Math.cos(rad);
        ball.vy = state.speed * Math.sin(rad);
        return {
          ...state,
          left,
          right,
          ball,
          phase: "play",
          serveTimer: 0,
          events,
        };
      }
      return {
        ...state,
        left,
        right,
        ball,
        serveTimer,
        events,
      };
    }

    const ball = { ...state.ball };
    const r = ball.r;
    let speed = state.speed;
    let scoreL = state.scoreL;
    let scoreR = state.scoreR;
    let phase = state.phase;
    let serveTimer = state.serveTimer;
    let serveDir = state.serveDir;
    let winner = state.winner;
    let lastAngle = state.lastAngle;
    let cpuAim = state.cpuAim;

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // Top / bottom wall reflect
    if (ball.y - r < 0) {
      ball.y = r;
      ball.vy = Math.abs(ball.vy);
      events.push({ type: "wall" });
    } else if (ball.y + r > VIEW_H) {
      ball.y = VIEW_H - r;
      ball.vy = -Math.abs(ball.vy);
      events.push({ type: "wall" });
    }

    // Left paddle hit
    if (
      ball.vx < 0 &&
      ball.x - r <= LEFT_FACE &&
      ball.x - r >= LEFT_FACE - PADDLE_W - r &&
      Math.abs(ball.y - left.y) <= left.h / 2 + r
    ) {
      const offset = clamp((ball.y - left.y) / (left.h / 2), -1, 1);
      const deg = offset * MAX_ANGLE;
      const rad = (deg * Math.PI) / 180;
      speed = Math.min(speed * 1.04, MAX_SPEED);
      ball.vx = speed * Math.cos(rad);
      ball.vy = speed * Math.sin(rad);
      ball.x = LEFT_FACE + r;
      lastAngle = Math.round(deg);
      events.push({ type: "paddle", side: "left", angle: lastAngle });
      if (state.mode === "ai") {
        cpuAim = (fn() * 2 - 1) * cfg.error;
      }
    }

    // Right paddle hit
    if (
      ball.vx > 0 &&
      ball.x + r >= RIGHT_FACE &&
      ball.x + r <= RIGHT_FACE + PADDLE_W + r &&
      Math.abs(ball.y - right.y) <= right.h / 2 + r
    ) {
      const offset = clamp((ball.y - right.y) / (right.h / 2), -1, 1);
      const deg = offset * MAX_ANGLE;
      const rad = (deg * Math.PI) / 180;
      speed = Math.min(speed * 1.04, MAX_SPEED);
      ball.vx = -speed * Math.cos(rad);
      ball.vy = speed * Math.sin(rad);
      ball.x = RIGHT_FACE - r;
      lastAngle = Math.round(deg);
      events.push({ type: "paddle", side: "right", angle: lastAngle });
    }

    // Scoring
    if (ball.x + r < 0) {
      scoreR += 1;
      events.push({ type: "point", side: "right" });
      if (scoreR >= WIN_SCORE) {
        phase = "won";
        winner = "right";
        events.push({ type: "win", winner: "right" });
      } else {
        phase = "serve";
        serveTimer = 0.8;
        serveDir = -1;
        speed = BASE_SPEED;
        ball.x = VIEW_W / 2;
        ball.y = VIEW_H / 2;
        ball.vx = 0;
        ball.vy = 0;
      }
    } else if (ball.x - r > VIEW_W) {
      scoreL += 1;
      events.push({ type: "point", side: "left" });
      if (scoreL >= WIN_SCORE) {
        phase = "won";
        winner = "left";
        events.push({ type: "win", winner: "left" });
      } else {
        phase = "serve";
        serveTimer = 0.8;
        serveDir = 1;
        speed = BASE_SPEED;
        ball.x = VIEW_W / 2;
        ball.y = VIEW_H / 2;
        ball.vx = 0;
        ball.vy = 0;
      }
    }

    return {
      ...state,
      left,
      right,
      ball,
      speed,
      scoreL,
      scoreR,
      phase,
      serveTimer,
      serveDir,
      winner,
      lastAngle,
      cpuAim,
      events,
    };
  }

  return {
    VIEW_W,
    VIEW_H,
    PADDLE_W,
    LEFT_FACE,
    RIGHT_FACE,
    BALL_R,
    WIN_SCORE,
    BASE_SPEED,
    MAX_SPEED,
    PLAYER_SPEED,
    TARGET_SPEED,
    MAX_ANGLE,
    LEVELS,
    createGame,
    step,
    interceptY,
    predictPath,
  };
});
