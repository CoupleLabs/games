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
  const START_X = 88;
  const PODIUM_HALF_WIDTH = 28;
  const PODIUM_HEIGHT = 24;

  const CLOWN_SPEED_RIGHT = 152;
  const CLOWN_SPEED_LEFT = 126;
  const JUMP_VELOCITY = 440;
  const GRAVITY = 1080;
  const JUMP_BUFFER_TIME = 0.11;
  const COYOTE_TIME = 0.08;
  const HURT_FREEZE_TIME = 0.65;
  const INVULNERABLE_TIME = 1.6;
  const STAGE_CLEAR_PAUSE = 2.0;

  const CLOWN_HITBOX = {
    halfWidth: 10,
    bottomOffset: 4,
    topOffset: 46,
  };

  const RING_TYPES = {
    big: {
      radiusX: 18,
      radiusY: 58,
      centerY: 80,
      rimThickness: 6,
      score: 100,
      bonus: 0,
      speedMultiplier: 1,
    },
    small: {
      radiusX: 16,
      radiusY: 48,
      centerY: 84,
      rimThickness: 5,
      score: 300,
      bonus: 200,
      speedMultiplier: 1.18,
    },
  };

  const POT_HITBOX = {
    halfWidth: 11,
    height: 25,
    score: 200,
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function createStagePots(stage) {
    const pots = [];
    // Place fire pots at well-spaced intervals so Stage 1 begins purely with fire rings.
    const spacingMeters = stage === 1 ? 26 : stage === 2 ? 22 : 18;
    const firstMeter = stage === 1 ? 30 : 22;
    let id = 1;
    for (let meter = firstMeter; meter <= STAGE_METERS - 14; meter += spacingMeters) {
      pots.push({
        id: id++,
        x: START_X + meter * PIXELS_PER_METER,
        cleared: false,
      });
    }
    return pots;
  }

  function getRingSpawnInterval(stage) {
    return Math.max(1.55, 2.55 - (stage - 1) * 0.22);
  }

  function getRingBaseSpeed(stage) {
    return Math.min(138, 82 + (stage - 1) * 14);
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
    };
  }

  function computeCameraX(clownX) {
    return clamp(clownX - 132, 0, Math.max(0, STAGE_LENGTH + 140 - VIEW_WIDTH));
  }

  function createGame(options = {}) {
    const stage = Math.max(1, Math.floor(options.stage || 1));
    const lives = Number.isInteger(options.lives) ? Math.max(1, options.lives) : 3;
    const score = Number.isFinite(options.score) ? Math.max(0, Math.floor(options.score)) : 0;
    const status = options.status || 'ready';
    const clownX = START_X;
    const cameraX = computeCameraX(clownX);
    const firstRingX = cameraX + VIEW_WIDTH - 48;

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
      spawnTimer: getRingSpawnInterval(stage),
      pots: createStagePots(stage),
      hurtTimer: 0,
      clearTimer: 0,
      popups: [],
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
      const hitsBonus = ring.hasBonus && !ring.bonusCollected && clownTop >= ring.centerY - 10;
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
      ttl: 0.9,
      maxTtl: 0.9,
    });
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
    addPopup(next, next.clown.x, next.clown.y + 62, '哎呀!', 'danger');
  }

  function stepGame(state, input = {}, rawDt = 1 / 60) {
    const dt = clamp(Number.isFinite(rawDt) ? rawDt : 1 / 60, 0, 0.05);
    const next = cloneState(state);

    // Update floating score popups even during short transitions
    next.popups = next.popups
      .map((popup) => ({
        ...popup,
        y: popup.y + 28 * dt,
        ttl: popup.ttl - dt,
      }))
      .filter((popup) => popup.ttl > 0);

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
          // Clear rings directly overlapping the clown so respawn is fair
          next.rings = next.rings.filter((ring) => Math.abs(ring.x - next.clown.x) > 85);
          // Step slightly back if standing directly on a fire pot
          for (const pot of next.pots) {
            if (Math.abs(next.clown.x - pot.x) < 42) {
              next.clown.x = Math.max(START_X, pot.x - 52);
            }
          }
          next.cameraX = computeCameraX(next.clown.x);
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
    next.stageBonus = Math.max(200, Math.floor((1000 + (next.stage - 1) * 200) - next.stageTime * 12));

    const clown = next.clown;
    if (clown.invulnerable > 0) {
      clown.invulnerable = Math.max(0, clown.invulnerable - dt);
    }

    // Horizontal riding: back and forth across the carnival arena
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveDir > 0) {
      clown.vx = CLOWN_SPEED_RIGHT;
      clown.facing = 1;
    } else if (moveDir < 0) {
      clown.vx = -CLOWN_SPEED_LEFT;
      clown.facing = -1;
    } else if (clown.grounded) {
      clown.vx = 0;
    } else {
      // Gentle air damping so jump arcs carry momentum naturally
      clown.vx *= Math.pow(0.45, dt);
      if (Math.abs(clown.vx) < 4) clown.vx = 0;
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

    // Unicycle wheel spin
    clown.wheelAngle += (clown.vx * dt) / 10;

    // Arena horizontal boundaries & podium step
    const minX = 32;
    const podiumLeft = next.podiumX - PODIUM_HALF_WIDTH;
    const podiumRight = next.podiumX + PODIUM_HALF_WIDTH;
    next.atPodiumFront = false;

    if (clown.x < minX) {
      clown.x = minX;
      clown.vx = 0;
    }

    // Landing on top of the podium triggers stage clear!
    const overPodium = clown.x >= podiumLeft - 4 && clown.x <= podiumRight + 4;
    if (overPodium && prevY >= PODIUM_HEIGHT - 8 && clown.y <= PODIUM_HEIGHT && clown.vy <= 0) {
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
      next.cameraX = computeCameraX(clown.x);
      return next;
    }

    // Block riding through the front wall of the podium when on the ground
    if (clown.y < PODIUM_HEIGHT - 6 && clown.x > podiumLeft - CLOWN_HITBOX.halfWidth) {
      clown.x = podiumLeft - CLOWN_HITBOX.halfWidth;
      clown.vx = 0;
      next.atPodiumFront = true;
    } else if (clown.x > podiumRight) {
      clown.x = podiumRight;
      clown.vx = 0;
    }

    // Ground landing
    if (clown.y <= 0) {
      clown.y = 0;
      clown.vy = 0;
      clown.grounded = true;
    }

    // Smooth camera tracking
    next.cameraX = computeCameraX(clown.x);

    // Move & prune fire rings
    for (const ring of next.rings) {
      ring.x -= ring.speed * dt;
    }
    next.rings = next.rings.filter((ring) => ring.x >= next.cameraX - 110);

    // Spawn new fire rings ahead of the clown (unless already right at the podium)
    next.spawnTimer -= dt;
    if (next.spawnTimer <= 0 && clown.x < next.podiumX - 160) {
      const spawnX = Math.min(next.podiumX - 50, next.cameraX + VIEW_WIDTH + 46);
      const tooClose = next.rings.some((ring) => Math.abs(ring.x - spawnX) < 165);
      if (!tooClose && spawnX > clown.x + 150) {
        const isSmall = next.nextRingId % 4 === 0;
        next.rings.push(createRing(next.nextRingId, spawnX, isSmall ? 'small' : 'big', next.stage));
        next.nextRingId += 1;
        next.spawnTimer = getRingSpawnInterval(next.stage);
      } else {
        next.spawnTimer = 0.35;
      }
    }

    // Check fire ring collisions and clears
    for (const ring of next.rings) {
      const result = checkRingInteraction(clown, ring);
      if (result.hit && clown.invulnerable <= 0) {
        triggerHurt(next);
        return next;
      }
      if (result.cleared) {
        ring.cleared = true;
        next.ringsCleared += 1;
        next.streak += 1;
        const streakBonus = next.streak >= 3 ? 50 : 0;
        let gained = ring.score + streakBonus;
        if (result.bonus) {
          ring.bonusCollected = true;
          gained += ring.bonus;
          next.events.push({ type: 'bonus', points: gained });
          addPopup(next, ring.x, ring.centerY + 46, `+${gained} 奖励!`, 'bonus');
        } else {
          next.events.push({ type: 'clearRing', points: gained, streak: next.streak });
          const label = streakBonus > 0 ? `+${gained} 连跳!` : `+${gained}`;
          addPopup(next, ring.x, ring.centerY + 46, label, 'gold');
        }
        next.score += gained;
      } else if (result.bonus) {
        ring.bonusCollected = true;
        next.score += ring.bonus;
        next.events.push({ type: 'bonus', points: ring.bonus });
        addPopup(next, ring.x, ring.centerY + 52, `+${ring.bonus} 钱袋!`, 'bonus');
      }
    }

    // Check fire pot collisions and jumps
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
        addPopup(next, pot.x, 58, `+${POT_HITBOX.score}`, 'gold');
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
