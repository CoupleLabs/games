const { test } = require('node:test');
const assert = require('node:assert/strict');
const Circus = require('../game-core');

test('createGame initializes ready circus arena with clown on unicycle and opening fire ring', () => {
  const state = Circus.createGame();
  assert.equal(state.status, 'ready');
  assert.equal(state.stage, 1);
  assert.equal(state.lives, 3);
  assert.equal(state.score, 0);
  assert.equal(state.clown.grounded, true);
  assert.equal(state.clown.y, 0);
  assert.equal(state.rings.length, 1);
  assert.equal(Circus.getRemainingMeters(state), 100);
});

test('clown rides back and forth across the arena and spins unicycle wheel', () => {
  let state = Circus.createGame({ status: 'playing' });
  const startX = state.clown.x;

  for (let i = 0; i < 30; i += 1) {
    state = Circus.stepGame(state, { right: true }, 1 / 60);
  }
  const movedRightX = state.clown.x;
  assert.ok(movedRightX > startX + 55, 'clown moves forward');
  assert.equal(state.clown.facing, 1);
  assert.ok(state.clown.wheelAngle > 0);

  for (let i = 0; i < 35; i += 1) {
    state = Circus.stepGame(state, { left: true }, 1 / 60);
  }
  assert.ok(state.clown.x < movedRightX - 45, 'clown rides backward');
  assert.equal(state.clown.facing, -1);
});

test('full jump peak never clips the top rim of big or small fire rings', () => {
  const peakY = (Circus.JUMP_VELOCITY * Circus.JUMP_VELOCITY) / (2 * Circus.GRAVITY);
  const bigRing = Circus.createRing(1, 200, 'big', 1);
  const smallRing = Circus.createRing(2, 200, 'small', 1);

  const bigCheck = Circus.checkRingInteraction({ x: 200, y: peakY }, bigRing);
  assert.equal(bigCheck.hit, false, 'peak jump should pass safely under big ring top rim');
  assert.equal(bigCheck.cleared, true);

  const smallCheck = Circus.checkRingInteraction({ x: 200, y: peakY }, smallRing);
  assert.equal(smallCheck.hit, false, 'peak jump should pass safely under small ring top rim');
  assert.equal(smallCheck.cleared, true);
  assert.equal(smallCheck.bonus, true);
});

test('clown jumps through a fire ring to score without taking damage', () => {
  let state = Circus.createGame({ status: 'playing' });
  state.pots = [];
  state.rings = [Circus.createRing(1, state.clown.x + 86, 'big', 1)];

  let cleared = false;
  for (let i = 0; i < 65; i += 1) {
    const dist = state.rings[0] ? state.rings[0].x - state.clown.x : -999;
    const jumpPressed = dist <= 72 && dist >= 52 && state.clown.grounded;
    state = Circus.stepGame(state, { right: true, jumpPressed }, 1 / 60);
    if (state.ringsCleared > 0) {
      cleared = true;
      break;
    }
  }

  assert.equal(cleared, true);
  assert.equal(state.lives, 3);
  assert.ok(state.score >= 100);
  assert.equal(state.status, 'playing');
});

test('standing still and hitting a fire ring rim loses a life and fades overlapping ring on recovery', () => {
  let state = Circus.createGame({ status: 'playing' });
  state.pots = [];
  state.rings = [Circus.createRing(1, state.clown.x + 14, 'big', 1)];

  for (let i = 0; i < 20 && state.status === 'playing'; i += 1) {
    state = Circus.stepGame(state, {}, 1 / 60);
  }

  assert.equal(state.status, 'hurt');
  assert.equal(state.lives, 2);

  for (let i = 0; i < 35; i += 1) {
    state = Circus.stepGame(state, {}, 1 / 60);
  }
  assert.equal(state.status, 'playing');
  assert.ok(state.clown.invulnerable > 0);
});

test('small bonus ring awards extra bonus points when jumped cleanly', () => {
  let state = Circus.createGame({ status: 'playing' });
  state.pots = [];
  state.rings = [Circus.createRing(4, state.clown.x + 2, 'small', 1)];
  state.clown.y = 66;
  state.clown.grounded = false;

  state = Circus.stepGame(state, {}, 1 / 60);
  assert.equal(state.ringsCleared, 1);
  assert.equal(state.lives, 3);
  assert.equal(state.score, 500);
});

test('jumping over a fire pot scores and hitting a fire pot hurts', () => {
  let safeState = Circus.createGame({ status: 'playing' });
  safeState.rings = [];
  safeState.pots = [{ id: 1, x: safeState.clown.x + 4, cleared: false }];
  safeState.clown.y = 42;
  safeState.clown.grounded = false;

  safeState = Circus.stepGame(safeState, {}, 1 / 60);
  assert.equal(safeState.score, 200);
  assert.equal(safeState.lives, 3);

  let hurtState = Circus.createGame({ status: 'playing' });
  hurtState.rings = [];
  hurtState.pots = [{ id: 1, x: hurtState.clown.x + 4, cleared: false }];
  hurtState = Circus.stepGame(hurtState, {}, 1 / 60);
  assert.equal(hurtState.status, 'hurt');
  assert.equal(hurtState.lives, 2);
});

test('losing the last life transitions to gameOver and restart resets cleanly', () => {
  let state = Circus.createGame({ status: 'playing', lives: 1 });
  state.pots = [];
  state.rings = [Circus.createRing(1, state.clown.x + 2, 'big', 1)];

  state = Circus.stepGame(state, {}, 1 / 60);
  assert.equal(state.status, 'hurt');
  assert.equal(state.lives, 0);

  for (let i = 0; i < 35; i += 1) {
    state = Circus.stepGame(state, {}, 1 / 60);
  }
  assert.equal(state.status, 'gameOver');

  const restarted = Circus.restartGame();
  assert.equal(restarted.status, 'playing');
  assert.equal(restarted.lives, 3);
  assert.equal(restarted.score, 0);
});

test('landing on the podium clears the stage and advances to next stage with bonus', () => {
  let state = Circus.createGame({ status: 'playing' });
  state.rings = [];
  state.pots = [];
  state.clown.x = state.podiumX - 42;

  let cleared = false;
  for (let i = 0; i < 70; i += 1) {
    const jumpPressed = i === 0;
    state = Circus.stepGame(state, { right: true, jumpPressed }, 1 / 60);
    if (state.status === 'stageClear') {
      cleared = true;
      break;
    }
  }

  assert.equal(cleared, true);
  assert.ok(state.score >= 200, 'stage clear grants bonus points');

  for (let i = 0; i < 150 && state.status === 'stageClear'; i += 1) {
    state = Circus.stepGame(state, {}, 1 / 60);
  }
  assert.equal(state.status, 'playing');
  assert.equal(state.stage, 2);
  assert.equal(state.clown.x, Circus.START_X);
});

test('pause and resume preserve state without advancing time', () => {
  let state = Circus.createGame({ status: 'playing' });
  state = Circus.togglePause(state);
  assert.equal(state.status, 'paused');

  const frozenX = state.rings[0].x;
  const afterTick = Circus.stepGame(state, { right: true }, 1 / 60);
  assert.equal(afterTick.rings[0].x, frozenX);

  const resumed = Circus.togglePause(afterTick);
  assert.equal(resumed.status, 'playing');
});
