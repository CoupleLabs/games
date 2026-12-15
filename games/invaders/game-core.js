(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.InvadersCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  const VIEW_W = 360;
  const VIEW_H = 480;
  const SHIP_Y = 440;
  const SHIP_W = 40;
  const DANGER_Y = 400;
  const UFO_R = 22;
  const SHOT_SPEED = 520;
  const SHIP_SPEED = 260;
  const TARGET_SPEED = 320;
  const WAVES = 10;
  const WRONG_DROP = 24;

  const LEVELS = [
    { id: 1, name: "20 以内加法", kind: "add20", ufoCount: 4, sway: 34, fall: 8 },
    { id: 2, name: "20 以内减法", kind: "sub20", ufoCount: 4, sway: 36, fall: 8 },
    { id: 3, name: "100 以内加减", kind: "addsub100", ufoCount: 4, sway: 38, fall: 9 },
    { id: 4, name: "乘法口诀 2～5", kind: "mul25", ufoCount: 4, sway: 40, fall: 9 },
    { id: 5, name: "乘法口诀 6～9", kind: "mul69", ufoCount: 5, sway: 42, fall: 10 },
    { id: 6, name: "口诀除法", kind: "div", ufoCount: 5, sway: 44, fall: 10 },
    { id: 7, name: "混合挑战", kind: "mix", ufoCount: 5, sway: 46, fall: 11 },
  ];

  const MIX_KINDS = ["add20", "sub20", "addsub100", "mul25", "mul69", "div"];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function randInt(min, max, rng) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function shuffle(arr, rng) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function makeQuestion(kind, rng = Math.random) {
    const fn = typeof rng === "function" ? rng : Math.random;
    const k = kind === "mix" ? MIX_KINDS[Math.floor(fn() * MIX_KINDS.length)] : kind;

    if (k === "add20") {
      const a = randInt(1, 10, fn);
      const b = randInt(1, 20 - a, fn);
      return { text: `${a} + ${b} = ?`, answer: a + b };
    }
    if (k === "sub20") {
      const a = randInt(5, 20, fn);
      const b = randInt(1, a, fn);
      return { text: `${a} − ${b} = ?`, answer: a - b };
    }
    if (k === "addsub100") {
      if (fn() < 0.5) {
        const a = randInt(10, 89, fn);
        const b = randInt(1, 99 - a, fn);
        return { text: `${a} + ${b} = ?`, answer: a + b };
      }
      const a = randInt(20, 99, fn);
      const b = randInt(1, a - 1, fn);
      return { text: `${a} − ${b} = ?`, answer: a - b };
    }
    if (k === "mul25") {
      const a = randInt(2, 5, fn);
      const b = randInt(1, 9, fn);
      return { text: `${a} × ${b} = ?`, answer: a * b };
    }
    if (k === "mul69") {
      const a = randInt(6, 9, fn);
      const b = randInt(2, 9, fn);
      return { text: `${a} × ${b} = ?`, answer: a * b };
    }
    if (k === "div") {
      const b = randInt(2, 9, fn);
      const q = randInt(1, 9, fn);
      return { text: `${b * q} ÷ ${b} = ?`, answer: q };
    }
    return makeQuestion("add20", fn);
  }

  function makeChoices(answer, count, rng = Math.random) {
    const fn = typeof rng === "function" ? rng : Math.random;
    const deltas = [-1, 1, -2, 2, -3, 3, -10, 10];
    const pool = [];
    const seen = new Set([answer]);
    for (const d of deltas) {
      const v = answer + d;
      if (v >= 0 && !seen.has(v)) {
        seen.add(v);
        pool.push(v);
      }
    }
    const picked = shuffle(pool, fn).slice(0, Math.max(0, count - 1));
    let extra = 4;
    while (picked.length < count - 1) {
      const v = answer + extra;
      if (!seen.has(v)) {
        seen.add(v);
        picked.push(v);
      }
      extra += 1;
    }
    return shuffle([answer, ...picked], fn);
  }

  function spawnWave(level, rng) {
    const question = makeQuestion(level.kind, rng);
    const choices = makeChoices(question.answer, level.ufoCount, rng);
    const ufos = choices.map((value, i) => ({
      x: (VIEW_W / (level.ufoCount + 1)) * (i + 1),
      y: 70,
      value,
      alive: true,
    }));
    return { question, ufos };
  }

  function createGame(options = {}) {
    const rawIdx = Number.isInteger(options.levelIndex) ? options.levelIndex : 0;
    const levelIndex = clamp(rawIdx, 0, LEVELS.length - 1);
    const level = LEVELS[levelIndex];
    const rng = typeof options.rng === "function" ? options.rng : Math.random;
    const { question, ufos } = spawnWave(level, rng);

    return {
      levelIndex,
      level,
      ship: { x: VIEW_W / 2, w: SHIP_W },
      shots: [],
      cooldown: 0,
      ufos,
      dir: 1,
      question,
      wave: 1,
      correct: 0,
      streak: 0,
      lives: 3,
      score: 0,
      phase: "play",
      betweenTimer: 0,
      lastWrong: null,
      events: [],
    };
  }

  function step(state, input = {}, dt = 1 / 120, rng = Math.random) {
    const fn = typeof rng === "function" ? rng : Math.random;
    const events = [];

    if (state.phase === "won" || state.phase === "lost") {
      return { ...state, events };
    }

    const ship = { ...state.ship };
    const halfW = ship.w / 2;
    if (Number.isFinite(input.targetX)) {
      const goal = clamp(input.targetX, halfW, VIEW_W - halfW);
      const diff = goal - ship.x;
      const maxMove = TARGET_SPEED * dt;
      ship.x = Math.abs(diff) <= maxMove ? goal : ship.x + Math.sign(diff) * maxMove;
    } else {
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      ship.x = clamp(ship.x + moveDir * SHIP_SPEED * dt, halfW, VIEW_W - halfW);
    }

    if (state.phase === "between") {
      const betweenTimer = state.betweenTimer - dt;
      if (betweenTimer <= 0) {
        const nextWave = spawnWave(state.level, fn);
        return {
          ...state,
          ship,
          shots: [],
          cooldown: Math.max(0, state.cooldown - dt),
          ufos: nextWave.ufos,
          question: nextWave.question,
          dir: 1,
          phase: "play",
          betweenTimer: 0,
          events,
        };
      }
      return {
        ...state,
        ship,
        cooldown: Math.max(0, state.cooldown - dt),
        betweenTimer,
        events,
      };
    }

    let cooldown = Math.max(0, state.cooldown - dt);
    let shots = state.shots.map((s) => ({ ...s }));
    let ufos = state.ufos.map((u) => ({ ...u }));
    let dir = state.dir;
    let wave = state.wave;
    let correct = state.correct;
    let streak = state.streak;
    let lives = state.lives;
    let score = state.score;
    let phase = state.phase;
    let betweenTimer = state.betweenTimer;
    let lastWrong = state.lastWrong;

    if (input.fire && cooldown <= 0 && shots.length < 2) {
      shots.push({ x: ship.x, y: SHIP_Y - 14 });
      cooldown = 0.3;
      events.push({ type: "fire" });
    }

    shots = shots
      .map((s) => ({ x: s.x, y: s.y - SHOT_SPEED * dt }))
      .filter((s) => s.y >= -10);

    // Move alive UFOs
    let hitEdge = false;
    for (let i = 0; i < ufos.length; i += 1) {
      const u = ufos[i];
      if (!u.alive) continue;
      u.x += dir * state.level.sway * dt;
      u.y += state.level.fall * dt;
      if (u.x - UFO_R < 6 || u.x + UFO_R > VIEW_W - 6) {
        hitEdge = true;
      }
    }
    if (hitEdge) {
      dir = -dir;
      for (let i = 0; i < ufos.length; i += 1) {
        if (!ufos[i].alive) continue;
        ufos[i].x = clamp(ufos[i].x, 6 + UFO_R, VIEW_W - 6 - UFO_R);
      }
    }

    function endWave() {
      if (wave >= WAVES) {
        phase = "won";
        events.push({ type: "win" });
      } else {
        wave += 1;
        phase = "between";
        betweenTimer = 0.9;
        ufos = [];
        shots = [];
      }
    }

    // Shot vs UFO collisions
    let waveEnded = false;
    const survivingShots = [];
    for (let si = 0; si < shots.length; si += 1) {
      if (waveEnded) break;
      const s = shots[si];
      let hit = false;
      for (let ui = 0; ui < ufos.length; ui += 1) {
        const u = ufos[ui];
        if (!u.alive) continue;
        const dist = Math.hypot(s.x - u.x, s.y - u.y);
        if (dist < UFO_R + 3) {
          hit = true;
          if (u.value === state.question.answer) {
            correct += 1;
            streak += 1;
            score += 10 + 2 * (streak - 1);
            for (let k = 0; k < ufos.length; k += 1) {
              ufos[k].alive = false;
            }
            events.push({ type: "correct", value: u.value, x: u.x, y: u.y });
            endWave();
            waveEnded = true;
          } else {
            u.alive = false;
            streak = 0;
            lastWrong = u.value;
            for (let k = 0; k < ufos.length; k += 1) {
              if (ufos[k].alive) {
                ufos[k].y += WRONG_DROP;
              }
            }
            events.push({
              type: "wrong",
              value: u.value,
              x: u.x,
              y: u.y,
              text: `${state.question.text.replace(" = ?", "")} ≠ ${u.value}`,
            });
          }
          break;
        }
      }
      if (!hit && !waveEnded) {
        survivingShots.push(s);
      }
    }
    if (!waveEnded) {
      shots = survivingShots;
    }

    // Breach check
    if (phase === "play") {
      const breached = ufos.some((u) => u.alive && u.y + UFO_R >= DANGER_Y);
      if (breached) {
        lives -= 1;
        streak = 0;
        events.push({ type: "breach", answer: state.question.answer });
        if (lives <= 0) {
          lives = 0;
          phase = "lost";
        } else {
          endWave();
        }
      }
    }

    return {
      ...state,
      ship,
      shots,
      cooldown,
      ufos,
      dir,
      wave,
      correct,
      streak,
      lives,
      score,
      phase,
      betweenTimer,
      lastWrong,
      events,
    };
  }

  function starsFor(state) {
    if (state.phase !== "won") return 0;
    if (state.correct >= 9) return 3;
    if (state.correct >= 7) return 2;
    return 1;
  }

  return {
    VIEW_W,
    VIEW_H,
    SHIP_Y,
    SHIP_W,
    DANGER_Y,
    UFO_R,
    SHOT_SPEED,
    SHIP_SPEED,
    WAVES,
    WRONG_DROP,
    LEVELS,
    makeQuestion,
    makeChoices,
    createGame,
    step,
    starsFor,
  };
});
