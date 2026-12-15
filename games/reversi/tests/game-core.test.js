const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../game-core");
const { BLACK, WHITE } = C;

test("opening, immutable moves, illegal cells and boundaries", () => {
  const s = C.createGame();
  assert.deepEqual(C.legalMoves(s.board, BLACK), [19, 26, 37, 44]);
  for (const i of [-1, 64, 27, 0, 4.5]) assert.equal(C.play(s, i), s);
  const next = C.play(s, 19);
  assert.equal(next.turn, WHITE);
  assert.equal(s.board[27], WHITE);
  assert.equal(next.board[27], BLACK);
  assert.deepEqual(C.score(next.board), { black: 4, white: 1, winner: BLACK });
  const edge = Array(64).fill(0);
  edge[8] = WHITE;
  edge[9] = BLACK;
  assert.deepEqual(C.flips(edge, 7, BLACK), []);
});

test("captures eight directions and stops at gaps", () => {
  const board = Array(64).fill(0);
  const offsets = [-9, -8, -7, -1, 1, 7, 8, 9];
  for (const offset of offsets) {
    board[27 + offset] = WHITE;
    board[27 + offset * 2] = BLACK;
  }
  assert.deepEqual(C.flips(board, 27, BLACK), offsets.map((v) => v + 27));
  board[25] = 0;
  assert.equal(C.flips(board, 27, BLACK).length, 7);
});

test("automatic pass, multiple flips, terminal lock even with vacant cells", () => {
  const board = Array(64).fill(0);
  board.splice(0, 8, BLACK, WHITE, WHITE, 0, BLACK, WHITE, 0, 0);
  const again = C.play({ ...C.createGame(), board }, 3);
  assert.equal(again.passed, WHITE);
  assert.equal(again.turn, BLACK);
  assert.equal(C.score(again.board).black, 5);
  const end = C.play(again, 6);
  assert.equal(end.over, true);
  assert.equal(end.turn, null);
  assert.equal(C.play(end, 7), end);
  assert.equal(C.chooseMove(end), null);
  assert.equal(C.score(end.board).winner, BLACK);
  assert.equal(C.score([BLACK, WHITE]).winner, 0);
});

test("AI completes a legal game without stalling", () => {
  let state = C.createGame();
  for (let ply = 0; ply < 60 && !state.over; ply++) {
    const move = C.chooseMove(state);
    assert.ok(C.legalMoves(state.board, state.turn).includes(move));
    state = C.play(state, move);
  }
  assert.ok(state.over);
});

test("6x6 board plays to completion and 3-tier AI + explainHint work", () => {
  let s6 = C.createGame(6);
  assert.equal(s6.board.length, 36);
  assert.equal(C.legalMoves(s6.board, BLACK).length, 4);
  const h = C.explainHint(s6);
  assert(h && C.legalMoves(s6.board, BLACK).includes(h.index));
  for (let ply = 0; ply < 40 && !s6.over; ply++) {
    const m = C.chooseMove(s6, ply % 2 === 0 ? "easy" : "hard");
    assert(C.legalMoves(s6.board, s6.turn).includes(m));
    s6 = C.play(s6, m);
  }
  assert.equal(s6.over, true);
});
