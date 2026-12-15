const { test } = require('node:test');
const assert = require('node:assert/strict');
const Circus = require('../game-core');
const Levels = require('../levels');

test('all 5 curated stages have distinct progression, escalating speed, and valid obstacles', () => {
  assert.equal(Levels.STAGE_COUNT, 5);
  for (let s = 1; s <= 5; s += 1) {
    const cfg = Circus.getStageConfig(s);
    assert.equal(cfg.stage, s);
    assert.ok(cfg.meters >= 100);
    assert.ok(cfg.timeLimit >= 60);
    assert.ok(cfg.patterns.length >= 4);
    assert.ok(cfg.pots.length >= 3);
    if (s > 1) {
      assert.ok(cfg.ringSpeed > Circus.getStageConfig(s - 1).ringSpeed, `stage ${s} should be faster`);
    }
  }
  const endless = Circus.getStageConfig(6);
  assert.equal(endless.stage, 6);
  assert.ok(endless.ringSpeed > Circus.getStageConfig(5).ringSpeed);
});

test('ballistic jump conserves horizontal momentum and resists magical mid-air reversal', () => {
  let state = Circus.createGame({ status: 'playing' });
  state.rings = [];
  state.pots = [];

  // Accelerate forward on ground
  for (let i = 0; i < 20; i += 1) {
    state = Circus.stepGame(state, { right: true }, 1 / 60);
  }
  const launchVx = state.clown.vx;
  assert.ok(launchVx > 150);

  // Jump forward, then immediately hold LEFT in midair
  state = Circus.stepGame(state, { left: true, jumpPressed: true, jumpHeld: true }, 1 / 60);
  assert.equal(state.clown.grounded, false);
  for (let i = 0; i < 20; i += 1) {
    state = Circus.stepGame(state, { left: true, jumpHeld: true }, 1 / 60);
  }
  // Clown must still be traveling strongly forward due to momentum conservation!
  assert.ok(state.clown.vx > launchVx - 35, 'cannot magically reverse direction in midair');
  assert.ok(state.clown.vx > 100);
});

test('variable jump height: releasing jump early produces a physically shorter hop than holding', () => {
  let fullState = Circus.createGame({ status: 'playing' });
  fullState.rings = [];
  fullState.pots = [];
  let fullPeak = 0;
  fullState = Circus.stepGame(fullState, { jumpPressed: true, jumpHeld: true }, 1 / 60);
  for (let i = 0; i < 50; i += 1) {
    fullState = Circus.stepGame(fullState, { jumpHeld: true }, 1 / 60);
    fullPeak = Math.max(fullPeak, fullState.clown.y);
  }

  let shortState = Circus.createGame({ status: 'playing' });
  shortState.rings = [];
  shortState.pots = [];
  let shortPeak = 0;
  shortState = Circus.stepGame(shortState, { jumpPressed: true, jumpHeld: true }, 1 / 60);
  for (let i = 0; i < 50; i += 1) {
    shortState = Circus.stepGame(shortState, { jumpHeld: false }, 1 / 60);
    shortPeak = Math.max(shortPeak, shortState.clown.y);
  }

  assert.ok(fullPeak > 82 && fullPeak < 89, `full jump peak ~86px, got ${fullPeak}`);
  assert.ok(shortPeak > 42 && shortPeak < fullPeak - 20, `short hop should be noticeably lower, got ${shortPeak}`);
});

test('full jump peak safely clears big and small fire rings without clipping top rim', () => {
  const peakY = (Circus.JUMP_VELOCITY * Circus.JUMP_VELOCITY) / (2 * Circus.GRAVITY);
  const bigRing = Circus.createRing(1, 200, 'big', 1);
  const smallRing = Circus.createRing(2, 200, 'small', 1);

  const bigCheck = Circus.checkRingInteraction({ x: 200, y: peakY }, bigRing);
  assert.equal(bigCheck.hit, false);
  assert.equal(bigCheck.cleared, true);

  const smallCheck = Circus.checkRingInteraction({ x: 200, y: peakY }, smallRing);
  assert.equal(smallCheck.hit, false);
  assert.equal(smallCheck.cleared, true);
  assert.equal(smallCheck.bonus, true);
});

test('wide fire pot requires a running jump and hurts a standing jump', () => {
  // Running jump clears wide pot
  let runState = Circus.selectStage(2, true);
  runState.rings = [];
  const widePot = { id: 1, kind: 'wide', x: 320, halfWidth: 24, height: 26, score: 350, cleared: false };
  runState.pots = [widePot];
  runState.clown.x = 180;

  let clearedWide = false;
  for (let i = 0; i < 90; i += 1) {
    const dist = widePot.x - runState.clown.x;
    const jumpPressed = dist <= 62 && dist >= 44 && runState.clown.grounded;
    runState = Circus.stepGame(runState, { right: true, jumpPressed, jumpHeld: true }, 1 / 60);
    if (runState.pots[0].cleared) {
      clearedWide = true;
    }
  }
  assert.equal(clearedWide, true);
  assert.equal(runState.lives, 3);
  assert.equal(runState.score, 350);

  // Standing jump from the edge cannot clear wide pot
  let standState = Circus.selectStage(2, true);
  standState.rings = [];
  standState.pots = [{ id: 1, kind: 'wide', x: 200, halfWidth: 24, height: 26, score: 350, cleared: false }];
  standState.clown.x = 166;
  standState = Circus.stepGame(standState, { right: true, jumpPressed: true, jumpHeld: true }, 1 / 60);
  for (let i = 0; i < 55 && standState.status === 'playing'; i += 1) {
    standState = Circus.stepGame(standState, { right: true, jumpHeld: true }, 1 / 60);
  }
  assert.equal(standState.status, 'hurt');
});

