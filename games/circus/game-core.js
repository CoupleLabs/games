(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./levels'));
  } else {
    root.CircusCore = factory(root.CircusLevels);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (CircusLevels) {
  'use strict';

  const VIEW_WIDTH = 480;
  const VIEW_HEIGHT = 300;
  const GROUND_Y = 248;
  const PIXELS_PER_METER = 32;
  const START_X = 96;
  const PODIUM_HALF_WIDTH = 30;
  const PODIUM_HEIGHT = 24;

  // Grounded, physically consistent unicycle & ballistic jump constants:
  // Full jump peak: 470^2 / (2 * 1280) = 86.29 px, air time = 0.734 s.
  // Running jump span at 172 px/s: ~126 px (required to clear wide fire pots).
  const CLOWN_SPEED_RIGHT = 172;
  const CLOWN_SPEED_LEFT = 136;
  const CLOWN_ACCEL_GROUND = 2100;
  const CLOWN_FRICTION_GROUND = 1650;
  const AIR_LEAN_ACCEL = 180;
  const AIR_LEAN_MAX_DELTA = 32;
  const JUMP_VELOCITY = 470;
  const GRAVITY = 1280;
  const JUMP_CUT_GRAVITY = 2550;
  const JUMP_BUFFER_TIME = 0.11;
  const COYOTE_TIME = 0.08;
  const HURT_FREEZE_TIME = 0.48;
  const INVULNERABLE_TIME = 1.35;
  const STAGE_CLEAR_PAUSE = 2.2;

  const CLOWN_HITBOX = {
    halfWidth: 9,
    bottomOffset: 4,
    topOffset: 42,
  };

  // Ring geometry paired with peak jump height (86.29 px -> clownBottom 90.29, clownTop 128.29):
  // Big ring:     bottom rim 24..36, top rim 132..144 -> safe y in (32, 90)
  // Small ring:   bottom rim 37..47, top rim 133..143 -> safe y in (43, 91)
  // Bobbing ring: centerY oscillates smoothly around 86 +/- bobAmp
  const RING_TYPES = {
    big: {
      radiusX: 18,
      radiusY: 54,
      centerY: 84,
      rimThickness: 6,
      score: 100,
      bonus: 0,
      speedMultiplier: 1,
    },
    small: {
      radiusX: 15,
      radiusY: 48,
      centerY: 90,
      rimThickness: 5,
      score: 300,
      bonus: 200,
      speedMultiplier: 1.15,
    },
    bobbing: {
      radiusX: 17,
      radiusY: 52,
      centerY: 86,
      rimThickness: 5,
      score: 250,
      bonus: 0,
      speedMultiplier: 0.96,
    },
  };

  const POT_SPECS = {
    single: { halfWidth: 10, height: 24, score: 200 },
    wide: { halfWidth: 24, height: 26, score: 350 },
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function approach(current, target, delta) {
    if (current < target) return Math.min(current + delta, target);
    if (current > target) return Math.max(current - delta, target);
    return target;
  }

  function getStageConfig(stageNumber) {
    return CircusLevels.getStageConfig(stageNumber);
  }

  function createStagePots(config) {
    return config.pots.map((entry, index) => {
      const kind = entry.kind === 'wide' ? 'wide' : 'single';
      const spec = POT_SPECS[kind];
      return {
        id: index + 1,
        kind,
        x: START_X + entry.meter * PIXELS_PER_METER,
        halfWidth: spec.halfWidth,
        height: spec.height,
        score: spec.score,
        cleared: false,
      };
    });
  }

  function createRing(id, x, kind, stageOrConfig, extra = {}) {
    const config = typeof stageOrConfig === 'object' ? stageOrConfig : getStageConfig(stageOrConfig || 1);
    const normalizedKind = RING_TYPES[kind] ? kind : 'big';
    const spec = RING_TYPES[normalizedKind];
    const baseCenterY = extra.centerY || spec.centerY;
    const bobAmp = normalizedKind === 'bobbing' ? (extra.bobAmp || 18) : 0;
    const bobSpeed = normalizedKind === 'bobbing' ? (extra.bobSpeed || 2.6) : 0;
    const bobPhase = Number.isFinite(extra.bobPhase) ? extra.bobPhase : id * 1.1;

    return {
      id,
      kind: normalizedKind,
      x,
      baseCenterY,
      centerY: baseCenterY,
      bobAmp,
      bobSpeed,
      bobPhase,
      radiusX: spec.radiusX,
      radiusY: spec.radiusY,
      rimThickness: spec.rimThickness,
      speed: config.ringSpeed * spec.speedMultiplier,
      score: spec.score,
      bonus: spec.bonus,
      hasBonus: normalizedKind === 'small',
      bonusCollected: false,
      cleared: false,
      clearGlow: 0,
      fading: false,
      alpha: 1,
    };
  }

  function getTargetCameraX(clownX, stageLength) {
    return clamp(clownX - 138, 0, Math.max(0, stageLength + 150 - VIEW_WIDTH));
  }

  function createGame(options = {}) {
    const config = getStageConfig(options.stage || 1);
    const stageMeters = config.meters;
    const stageLength = stageMeters * PIXELS_PER_METER;
    const lives = Number.isInteger(options.lives) ? Math.max(1, options.lives) : 3;
    const score = Number.isFinite(options.score) ? Math.max(0, Math.floor(options.score)) : 0;
    const status = options.status || 'ready';
    const clownX = START_X;
    const cameraX = getTargetCameraX(clownX, stageLength);
    const firstRingX = cameraX + VIEW_WIDTH - 92;

    const practiceMode = Boolean(options.practiceMode);

    return {
      status, // 'ready' | 'playing' | 'paused' | 'hurt' | 'stageClear' | 'gameOver'
      practiceMode,
      stage: config.stage,
      stageName: config.name,
      stageSubtitle: config.subtitle,
      stageStars: config.stars,
      stageMeters,
      stageLength,
      timeLimit: config.timeLimit,
      timeLeft: config.timeLimit,
      score,
      lives,
      ringsCleared: Math.max(0, Math.floor(options.ringsCleared || 0)),
      streak: 0,
      bestStreak: Math.max(0, Math.floor(options.bestStreak || 0)),
      time: 0,
      stageTime: 0,
      podiumX: START_X + stageLength,
      cameraX,
      clown: {
        x: clownX,
        y: 0,
        vx: 0,
        vy: 0,
        launchVx: 0,
        facing: 1,
        grounded: true,
        wheelAngle: 0,
        wheelOmega: 0,
        squash: 0,
        jumpBuffer: 0,
        coyoteTimer: COYOTE_TIME,
        invulnerable: 0,
      },
      rings: [createRing(1, firstRingX, 'big', config)],
      nextRingId: 2,
      patternIndex: 0,
      spawnTimer: config.spawnInterval * 0.85,
      pots: createStagePots(config),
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
      return createGame({ stage: state.stage, status: 'playing', practiceMode: state.practiceMode });
    }
    return cloneState(state);
  }

  function selectStage(stageNumber, autoStart = false, practiceMode = false) {
    return createGame({
      stage: stageNumber,
      status: autoStart ? 'playing' : 'ready',
      practiceMode,
    });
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

  function restartGame(stageNumber, practiceMode = false) {
    return createGame({ stage: stageNumber || 1, status: 'playing', practiceMode });
  }

  function nextStageState(state) {
    return createGame({
      stage: state.stage + 1,
      lives: state.lives,
      score: state.score,
      ringsCleared: state.ringsCleared,
      bestStreak: state.bestStreak,
      practiceMode: Boolean(state.practiceMode),
      status: 'playing',
    });
  }

  function getRemainingMeters(state) {
    const progress = clamp((state.clown.x - START_X) / state.stageLength, 0, 1);
    return Math.max(0, Math.ceil((1 - progress) * state.stageMeters));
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
    const halfWidth = pot.halfWidth || POT_SPECS.single.halfWidth;
    const height = pot.height || POT_SPECS.single.height;
    const dx = Math.abs(clown.x - pot.x);
    if (dx > CLOWN_HITBOX.halfWidth + halfWidth) {
      return { hit: false, cleared: false };
    }

    const clownBottom = clown.y + CLOWN_HITBOX.bottomOffset;
    if (clownBottom <= height) {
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
      const speed = 44 + (i % 3) * 24;
      next.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 24,
        color,
        ttl: 0.46,
        maxTtl: 0.46,
      });
    }
  }

  function addDustPuff(next, x, count) {
    for (let i = 0; i < count; i += 1) {
      const dir = i % 2 === 0 ? -1 : 1;
      next.particles.push({
        x: x + dir * 4,
        y: 3,
        vx: dir * (22 + i * 10),
        vy: 18 + (i % 2) * 14,
        color: '#f2cfa0',
        ttl: 0.28,
        maxTtl: 0.28,
      });
    }
  }

  function triggerHurt(next, reason, hitRing) {
    if (!next.practiceMode) {
      next.lives -= 1;
    }
    next.streak = 0;
    next.clown.vx = 0;
    next.clown.vy = 0;
    next.clown.jumpBuffer = 0;
    next.status = 'hurt';
    next.hurtTimer = HURT_FREEZE_TIME;
    if (hitRing) {
      hitRing.fading = true;
    }
    next.events.push({ type: 'hurt', reason: reason || 'fire', lives: next.lives });
    addPopup(next, next.clown.x, next.clown.y + 58, reason === 'timeout' ? '超时!' : '哎呀!', 'danger');
  }

  function spawnPattern(next, config, spawnX) {
    const pattern = config.patterns[next.patternIndex % config.patterns.length];
    next.patternIndex += 1;

    if (pattern.type === 'double') {
      const kinds = pattern.kinds || ['big', 'big'];
      const gap = pattern.gap || 160;
      const r1 = createRing(next.nextRingId++, spawnX, kinds[0], config, {
        bobAmp: pattern.bobAmp,
        bobSpeed: pattern.bobSpeed,
        bobPhase: 0,
      });
      const r2 = createRing(next.nextRingId++, spawnX + gap, kinds[1], config, {
        bobAmp: pattern.bobAmp,
        bobSpeed: pattern.bobSpeed,
        bobPhase: Math.PI,
      });
      // Match twin-ring speeds so their relative spacing remains readable and fair.
      const pairSpeed = Math.min(r1.speed, r2.speed);
      r1.speed = pairSpeed;
      r2.speed = pairSpeed;
      next.rings.push(r1, r2);
      return config.spawnInterval * 1.35;
    }

    next.rings.push(
      createRing(next.nextRingId++, spawnX, pattern.kind || 'big', config, {
        bobAmp: pattern.bobAmp,
        bobSpeed: pattern.bobSpeed,
      })
    );
    return config.spawnInterval;
  }

  function stepGame(state, input = {}, rawDt = 1 / 60) {
    const dt = clamp(Number.isFinite(rawDt) ? rawDt : 1 / 60, 0, 0.05);
    const next = cloneState(state);
    const config = getStageConfig(next.stage);

    // Update floating popups & particles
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
        y: Math.max(0, p.y + p.vy * dt),
        vy: p.vy - 220 * dt,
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
          next.clown.x = Math.max(START_X - 24, next.clown.x - 36);
          next.clown.y = 0;
          next.clown.vx = 0;
          next.clown.vy = 0;
          next.clown.launchVx = 0;
          next.clown.grounded = true;
          next.clown.invulnerable = INVULNERABLE_TIME;
          if (next.timeLeft <= 0) {
            next.timeLeft = Math.min(config.timeLimit, 25);
          }
          // Step cleanly behind any fire pot right underfoot
          for (const pot of next.pots) {
            if (Math.abs(next.clown.x - pot.x) < (pot.halfWidth || 10) + 34) {
              next.clown.x = Math.max(START_X - 24, pot.x - (pot.halfWidth || 10) - 42);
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
    if (!next.practiceMode) {
      next.timeLeft = Math.max(0, next.timeLeft - dt);
      if (next.timeLeft <= 0) {
        triggerHurt(next, 'timeout');
        return next;
      }
    }

    const clown = next.clown;
    if (clown.invulnerable > 0) {
      clown.invulnerable = Math.max(0, clown.invulnerable - dt);
    }

    // Spring squash/stretch smoothly back to neutral
    clown.squash += (0 - clown.squash) * Math.min(1, 14 * dt);
    if (Math.abs(clown.squash) < 0.005) clown.squash = 0;

    // Jump buffering & coyote time (processed before ground braking so takeoff preserves run-up speed)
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
      clown.launchVx = clown.vx;
      clown.grounded = false;
      clown.jumpBuffer = 0;
      clown.coyoteTimer = 0;
      clown.squash = 0.16; // upward spring stretch on launch
      addDustPuff(next, clown.x, 3);
      next.events.push({ type: 'jump' });
    }

    // Horizontal unicycle physics:
    // Grounded: responsive pedaling & braking.
    // Airborne: conservation of horizontal momentum (launchVx) with tiny realistic body-lean nudge only!
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (clown.grounded) {
      if (moveDir > 0) {
        const accel = clown.vx < 0 ? CLOWN_ACCEL_GROUND * 1.4 : CLOWN_ACCEL_GROUND;
        clown.vx = approach(clown.vx, CLOWN_SPEED_RIGHT, accel * dt);
        clown.facing = 1;
      } else if (moveDir < 0) {
        const accel = clown.vx > 0 ? CLOWN_ACCEL_GROUND * 1.4 : CLOWN_ACCEL_GROUND;
        clown.vx = approach(clown.vx, -CLOWN_SPEED_LEFT, accel * dt);
        clown.facing = -1;
      } else {
        clown.vx = approach(clown.vx, 0, CLOWN_FRICTION_GROUND * dt);
      }
    } else if (moveDir !== 0) {
      const minAirVx = Math.max(-CLOWN_SPEED_LEFT, clown.launchVx - AIR_LEAN_MAX_DELTA);
      const maxAirVx = Math.min(CLOWN_SPEED_RIGHT, clown.launchVx + AIR_LEAN_MAX_DELTA);
      clown.vx = clamp(clown.vx + moveDir * AIR_LEAN_ACCEL * dt, minAirVx, maxAirVx);
    }

    // Integrate ballistic parabola (variable jump height via early jump release)
    const prevY = clown.y;
    const prevVy = clown.vy;
    clown.x += clown.vx * dt;
    if (!clown.grounded) {
      const jumpReleasedEarly = input.jumpHeld === false && clown.vy > 140;
      const g = jumpReleasedEarly ? JUMP_CUT_GRAVITY : GRAVITY;
      clown.vy -= g * dt;
      clown.y += clown.vy * dt;
      // Wheel spins freely in midair by angular inertia
      clown.wheelOmega *= Math.pow(0.45, dt);
      clown.wheelAngle += clown.wheelOmega * dt;
    } else {
      clown.wheelOmega = clown.vx / 10;
      clown.wheelAngle += clown.wheelOmega * dt;
    }

    // Arena boundaries & podium landing
    const minX = 36;
    const podiumLeft = next.podiumX - PODIUM_HALF_WIDTH;
    const podiumRight = next.podiumX + PODIUM_HALF_WIDTH;
    next.atPodiumFront = false;

    if (clown.x < minX) {
      clown.x = minX;
      clown.vx = 0;
    }

    const overPodium = clown.x >= podiumLeft - 4 && clown.x <= podiumRight + 4;
    if (overPodium && prevY >= PODIUM_HEIGHT - 10 && clown.y <= PODIUM_HEIGHT && clown.vy <= 0) {
      const timeBonus = Math.ceil(next.timeLeft) * 20;
      const stageBonus = 500 + next.stage * 200 + timeBonus;
      clown.x = next.podiumX;
      clown.y = PODIUM_HEIGHT;
      clown.vx = 0;
      clown.vy = 0;
      clown.grounded = true;
      clown.squash = -0.18;
      next.score += stageBonus;
      next.status = 'stageClear';
      next.clearTimer = STAGE_CLEAR_PAUSE;
      next.events.push({ type: 'stageClear', stage: next.stage, bonus: stageBonus });
      addPopup(next, next.podiumX, PODIUM_HEIGHT + 72, `过关 +${stageBonus}`, 'stage');
      addSparkles(next, next.podiumX, PODIUM_HEIGHT + 44, 14, '#ffd166');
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

    // Ground landing with realistic suspension squash & dust puff
    if (!clown.grounded && clown.y <= 0) {
      clown.y = 0;
      clown.vy = 0;
      clown.grounded = true;
      const impact = clamp(Math.abs(prevVy) / 520, 0.08, 1);
      clown.squash = -0.22 * impact;
      addDustPuff(next, clown.x, 4);
      next.events.push({ type: 'land', impact });
    } else if (clown.y < 0) {
      clown.y = 0;
      clown.vy = 0;
      clown.grounded = true;
    }

    // Smooth camera follow
    const targetCamX = getTargetCameraX(clown.x, next.stageLength);
    const camLerp = 1 - Math.exp(-8.5 * dt);
    next.cameraX += (targetCamX - next.cameraX) * camLerp;

    // Move, oscillate bobbing rings, glow & prune
    for (const ring of next.rings) {
      ring.x -= ring.speed * dt;
      if (ring.bobAmp > 0) {
        ring.centerY = ring.baseCenterY + Math.sin(next.time * ring.bobSpeed + ring.bobPhase) * ring.bobAmp;
      }
      if (ring.clearGlow > 0) {
        ring.clearGlow = Math.max(0, ring.clearGlow - dt * 2.2);
      }
      if (ring.fading) {
        ring.alpha = Math.max(0, ring.alpha - dt * 3.5);
      }
    }
    next.rings = next.rings.filter((ring) => ring.x >= next.cameraX - 110 && ring.alpha > 0.02);

    // Spawn stage patterns with fair anti-overlap checks
    next.spawnTimer -= dt;
    if (next.spawnTimer <= 0 && clown.x < next.podiumX - 180) {
      const spawnX = Math.min(next.podiumX - 60, next.cameraX + VIEW_WIDTH + 48);
      const tooCloseToRing = next.rings.some(
        (ring) => !ring.fading && Math.abs(ring.x - spawnX) < config.minRingGap
      );
      const conflictsWithPot = next.pots.some(
        (pot) => Math.abs(pot.x - spawnX) < (pot.halfWidth || 10) + 46
      );
      if (!tooCloseToRing && !conflictsWithPot && spawnX > clown.x + 170) {
        next.spawnTimer = spawnPattern(next, config, spawnX);
      } else {
        next.spawnTimer = 0.25;
      }
    }

    // Check fire ring interactions (invulnerable passes don't award cheese points)
    for (const ring of next.rings) {
      const result = checkRingInteraction(clown, ring);
      if (result.hit && clown.invulnerable <= 0) {
        triggerHurt(next, 'fire', ring);
        return next;
      }
      if (result.cleared && clown.invulnerable <= 0) {
        ring.cleared = true;
        ring.clearGlow = 1;
        next.ringsCleared += 1;
        next.streak += 1;
        if (next.streak > next.bestStreak) next.bestStreak = next.streak;
        const streakBonus = next.streak >= 3 ? Math.min(200, (next.streak - 2) * 50) : 0;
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
        triggerHurt(next, 'fire');
        return next;
      }
      if (result.cleared && clown.invulnerable <= 0) {
        pot.cleared = true;
        next.score += pot.score;
        next.events.push({ type: 'clearPot', points: pot.score });
        addPopup(next, pot.x, 56, pot.kind === 'wide' ? `+${pot.score} 飞跃!` : `+${pot.score}`, 'gold');
        addSparkles(next, pot.x, 30, pot.kind === 'wide' ? 9 : 6, '#ffd166');
      }
    }

    return next;
  }

  return {
    VIEW_WIDTH,
    VIEW_HEIGHT,
    GROUND_Y,
    PIXELS_PER_METER,
    START_X,
    PODIUM_HALF_WIDTH,
    PODIUM_HEIGHT,
    CLOWN_SPEED_RIGHT,
    CLOWN_SPEED_LEFT,
    JUMP_VELOCITY,
    GRAVITY,
    RING_TYPES,
    POT_SPECS,
    getStageConfig,
    createGame,
    createRing,
    selectStage,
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
