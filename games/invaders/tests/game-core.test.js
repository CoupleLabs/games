const test = require("node:test");
const assert = require("node:assert/strict");
const {
  VIEW_W,
  DANGER_Y,
  WRONG_DROP,
  WAVES,
  LEVELS,
  makeQuestion,
  makeChoices,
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

test("makeQuestion produces valid parseable arithmetic for every kind over 50 draws", () => {
  const kinds = ["add20", "sub20", "addsub100", "mul25", "mul69", "div", "mix"];
  for (const kind of kinds) {
    const rng = rngOf(kind.length * 97 + 13);
    for (let i = 0; i < 50; i += 1) {
      const q = makeQuestion(kind, rng);
      const m = q.text.match(/^(\d+) ([+−×÷]) (\d+) = \?$/);
      assert.ok(m, `bad format for ${kind}: ${q.text}`);
      const a = Number(m[1]);
      const op = m[2];
      const b = Number(m[3]);
      let expected;
      if (op === "+") expected = a + b;
      else if (op === "−") expected = a - b;
      else if (op === "×") expected = a * b;
      else {
        assert.equal(a % b, 0, `div not exact: ${q.text}`);
        expected = a / b;
      }
      assert.equal(q.answer, expected);
      if (kind === "add20") assert.ok(q.answer <= 20);
      if (op === "−") assert.ok(q.answer >= 0);
    }
  }
});

test("makeChoices returns unique non-negative choices containing the answer", () => {
  for (const answer of [0, 1, 5, 56]) {
    for (const count of [4, 5]) {
      const choices = makeChoices(answer, count, rngOf(answer * 17 + count));
      assert.equal(choices.length, count);
      assert.equal(new Set(choices).size, count);
      assert.ok(choices.includes(answer));
      assert.ok(choices.every((v) => v >= 0));
    }
  }
});

test("createGame spawns ufoCount UFOs with exactly one matching the answer", () => {
  LEVELS.forEach((lv, idx) => {
    const state = createGame({ levelIndex: idx, rng: rngOf(idx + 10) });
    assert.equal(state.ufos.length, lv.ufoCount);
    const matches = state.ufos.filter((u) => u.value === state.question.answer);
    assert.equal(matches.length, 1);
  });
});

test("hitting the correct UFO increments score/correct and enters between phase", () => {
  const base = createGame({ levelIndex: 0, rng: rngOf(1) });
  const target = base.ufos.find((u) => u.value === base.question.answer);
  const state = {
    ...base,
    shots: [{ x: target.x, y: target.y + 4 }],
  };
  const next = step(state, {}, 1 / 120, rngOf(2));
  assert.equal(next.correct, 1);
  assert.equal(next.score, 10);
  assert.equal(next.phase, "between");
  assert.ok(next.ufos.every((u) => !u.alive));
});

test("hitting a wrong UFO kills it, drops remaining UFOs by WRONG_DROP, and emits ≠ text", () => {
  const base = createGame({ levelIndex: 0, rng: rngOf(3) });
  const wrongUfo = base.ufos.find((u) => u.value !== base.question.answer);
  const otherBefore = base.ufos.find((u) => u !== wrongUfo);
  const state = {
    ...base,
    streak: 2,
    shots: [{ x: wrongUfo.x, y: wrongUfo.y + 4 }],
  };
  const next = step(state, {}, 1 / 120, rngOf(4));
  const wrongAfter = next.ufos.find((u) => u.value === wrongUfo.value);
  const otherAfter = next.ufos.find((u) => u.value === otherBefore.value);
  assert.equal(wrongAfter.alive, false);
  assert.ok(otherAfter.y >= otherBefore.y + WRONG_DROP);
  assert.equal(next.streak, 0);
  const ev = next.events.find((e) => e.type === "wrong");
  assert.ok(ev && ev.text.includes("≠"));
});

test("UFO reaching DANGER_Y decrements lives and loses at 0", () => {
  const base = createGame({ levelIndex: 0, rng: rngOf(5) });
  const lowUfos = base.ufos.map((u, i) => (i === 0 ? { ...u, y: DANGER_Y } : u));
  const breached = step({ ...base, ufos: lowUfos, lives: 3 }, {}, 1 / 120, rngOf(6));
  assert.equal(breached.lives, 2);
  assert.equal(breached.phase, "between");

  const lost = step({ ...base, ufos: lowUfos, lives: 1 }, {}, 1 / 120, rngOf(6));
  assert.equal(lost.lives, 0);
  assert.equal(lost.phase, "lost");
});

test("clearing final wave wins and awards 3 stars when correct >= 9", () => {
  const base = createGame({ levelIndex: 0, rng: rngOf(7) });
  const target = base.ufos.find((u) => u.value === base.question.answer);
  const won = step(
    {
      ...base,
      wave: WAVES,
      correct: 8,
      shots: [{ x: target.x, y: target.y + 4 }],
    },
    {},
    1 / 120,
    rngOf(8)
  );
  assert.equal(won.phase, "won");
  assert.equal(won.correct, 9);
  assert.equal(starsFor(won), 3);
});

test("fire cooldown prevents two shots on consecutive steps", () => {
  let state = createGame({ levelIndex: 0, rng: rngOf(9) });
  state = step(state, { fire: true }, 1 / 120, rngOf(10));
  state = step(state, { fire: true }, 1 / 120, rngOf(11));
  assert.equal(state.shots.length, 1);
});

test("ship position clamps inside viewport", () => {
  const base = createGame({ levelIndex: 0, rng: rngOf(12) });
  const left = step(base, { left: true }, 5, rngOf(13));
  assert.equal(left.ship.x, base.ship.w / 2);

  const right = step(base, { right: true }, 5, rngOf(14));
  assert.equal(right.ship.x, VIEW_W - base.ship.w / 2);
});
