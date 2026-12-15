(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SnakeCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";
  const DEFAULT_ROWS = 16;
  const DEFAULT_COLS = 16;
  const DIRECTIONS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };

  function isValidDirection(direction) {
    return Object.prototype.hasOwnProperty.call(DIRECTIONS, direction);
  }

  function isOpposite(a, b) {
    return (
      (a === "up" && b === "down") ||
      (a === "down" && b === "up") ||
      (a === "left" && b === "right") ||
      (a === "right" && b === "left")
    );
  }

  function pointsEqual(a, b) {
    return a.x === b.x && a.y === b.y;
  }

  function cloneSnake(snake) {
    return snake.map((segment) => ({ x: segment.x, y: segment.y }));
  }

  function createInitialSnake(rows, cols) {
    const length = Math.max(2, Math.min(3, cols));
    const y = Math.floor(rows / 2);
    const tailStart = Math.max(0, Math.floor(cols / 2) - (length - 1));
    const snake = [];

    for (let i = 0; i < length; i += 1) {
      snake.push({ x: tailStart + (length - 1 - i), y });
    }

    return snake;
  }

  function listEmptyCells(rows, cols, snake, extraOccupied = []) {
    const occupied = new Set(snake.map((segment) => `${segment.x}:${segment.y}`));
    extraOccupied.forEach((p) => occupied.add(`${p.x}:${p.y}`));
    const cells = [];

    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const key = `${x}:${y}`;
        if (!occupied.has(key)) {
          cells.push({ x, y });
        }
      }
    }

    return cells;
  }

  function placeFood(rows, cols, snake, randomFn = Math.random) {
    const empties = listEmptyCells(rows, cols, snake);
    if (empties.length === 0) {
      return null;
    }

    const rawIndex = Math.floor(randomFn() * empties.length);
    const index = Math.max(0, Math.min(empties.length - 1, rawIndex));
    return empties[index];
  }

  function randInt(min, max, randomFn) {
    const raw = Math.floor(randomFn() * (max - min + 1));
    return min + Math.max(0, Math.min(max - min, raw));
  }

  function makeChallenge(mode, round, randomFn = Math.random) {
    if (mode === "sequence") {
      const steps = [2, 3, 5, 4];
      const base = steps[Math.floor(round / 5) % steps.length];
      const idx = (round % 5) + 1;
      const answer = base * idx;
      const distractors = [];
      for (const delta of [1, -1, 2, -2, base + 1, 3]) {
        const cand = answer + delta;
        if (cand > 0 && cand !== answer && cand % base !== 0 && !distractors.includes(cand)) {
          distractors.push(cand);
        }
        if (distractors.length >= 2) break;
      }
      return {
        prompt: `📈 ${base} 的倍数第 ${idx} 个：请吃「${answer}」`,
        expr: `${base} × ${idx}`,
        answer,
        distractors,
      };
    }

    // mode === "math": Grade 2-3 addition, subtraction, multiplication
    const kind = round % 3;
    let expr, answer;
    if (kind === 0) {
      const a = randInt(6, 28, randomFn);
      const b = randInt(5, 22, randomFn);
      expr = `${a} + ${b}`;
      answer = a + b;
    } else if (kind === 1) {
      const b = randInt(6, 19, randomFn);
      const ans = randInt(5, 25, randomFn);
      const a = b + ans;
      expr = `${a} - ${b}`;
      answer = ans;
    } else {
      const a = randInt(2, 9, randomFn);
      const b = randInt(2, 9, randomFn);
      expr = `${a} × ${b}`;
      answer = a * b;
    }
    const distractors = [];
    for (const delta of [2, -2, 3, -1, 4, -3, 5, 1]) {
      const cand = answer + delta;
      if (cand > 0 && cand !== answer && !distractors.includes(cand)) {
        distractors.push(cand);
      }
      if (distractors.length >= 2) break;
    }
    return {
      prompt: `🔢 口算目标：${expr} = ?`,
      expr,
      answer,
      distractors,
    };
  }

  function placeChallengeFoods(rows, cols, snake, challenge, randomFn = Math.random) {
    const targetPos = placeFood(rows, cols, snake, randomFn);
    if (!targetPos) return [];
    const foods = [{ x: targetPos.x, y: targetPos.y, value: challenge.answer, isTarget: true }];
    for (const val of challenge.distractors) {
      const empties = listEmptyCells(rows, cols, snake, foods);
      if (!empties.length) break;
      const idx = Math.max(0, Math.min(empties.length - 1, Math.floor(randomFn() * empties.length)));
      foods.push({ x: empties[idx].x, y: empties[idx].y, value: val, isTarget: false });
    }
    return foods;
  }

  function createInitialState(options = {}) {
    const rows = Number.isInteger(options.rows) ? options.rows : DEFAULT_ROWS;
    const cols = Number.isInteger(options.cols) ? options.cols : DEFAULT_COLS;
    const mode = ["classic", "math", "sequence"].includes(options.mode)
      ? options.mode
      : "classic";
    const wrapWalls = Boolean(options.wrapWalls);
    const randomFn = typeof options.randomFn === "function" ? options.randomFn : Math.random;
    const snake = createInitialSnake(rows, cols);

    if (mode === "classic") {
      return {
        rows,
        cols,
        mode,
        wrapWalls,
        snake,
        direction: "right",
        pendingDirection: null,
        pendingDirections: [],
        food: placeFood(rows, cols, snake, randomFn),
        foods: [],
        challenge: null,
        round: 0,
        lastEvent: null,
        score: 0,
        gameOver: false,
        won: false,
        paused: false,
      };
    }

    const challenge = makeChallenge(mode, 0, randomFn);
    const foods = placeChallengeFoods(rows, cols, snake, challenge, randomFn);
    return {
      rows,
      cols,
      mode,
      wrapWalls,
      snake,
      direction: "right",
      pendingDirection: null,
      pendingDirections: [],
      food: foods[0] || null,
      foods,
      challenge,
      round: 0,
      lastEvent: null,
      score: 0,
      gameOver: false,
      won: false,
      paused: false,
    };
  }

  function getQueue(state) {
    if (Array.isArray(state.pendingDirections)) {
      return state.pendingDirections.slice();
    }
    return state.pendingDirection ? [state.pendingDirection] : [];
  }

  function queueDirection(state, direction) {
    if (state.gameOver || !isValidDirection(direction)) {
      return state;
    }

    const queue = getQueue(state);
    if (queue.length >= 2) {
      return state;
    }

    const baseDirection = queue.length > 0 ? queue[queue.length - 1] : state.direction;
    if (baseDirection === direction || isOpposite(baseDirection, direction)) {
      return state;
    }

    queue.push(direction);
    return {
      ...state,
      pendingDirection: queue[0] || null,
      pendingDirections: queue,
    };
  }

  function togglePause(state) {
    if (state.gameOver) {
      return state;
    }

    return {
      ...state,
      paused: !state.paused,
    };
  }

  function collidesWithSnake(point, snake) {
    return snake.some((segment) => pointsEqual(segment, point));
  }

  function isOutOfBounds(point, rows, cols) {
    return point.x < 0 || point.y < 0 || point.x >= cols || point.y >= rows;
  }

  function stepGame(state, randomFn = Math.random) {
    if (state.gameOver || state.paused) {
      return state;
    }

    const mode = state.mode || "classic";
    const queue = getQueue(state);
    const direction = queue.length > 0 ? queue.shift() : state.direction;
    const nextPending = queue[0] || null;
    const movement = DIRECTIONS[direction] || DIRECTIONS.right;
    const head = state.snake[0];
    let nextHead = {
      x: head.x + movement.x,
      y: head.y + movement.y,
    };

    if (isOutOfBounds(nextHead, state.rows, state.cols)) {
      if (state.wrapWalls) {
        nextHead = {
          x: (nextHead.x + state.cols) % state.cols,
          y: (nextHead.y + state.rows) % state.rows,
        };
      } else {
        return {
          ...state,
          direction,
          pendingDirection: null,
          pendingDirections: [],
          gameOver: true,
          won: false,
        };
      }
    }

    const hitChallengeFood =
      mode !== "classic" && Array.isArray(state.foods)
        ? state.foods.find((f) => pointsEqual(nextHead, f))
        : null;
    const eatingTarget =
      mode === "classic"
        ? Boolean(state.food && pointsEqual(nextHead, state.food))
        : Boolean(hitChallengeFood && hitChallengeFood.isTarget);
    const eatingWrong = Boolean(hitChallengeFood && !hitChallengeFood.isTarget);

    const bodyForCollision = eatingTarget ? state.snake : state.snake.slice(0, -1);

    if (collidesWithSnake(nextHead, bodyForCollision)) {
      return {
        ...state,
        direction,
        pendingDirection: null,
        pendingDirections: [],
        gameOver: true,
        won: false,
      };
    }

    let nextSnake = [{ x: nextHead.x, y: nextHead.y }, ...cloneSnake(state.snake)];
    if (!eatingTarget) {
      nextSnake.pop();
    }
    if (eatingWrong && nextSnake.length > 2) {
      nextSnake = nextSnake.slice(0, -1);
    }

    let food = state.food;
    let foods = state.foods || [];
    let challenge = state.challenge || null;
    let round = state.round || 0;
    let lastEvent = null;
    let score = state.score;
    let gameOver = state.gameOver;
    let won = Boolean(state.won);

    if (mode === "classic") {
      if (eatingTarget) {
        score += 1;
        lastEvent = { type: "good" };
        food = placeFood(state.rows, state.cols, nextSnake, randomFn);
        if (food === null) {
          gameOver = true;
          won = true;
        }
      }
    } else if (eatingTarget) {
      score += mode === "math" ? 3 : 2;
      round += 1;
      lastEvent = {
        type: "good",
        text: `✅ 答对啦！${challenge.expr} = ${challenge.answer}`,
      };
      challenge = makeChallenge(mode, round, randomFn);
      foods = placeChallengeFoods(state.rows, state.cols, nextSnake, challenge, randomFn);
      food = foods[0] || null;
      if (!food) {
        gameOver = true;
        won = true;
      }
    } else if (eatingWrong) {
      lastEvent = {
        type: "wrong",
        text: `💡 吃到 ${hitChallengeFood.value} ≠ ${challenge.answer}（${challenge.expr} = ${challenge.answer}），继续找 ${challenge.answer}！`,
      };
      foods = placeChallengeFoods(state.rows, state.cols, nextSnake, challenge, randomFn);
      food = foods[0] || null;
    }

    return {
      ...state,
      snake: nextSnake,
      direction,
      pendingDirection: nextPending,
      pendingDirections: queue,
      food,
      foods,
      challenge,
      round,
      lastEvent,
      score,
      gameOver,
      won,
    };
  }

  function restart(state, randomFn = Math.random) {
    return createInitialState({
      rows: state.rows,
      cols: state.cols,
      mode: state.mode || "classic",
      wrapWalls: Boolean(state.wrapWalls),
      randomFn,
    });
  }

  return {
    createInitialState,
    queueDirection,
    stepGame,
    togglePause,
    placeFood,
    makeChallenge,
    restart,
  };
});
