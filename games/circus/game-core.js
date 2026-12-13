(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CircusCore = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VIEW_WIDTH = 480;
  const VIEW_HEIGHT = 300;
  const GROUND_Y = 248;
  const PIXELS_PER_METER = 32;
  const STAGE_METERS = 100;
  const STAGE_LENGTH = STAGE_METERS * PIXELS_PER_METER; // 3200 world px
  const START_X = 96;
  const PODIUM_HALF_WIDTH = 30;
  const PODIUM_HEIGHT = 24;

  // Tuned unicycle movement & jump physics:
  // Peak jump height = 420^2 / (2 * 1120) = 78.75 px (air time 0.75 s)
  const CLOWN_SPEED_RIGHT = 156;
  const CLOWN_SPEED_LEFT = 128;
  const CLOWN_ACCEL_GROUND = 2200;
  const CLOWN_ACCEL_AIR = 1050;
  const CLOWN_FRICTION_GROUND = 1800;
  const JUMP_VELOCITY = 420;
  const GRAVITY = 1120;
  const JUMP_BUFFER_TIME = 0.12;
  const COYOTE_TIME = 0.09;
  const HURT_FREEZE_TIME = 0.45;
  const INVULNERABLE_TIME = 1.8;
  const STAGE_CLEAR_PAUSE = 2.1;

  // Forgiving hitbox relative to clown (x, y) where y=0 is wheel contact on ground.
  // At jump peak (y = 78.75), clownBottom = 82.75 and clownTop = 120.75.
  const CLOWN_HITBOX = {
    halfWidth: 9,
    bottomOffset: 4,
    topOffset: 42,
  };

  // Ring geometry guarantees peak jump (clownTop=120.75) NEVER clips the top rim!
  // Big ring: bottom rim 17..27, top rim 145..155 -> safe clown.y in (23, 103).
  // Small ring: bottom rim 29..39, top rim 137..147 -> safe clown.y in (35, 95).
  const RING_TYPES = {
    big: {
      radiusX: 18,
      radiusY: 64,
      centerY: 86,
      rimThickness: 5,
      score: 100,
      bonus: 0,
      speedMultiplier: 1,
    },
    small: {
      radiusX: 15,
      radiusY: 54,
      centerY: 88,
      rimThickness: 5,
      score: 300,
      bonus: 200,
      speedMultiplier: 1.14,
    },
  };

  const POT_HITBOX = {
    halfWidth: 10,
    height: 24,
    score: 200,
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function approach(current, target, delta) {
    if (current < target) return Math.min(current + delta, target);
    if (current > target) return Math.max(current - delta, target);
    return target;
  }

  function createStagePots(stage) {
    const pots = [];
    const spacingMeters = stage === 1 ? 28 : stage === 2 ? 24 : 20;
    const firstMeter = stage === 1 ? 32 : 24;
    let id = 1;
    for (let meter = firstMeter; meter <= STAGE_METERS - 16; meter += spacingMeters) {
      pots.push({
        id: id++,
        x: START_X + meter * PIXELS_PER_METER,
        cleared: false,
      });
    }
    return pots;
  }

  function getRingSpawnInterval(stage) {
    return Math.max(1.65, 2.5 - (stage - 1) * 0.18);
  }

  function getRingBaseSpeed(stage) {
    return Math.min(126, 74 + (stage - 1) * 12);
  }

  function createRing(id, x, kind, stage) {
    const spec = RING_TYPES[kind] || RING_TYPES.big;
    return {
      id,
      kind: kind === 'small' ? 'small' : 'big',
      x,
      centerY: spec.centerY,
      radiusX: spec.radiusX,
      radiusY: spec.radiusY,
      rimThickness: spec.rimThickness,
      speed: getRingBaseSpeed(stage) * spec.speedMultiplier,
      score: spec.score,
      bonus: spec.bonus,
      hasBonus: kind === 'small',
      bonusCollected: false,
      cleared: false,
      clearGlow: 0,
      fading: false,
      alpha: 1,
    };
  }

  function getTargetCameraX(clownX) {
    return clamp(clownX - 138, 0, Math.max(0, STAGE_LENGTH + 150 - VIEW_WIDTH));
  }

  function createGame(options = {}) {
    const stage = Math.max(1, Math.floor(options.stage || 1));
    const lives = Number.isInteger(options.lives) ? Math.max(1, options.lives) : 3;
    const score = Number.isFinite(options.score) ? Math.max(0, Math.floor(options.score)) : 0;
    const status = options.status || 'ready';
    const clownX = START_X;
    const cameraX = getTargetCameraX(clownX);
    // Opening ring starts comfortably ahead so the player sees it immediately and has time to react.
    const firstRingX = cameraX + VIEW_WIDTH - 96;

    return {
      status, // 'ready' | 'playing' | 'paused' | 'hurt' | 'stageClear' | 'gameOver'
      stage,
      score,
      lives,
      ringsCleared: Math.max(0, Math.floor(options.ringsCleared || 0)),
      streak: 0,
      time: 0,
      stageTime: 0,
      stageBonus: 1000 + (stage - 1) * 200,
      stageLength: STAGE_LENGTH,
      podiumX: START_X + STAGE_LENGTH,
      cameraX,
      clown: {
        x: clownX,
        y: 0,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: true,
        wheelAngle: 0,
        jumpBuffer: 0,
        coyoteTimer: COYOTE_TIME,
        invulnerable: 0,
      },
      rings: [createRing(1, firstRingX, 'big', stage)],
      nextRingId: 2,
      spawnTimer: getRingSpawnInterval(stage) * 0.85,
      pots: createStagePots(stage),
      hurtTimer: 0,
      clearTimer: 0,
      popups: [],
      particles: [],
      events: [],
      atPodiumFront: false,
    };
  }

  function cloneState(state) {
    return {
      ...state,
      clown: { ...state.clown },
      rings: state.rings.map((ring) => ({ ...ring })),
      pots: state.pots.map((pot) => ({ ...pot })),
      popups: state.popups.map((popup) => ({ ...popup })),
      particles: state.particles.map((p) => ({ ...p })),
      events: [],
    };
  }

  function startGame(state) {
    if (state.status === 'ready') {
      const next = cloneState(state);
      next.status = 'playing';
      next.events.push({ type: 'start' });
      return next;
    }
    if (state.status === 'paused') {
      const next = cloneState(state);
      next.status = 'playing';
      return next;
    }
    if (state.status === 'gameOver') {
      return createGame({ status: 'playing' });
    }
    return cloneState(state);
  }

  function togglePause(state) {
    if (state.status === 'playing') {
      const next = cloneState(state);
      next.status = 'paused';
      return next;
    }
    if (state.status === 'paused') {
      const next = cloneState(state);
      next.status = 'playing';
      return next;
    }
    return cloneState(state);
  }

  function restartGame() {
    return createGame({ status: 'playing' });
  }

  function nextStageState(state) {
    return createGame({
      stage: state.stage + 1,
      lives: state.lives,
      score: state.score,
      ringsCleared: state.ringsCleared,
      status: 'playing',
    });
  }

  function getRemainingMeters(state) {
    const progress = clamp((state.clown.x - START_X) / STAGE_LENGTH, 0, 1);
    return Math.max(0, Math.ceil((1 - progress) * STAGE_METERS));
  }

  function checkRingInteraction(clown, ring) {
    if (ring.fading) {
      return { hit: false, cleared: false, bonus: false };
    }
    const dx = Math.abs(clown.x - ring.x);
    if (dx > CLOWN_HITBOX.halfWidth + 4) {
      return { hit: false, cleared: false, bonus: false };
    }

    const clownBottom = clown.y + CLOWN_HITBOX.bottomOffset;
    const clownTop = clown.y + CLOWN_HITBOX.topOffset;
    const bottomRimLow = ring.centerY - ring.radiusY - ring.rimThickness;
    const bottomRimHigh = ring.centerY - ring.radiusY + ring.rimThickness;
    const topRimLow = ring.centerY + ring.radiusY - ring.rimThickness;
    const topRimHigh = ring.centerY + ring.radiusY + ring.rimThickness;

    const hitsBottomRim = clownBottom <= bottomRimHigh && clownTop >= bottomRimLow;
    const hitsTopRim = clownBottom <= topRimHigh && clownTop >= topRimLow;

    if (hitsBottomRim || hitsTopRim) {
      return { hit: true, cleared: false, bonus: false };
    }

    const insideOpening = clownBottom > bottomRimHigh && clownTop < topRimLow;
    if (insideOpening) {
      const hitsBonus = ring.hasBonus && !ring.bonusCollected;
      return { hit: false, cleared: !ring.cleared, bonus: hitsBonus };
    }

    return { hit: false, cleared: false, bonus: false };
  }

  function checkPotInteraction(clown, pot) {
    const dx = Math.abs(clown.x - pot.x);
    if (dx > CLOWN_HITBOX.halfWidth + POT_HITBOX.halfWidth) {
      return { hit: false, cleared: false };
    }

    const clownBottom = clown.y + CLOWN_HITBOX.bottomOffset;
    if (clownBottom <= POT_HITBOX.height) {
      return { hit: true, cleared: false };
    }

    return { hit: false, cleared: !pot.cleared };
  }

  function addPopup(next, x, y, text, tone) {
    next.popups.push({
      x,
      y,
      text,
      tone: tone || 'gold',
      ttl: 0.95,
      maxTtl: 0.95,
    });
  }

  function addSparkles(next, x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + 0.25;
      const speed = 42 + (i % 3) * 26;
      next.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 24,
        color,
        ttl: 0.48,
        maxTtl: 0.48,
      });
    }
  }

  function triggerHurt(next) {
    next.lives -= 1;
    next.streak = 0;
    next.clown.vx = 0;
    next.clown.vy = 0;
    next.clown.jumpBuffer = 0;
    next.status = 'hurt';
    next.hurtTimer = HURT_FREEZE_TIME;
    next.events.push({ type: 'hurt', lives: next.lives });
    addPopup(next, next.clown.x, next.clown.y + 58, '哎呀!', 'danger');
  }

  function stepGame(state, input = {}, rawDt = 1 / 60) {
    const dt = clamp(Number.isFinite(rawDt) ? rawDt : 1 / 60, 0, 0.05);
    const next = cloneState(state);

    // Animate floating popups & celebration particles
    next.popups = next.popups
      .map((popup) => ({
        ...popup,
        y: popup.y + 26 * dt,
        ttl: popup.ttl - dt,
      }))
      .filter((popup) => popup.ttl > 0);

    next.particles = next.particles
      .map((p) => ({
        ...p,
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        vy: p.vy - 180 * dt,
        ttl: p.ttl - dt,
      }))
      .filter((p) => p.ttl > 0);

    if (next.status === 'ready') {
      next.time += dt;
      if (input.left || input.right || input.jumpPressed) {
        next.status = 'playing';
        next.events.push({ type: 'start' });
      } else {
        return next;
      }
    }

    if (next.status === 'paused' || next.status === 'gameOver') {
      return next;
    }

    next.time += dt;

    if (next.status === 'hurt') {
      next.hurtTimer -= dt;
      if (next.hurtTimer <= 0) {
        if (next.lives <= 0) {
          next.status = 'gameOver';
          next.events.push({ type: 'gameOver', score: next.score });
        } else {
          next.status = 'playing';
          next.clown.y = 0;
          next.clown.vy = 0;
          next.clown.grounded = true;
          next.clown.invulnerable = INVULNERABLE_TIME;
          // Fade overlapping rings gracefully instead of abruptly vanishing them
          for (const ring of next.rings) {
            if (Math.abs(ring.x - next.clown.x) < 76) {
              ring.fading = true;
            }
          }
          // Step cleanly behind a fire pot if hurt right on top of one
          for (const pot of next.pots) {
            if (Math.abs(next.clown.x - pot.x) < 42) {
              next.clown.x = Math.max(START_X, pot.x - 54);
            }
          }
        }
      }
      return next;
    }

    if (next.status === 'stageClear') {
      next.clearTimer -= dt;
      if (next.clearTimer <= 0) {
        return nextStageState(next);
      }
      return next;
    }

    // Active gameplay ('playing')
    next.stageTime += dt;
    next.stageBonus = Math.max(200, Math.floor((1000 + (next.stage - 1) * 200) - next.stageTime * 10));

    const clown = next.clown;
    if (clown.invulnerable > 0) {
      clown.invulnerable = Math.max(0, clown.invulnerable - dt);
    }

    // Smooth unicycle acceleration & deceleration (back and forth)
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const accel = clown.grounded ? CLOWN_ACCEL_GROUND : CLOWN_ACCEL_AIR;
    if (moveDir > 0) {
      clown.vx = approach(clown.vx, CLOWN_SPEED_RIGHT, accel * dt);
      clown.facing = 1;
    } else if (moveDir < 0) {
      clown.vx = approach(clown.vx, -CLOWN_SPEED_LEFT, accel * dt);
      clown.facing = -1;
    } else if (clown.grounded) {
      clown.vx = approach(clown.vx, 0, CLOWN_FRICTION_GROUND * dt);
    } else {
      clown.vx = approach(clown.vx, 0, 140 * dt);
    }

    // Jump buffering & coyote time
    if (input.jumpPressed) {
      clown.jumpBuffer = JUMP_BUFFER_TIME;
    } else if (clown.jumpBuffer > 0) {
      clown.jumpBuffer = Math.max(0, clown.jumpBuffer - dt);
    }

    if (clown.grounded) {
      clown.coyoteTimer = COYOTE_TIME;
    } else if (clown.coyoteTimer > 0) {
      clown.coyoteTimer = Math.max(0, clown.coyoteTimer - dt);
    }

    if (clown.jumpBuffer > 0 && clown.coyoteTimer > 0) {
      clown.vy = JUMP_VELOCITY;
      clown.grounded = false;
      clown.jumpBuffer = 0;
      clown.coyoteTimer = 0;
      next.events.push({ type: 'jump' });
    }

    // Integrate motion
    const prevY = clown.y;
    clown.x += clown.vx * dt;
    if (!clown.grounded) {
      clown.vy -= GRAVITY * dt;
      clown.y += clown.vy * dt;
    }

    // Spin unicycle wheel smoothly with horizontal displacement
    clown.wheelAngle += (clown.vx * dt) / 10;

    // Arena horizontal boundaries & podium step
    const minX = 36;
    const podiumLeft = next.podiumX - PODIUM_HALF_WIDTH;
    const podiumRight = next.podiumX + PODIUM_HALF_WIDTH;
    next.atPodiumFront = false;

    if (clown.x < minX) {
      clown.x = minX;
      clown.vx = 0;
    }

    // Landing on top of the podium triggers stage clear
    const overPodium = clown.x >= podiumLeft - 4 && clown.x <= podiumRight + 4;
    if (overPodium && prevY >= PODIUM_HEIGHT - 10 && clown.y <= PODIUM_HEIGHT && clown.vy <= 0) {
      clown.x = next.podiumX;
      clown.y = PODIUM_HEIGHT;
      clown.vx = 0;
      clown.vy = 0;
      clown.grounded = true;
      next.score += next.stageBonus;
      next.status = 'stageClear';
      next.clearTimer = STAGE_CLEAR_PAUSE;
      next.events.push({ type: 'stageClear', stage: next.stage, bonus: next.stageBonus });
      addPopup(next, next.podiumX, PODIUM_HEIGHT + 70, `过关 +${next.stageBonus}`, 'stage');
      addSparkles(next, next.podiumX, PODIUM_HEIGHT + 44, 12, '#ffd166');
      return next;
    }

    if (clown.y < PODIUM_HEIGHT - 6 && clown.x > podiumLeft - CLOWN_HITBOX.halfWidth) {
      clown.x = podiumLeft - CLOWN_HITBOX.halfWidth;
      clown.vx = 0;
      next.atPodiumFront = true;
    } else if (clown.x > podiumRight) {
      clown.x = podiumRight;
      clown.vx = 0;
    }

    if (clown.y <= 0) {
      clown.y = 0;
      clown.vy = 0;
      clown.grounded = true;
    }

    // Smooth camera follow (eliminates jerky world snapping when walking back & forth)
    const targetCamX = getTargetCameraX(clown.x);
    const camLerp = 1 - Math.exp(-8.5 * dt);
    next.cameraX += (targetCamX - next.cameraX) * camLerp;

    // Move, glow, fade & prune fire rings
    for (const ring of next.rings) {
      ring.x -= ring.speed * dt;
      if (ring.clearGlow > 0) {
        ring.clearGlow = Math.max(0, ring.clearGlow - dt * 2.2);
      }
      if (ring.fading) {
        ring.alpha = Math.max(0, ring.alpha - dt * 3.5);
      }
    }
    next.rings = next.rings.filter((ring) => ring.x >= next.cameraX - 110 && ring.alpha > 0.02);

    // Spawn new fire rings with fair spacing away from existing rings & fire pots
    next.spawnTimer -= dt;
    if (next.spawnTimer <= 0 && clown.x < next.podiumX - 180) {
      const spawnX = Math.min(next.podiumX - 60, next.cameraX + VIEW_WIDTH + 48);
      const tooCloseToRing = next.rings.some((ring) => !ring.fading && Math.abs(ring.x - spawnX) < 185);
      const conflictsWithPot = next.pots.some((pot) => Math.abs(pot.x - spawnX) < 62);
      if (!tooCloseToRing && !conflictsWithPot && spawnX > clown.x + 170) {
        const isSmall = next.nextRingId % 4 === 0;
        next.rings.push(createRing(next.nextRingId, spawnX, isSmall ? 'small' : 'big', next.stage));
        next.nextRingId += 1;
        next.spawnTimer = getRingSpawnInterval(next.stage);
      } else {
        next.spawnTimer = 0.3;
      }
    }

    // Check fire ring interactions
    for (const ring of next.rings) {
      const result = checkRingInteraction(clown, ring);
      if (result.hit && clown.invulnerable <= 0) {
        triggerHurt(next);
        return next;
      }
      if (result.cleared) {
        ring.cleared = true;
        ring.clearGlow = 1;
        next.ringsCleared += 1;
        next.streak += 1;
        const streakBonus = next.streak >= 3 ? 50 : 0;
        let gained = ring.score + streakBonus;
        if (result.bonus) {
          ring.bonusCollected = true;
          gained += ring.bonus;
          next.events.push({ type: 'bonus', points: gained, streak: next.streak });
          addPopup(next, ring.x, ring.centerY + 46, `+${gained} 钱袋!`, 'bonus');
          addSparkles(next, ring.x, ring.centerY, 10, '#53e9ac');
        } else {
          next.events.push({ type: 'clearRing', points: gained, streak: next.streak });
          const label = next.streak >= 3 ? `+${gained} ${next.streak}连跳!` : `+${gained}`;
          addPopup(next, ring.x, ring.centerY + 46, label, 'gold');
          addSparkles(next, ring.x, ring.centerY, 8, '#ffd166');
        }
        next.score += gained;
      }
    }

    // Check fire pot interactions
    for (const pot of next.pots) {
      const result = checkPotInteraction(clown, pot);
      if (result.hit && clown.invulnerable <= 0) {
        triggerHurt(next);
        return next;
      }
      if (result.cleared) {
        pot.cleared = true;
        next.score += POT_HITBOX.score;
        next.events.push({ type: 'clearPot', points: POT_HITBOX.score });
        addPopup(next, pot.x, 56, `+${POT_HITBOX.score}`, 'gold');
        addSparkles(next, pot.x, 30, 6, '#ffd166');
      }
    }

    return next;
  }

  return {
    VIEW_WIDTH,
    VIEW_HEIGHT,
    GROUND_Y,
    PIXELS_PER_METER,
    STAGE_METERS,
    STAGE_LENGTH,
    START_X,
    PODIUM_HALF_WIDTH,
    PODIUM_HEIGHT,
    CLOWN_SPEED_RIGHT,
    CLOWN_SPEED_LEFT,
    JUMP_VELOCITY,
    GRAVITY,
    RING_TYPES,
    createGame,
    createRing,
    startGame,
    togglePause,
    restartGame,
    nextStageState,
    stepGame,
    getRemainingMeters,
    checkRingInteraction,
    checkPotInteraction,
  };
});
