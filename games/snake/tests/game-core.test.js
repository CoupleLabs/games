const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createInitialState,
  queueDirection,
  stepGame,
  placeFood,
} = require("../game-core.js");

function snakeIncludes(snake, point) {
  return snake.some((segment) => segment.x === point.x && segment.y === point.y);
}

test("createInitialState creates snake and food on empty cell", () => {
  const state = createInitialState({ rows: 8, cols: 8, randomFn: () => 0 });

  assert.equal(state.snake.length, 3);
  assert.equal(state.score, 0);
  assert.equal(state.gameOver, false);
  assert.equal(state.direction, "right");
  assert.equal(snakeIncludes(state.snake, state.food), false);
});

test("queueDirection blocks immediate reverse direction", () => {
  const state = createInitialState({ rows: 8, cols: 8, randomFn: () => 0 });
  const reversed = queueDirection(state, "left");
  const turned = queueDirection(state, "up");

  assert.equal(reversed.pendingDirection, null);
  assert.equal(turned.pendingDirection, "up");
});

test("stepGame moves snake forward without growth when no food eaten", () => {
  const state = {
    rows: 6,
    cols: 6,
    snake: [
      { x: 3, y: 2 },
      { x: 2, y: 2 },
      { x: 1, y: 2 },
    ],
    direction: "right",
    pendingDirection: null,
    food: { x: 5, y: 5 },
    score: 0,
    gameOver: false,
    paused: false,
  };

  const next = stepGame(state, () => 0);

  assert.deepEqual(next.snake, [
    { x: 4, y: 2 },
    { x: 3, y: 2 },
    { x: 2, y: 2 },
  ]);
  assert.equal(next.score, 0);
  assert.equal(next.food.x, 5);
  assert.equal(next.food.y, 5);
});

test("stepGame grows snake, increments score, and respawns food", () => {
  const state = {
    rows: 6,
    cols: 6,
    snake: [
      { x: 3, y: 2 },
      { x: 2, y: 2 },
      { x: 1, y: 2 },
    ],
    direction: "right",
    pendingDirection: null,
    food: { x: 4, y: 2 },
    score: 0,
    gameOver: false,
    paused: false,
  };

  const next = stepGame(state, () => 0);

  assert.equal(next.snake.length, 4);
  assert.equal(next.score, 1);
  assert.equal(snakeIncludes(next.snake, next.food), false);
});

test("stepGame sets gameOver on wall collision", () => {
  const state = {
    rows: 4,
    cols: 4,
    snake: [
      { x: 3, y: 1 },
      { x: 2, y: 1 },
      { x: 1, y: 1 },
    ],
    direction: "right",
    pendingDirection: null,
    food: { x: 0, y: 0 },
    score: 0,
    gameOver: false,
    paused: false,
  };

  const next = stepGame(state, () => 0);
  assert.equal(next.gameOver, true);
});

test("stepGame sets gameOver on self collision", () => {
  const state = {
    rows: 5,
    cols: 5,
    snake: [
      { x: 2, y: 2 },
      { x: 2, y: 3 },
      { x: 1, y: 3 },
      { x: 1, y: 2 },
      { x: 1, y: 1 },
      { x: 2, y: 1 },
    ],
    direction: "left",
    pendingDirection: null,
    food: { x: 4, y: 4 },
    score: 0,
    gameOver: false,
    paused: false,
  };

  const next = stepGame(state, () => 0);
  assert.equal(next.gameOver, true);
});

test("placeFood returns null when board is full", () => {
  const snake = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: 1, y: 1 },
  ];

  assert.equal(placeFood(2, 2, snake, () => 0), null);
});

test("queuing up then left in one tick turns up then left without self-collision", () => {
  let state = createInitialState({ rows: 8, cols: 8, randomFn: () => 0 });
  state = { ...state, food: { x: 0, y: 0 } };
  state = queueDirection(state, "up");
  state = queueDirection(state, "left");

  const step1 = stepGame(state, () => 0);
  assert.equal(step1.gameOver, false);
  assert.equal(step1.direction, "up");

  const step2 = stepGame(step1, () => 0);
  assert.equal(step2.gameOver, false);
  assert.equal(step2.direction, "left");
});

test("filling the entire board sets won and gameOver", () => {
  const state = {
    rows: 2,
    cols: 2,
    snake: [
      { x: 0, y: 0 },
      { x: 0, y: 1 },
      { x: 1, y: 1 },
    ],
    direction: "right",
    pendingDirection: null,
    pendingDirections: [],
    food: { x: 1, y: 0 },
    score: 0,
    gameOver: false,
    won: false,
    paused: false,
  };
  const next = stepGame(state, () => 0);
  assert.equal(next.gameOver, true);
  assert.equal(next.won, true);
});

test("math and sequence modes spawn numbered targets, handle wrong distractors gently, and wrapWalls wraps edges", () => {
  let s = createInitialState({
    rows: 8,
    cols: 8,
    mode: "math",
    wrapWalls: true,
    randomFn: () => 0.3,
  });
  assert.equal(s.foods.length, 3);
  assert.equal(s.foods.filter((f) => f.isTarget).length, 1);

  // Place target right in front of head and verify +3 score & next round
  const head = s.snake[0];
  s = {
    ...s,
    foods: [
      { x: head.x + 1, y: head.y, value: s.challenge.answer, isTarget: true },
      { x: 0, y: 0, value: s.challenge.answer + 2, isTarget: false },
    ],
  };
  const afterGood = stepGame(s, () => 0.2);
  assert.equal(afterGood.score, 3);
  assert.equal(afterGood.round, 1);
  assert.equal(afterGood.lastEvent.type, "good");

  // Eating wrong distractor does not end game
  const h2 = afterGood.snake[0];
  const wrongPlaced = {
    ...afterGood,
    foods: [
      { x: 0, y: 7, value: afterGood.challenge.answer, isTarget: true },
      { x: h2.x + 1, y: h2.y, value: afterGood.challenge.answer + 5, isTarget: false },
    ],
  };
  const afterWrong = stepGame(wrongPlaced, () => 0.2);
  assert.equal(afterWrong.gameOver, false);
  assert.equal(afterWrong.lastEvent.type, "wrong");

  // wrapWalls wraps across right border
  const edge = {
    ...afterWrong,
    snake: [{ x: 7, y: 1 }, { x: 6, y: 1 }],
    direction: "right",
    foods: [{ x: 3, y: 3, value: 10, isTarget: true }],
  };
  const wrapped = stepGame(edge, () => 0.1);
  assert.equal(wrapped.gameOver, false);
  assert.equal(wrapped.snake[0].x, 0);
});