test('stage 4 bobbing fire rings oscillate smoothly in height over time', () => {
  let state = Circus.selectStage(4, true);
  state.pots = [];
  state.rings = [Circus.createRing(1, 350, 'bobbing', 4, { bobAmp: 20, bobSpeed: 3.0, bobPhase: 0 })];

  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < 90; i += 1) {
    state = Circus.stepGame(state, {}, 1 / 60);
    if (state.rings[0]) {
      minY = Math.min(minY, state.rings[0].centerY);
      maxY = Math.max(maxY, state.rings[0].centerY);
    }
  }
  assert.ok(maxY - minY > 30, `bobbing ring should oscillate vertically, range=${maxY - minY}`);
});

test('stage countdown timer triggers timeout hurt when exhausted', () => {
  let state = Circus.createGame({ status: 'playing' });
  state.rings = [];
  state.pots = [];
  state.timeLeft = 0.03;

  for (let i = 0; i < 5 && state.status === 'playing'; i += 1) {
    state = Circus.stepGame(state, {}, 1 / 60);
  }
  assert.equal(state.status, 'hurt');
  assert.equal(state.lives, 2);
});

test('landing triggers suspension squash and dust particles', () => {
  let state = Circus.createGame({ status: 'playing' });
  state.rings = [];
  state.pots = [];
  state = Circus.stepGame(state, { jumpPressed: true, jumpHeld: true }, 1 / 60);
  assert.ok(state.clown.squash > 0, 'takeoff stretches upward');

  let landed = false;
  for (let i = 0; i < 60; i += 1) {
    state = Circus.stepGame(state, { jumpHeld: true }, 1 / 60);
    if (state.events.some((e) => e.type === 'land')) {
      landed = true;
      break;
    }
  }
  assert.equal(landed, true);
  assert.ok(state.clown.squash < 0, 'landing compresses suspension');
  assert.ok(state.particles.length > 0, 'landing kicks up dust particles');
});

test('landing on podium clears stage and advances to next stage with time bonus', () => {
  let state = Circus.selectStage(1, true);
  state.rings = [];
  state.pots = [];
  state.clown.x = state.podiumX - 44;
  state.clown.vx = 150;

  let cleared = false;
  for (let i = 0; i < 65; i += 1) {
    const jumpPressed = i === 0;
    state = Circus.stepGame(state, { right: true, jumpPressed, jumpHeld: true }, 1 / 60);
    if (state.status === 'stageClear') {
      cleared = true;
      break;
    }
  }
  assert.equal(cleared, true);
  assert.ok(state.score > 1000, 'awards stage + remaining time bonus');

  for (let i = 0; i < 150 && state.status === 'stageClear'; i += 1) {
    state = Circus.stepGame(state, {}, 1 / 60);
  }
  assert.equal(state.status, 'playing');
  assert.equal(state.stage, 2);
  assert.equal(state.stageName, '烈焰火盆道');
});

test('invulnerable clown cannot cheese points by phasing through fire rings', () => {
  let state = Circus.createGame({ status: 'playing' });
  state.pots = [];
  state.rings = [Circus.createRing(1, state.clown.x + 2, 'big', 1)];
  state.clown.y = 60;
  state.clown.grounded = false;
  state.clown.invulnerable = 1.0;

  state = Circus.stepGame(state, {}, 1 / 60);
  assert.equal(state.score, 0);
  assert.equal(state.ringsCleared, 0);
});

test('practiceMode freezes countdown timer and prevents life loss on collisions', () => {
  let state = Circus.createGame({ status: 'playing', practiceMode: true });
  state.rings = [];
  state.pots = [];
  state.timeLeft = 0.03;
  for (let i = 0; i < 10; i += 1) {
    state = Circus.stepGame(state, {}, 1 / 60);
  }
  assert.equal(state.status, 'playing');
  assert.equal(state.lives, 3);

  // Hitting a fire pot in practiceMode triggers hurt recovery without decrementing lives
  state.pots = [{ id: 1, kind: 'single', x: state.clown.x, halfWidth: 10, height: 24, score: 200, cleared: false }];
  state = Circus.stepGame(state, {}, 1 / 60);
  assert.equal(state.status, 'hurt');
  assert.equal(state.lives, 3);
});
