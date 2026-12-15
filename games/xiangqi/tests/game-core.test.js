const test = require('node:test');
const assert = require('node:assert/strict');

const {
  ENDGAME_PUZZLES,
  createGame,
  createEndgame,
  createEmptyBoard,
  createPiece,
  explainPieceRule,
  isInCheck,
  getLegalMoves,
  getLegalMovesForPiece,
  makeMove,
  analyzeRepetition,
} = require('../game-core.js');

function makeCustomGame({ placements, sideToMove = 'red' }) {
  const board = createEmptyBoard();
  for (const item of placements) {
    board[item.row][item.col] = createPiece(item.side, item.type, item.id);
  }
  return createGame({ board, sideToMove });
}

function hasMove(moves, fromRow, fromCol, toRow, toCol) {
  return moves.some(
    (m) =>
      m.from.row === fromRow &&
      m.from.col === fromCol &&
      m.to.row === toRow &&
      m.to.col === toCol,
  );
}

test('createGame initializes standard board and red to move', () => {
  const game = createGame();

  assert.equal(game.board.length, 10);
  assert.equal(game.board[0].length, 9);
  assert.equal(game.sideToMove, 'red');
  assert.equal(game.status, 'playing');
  assert.equal(game.winner, null);
  assert.equal(game.board[9][4].type, 'king');
  assert.equal(game.board[9][4].side, 'red');
  assert.equal(game.board[0][4].type, 'king');
  assert.equal(game.board[0][4].side, 'black');
});

test('horse move is blocked by horse-leg', () => {
  const game = makeCustomGame({
    placements: [
      { row: 9, col: 4, side: 'red', type: 'king' },
      { row: 0, col: 4, side: 'black', type: 'king' },
      { row: 6, col: 4, side: 'red', type: 'pawn', id: 'r-block' },
      { row: 4, col: 4, side: 'red', type: 'horse', id: 'r-h1' },
      { row: 4, col: 5, side: 'red', type: 'pawn', id: 'r-px' },
    ],
  });

  const moves = getLegalMovesForPiece(game, 4, 4);
  assert.equal(hasMove(moves, 4, 4, 3, 6), false);
  assert.equal(hasMove(moves, 4, 4, 5, 6), false);
  assert.equal(hasMove(moves, 4, 4, 3, 2), true);
});

test('cannon capture requires exactly one screen piece', () => {
  const base = makeCustomGame({
    placements: [
      { row: 9, col: 4, side: 'red', type: 'king' },
      { row: 0, col: 4, side: 'black', type: 'king' },
      { row: 6, col: 4, side: 'red', type: 'pawn', id: 'r-block' },
      { row: 4, col: 4, side: 'red', type: 'cannon', id: 'r-c1' },
      { row: 4, col: 7, side: 'black', type: 'pawn', id: 'b-p1' },
    ],
  });

  let moves = getLegalMovesForPiece(base, 4, 4);
  assert.equal(hasMove(moves, 4, 4, 4, 7), false);

  const withScreen = makeCustomGame({
    placements: [
      { row: 9, col: 4, side: 'red', type: 'king' },
      { row: 0, col: 4, side: 'black', type: 'king' },
      { row: 6, col: 4, side: 'red', type: 'pawn', id: 'r-block' },
      { row: 4, col: 4, side: 'red', type: 'cannon', id: 'r-c1' },
      { row: 4, col: 6, side: 'red', type: 'pawn', id: 'r-p1' },
      { row: 4, col: 7, side: 'black', type: 'pawn', id: 'b-p1' },
    ],
  });

  moves = getLegalMovesForPiece(withScreen, 4, 4);
  assert.equal(hasMove(moves, 4, 4, 4, 7), true);
});

test('move that exposes kings facing each other is illegal', () => {
  const game = makeCustomGame({
    placements: [
      { row: 9, col: 4, side: 'red', type: 'king' },
      { row: 0, col: 4, side: 'black', type: 'king' },
      { row: 5, col: 4, side: 'red', type: 'rook', id: 'r-r1' },
    ],
  });

  const moved = makeMove(game, { from: { row: 5, col: 4 }, to: { row: 5, col: 3 } });
  assert.equal(moved, game);
});

test('when in check only legal responses are generated', () => {
  const game = makeCustomGame({
    placements: [
      { row: 9, col: 4, side: 'red', type: 'king' },
      { row: 0, col: 4, side: 'black', type: 'king' },
      { row: 5, col: 4, side: 'black', type: 'rook', id: 'b-r1' },
      { row: 6, col: 0, side: 'red', type: 'pawn', id: 'r-p1' },
    ],
    sideToMove: 'red',
  });

  const moves = getLegalMoves(game);
  assert.equal(moves.every((m) => m.from.col === 4 || (m.to.row === 5 && m.to.col === 4)), true);
  assert.equal(hasMove(moves, 6, 0, 5, 0), false);
});

test('analyzeRepetition flags common perpetual check as forbidden repeat loss', () => {
  const analysis = analyzeRepetition({
    currentPositionKey: 'K1',
    positionKeys: ['S0', 'K1', 'K2', 'K1', 'K2', 'K1'],
    recentMoves: [
      { side: 'red', givesCheck: true, chaseTargets: [] },
      { side: 'black', givesCheck: false, chaseTargets: [] },
      { side: 'red', givesCheck: true, chaseTargets: [] },
      { side: 'black', givesCheck: false, chaseTargets: [] },
      { side: 'red', givesCheck: true, chaseTargets: [] },
    ],
    moverSide: 'red',
  });

  assert.equal(analysis.type, 'forbidden-repeat-loss');
  assert.equal(analysis.loser, 'red');
  assert.equal(analysis.reason, 'long-check');
});

test('analyzeRepetition falls back to draw on ambiguous mutual repetition', () => {
  const analysis = analyzeRepetition({
    currentPositionKey: 'P',
    positionKeys: ['A', 'P', 'Q', 'P', 'Q', 'P'],
    recentMoves: [
      { side: 'red', givesCheck: false, chaseTargets: ['b-r1'] },
      { side: 'black', givesCheck: false, chaseTargets: ['r-r1'] },
      { side: 'red', givesCheck: false, chaseTargets: ['b-r1'] },
      { side: 'black', givesCheck: false, chaseTargets: ['r-r1'] },
      { side: 'red', givesCheck: false, chaseTargets: ['b-r1'] },
    ],
    moverSide: 'red',
  });

  assert.equal(analysis.type, 'draw');
});

function canRedForceMate(game, redMovesLeft) {
  if (game.status === 'checkmate' && game.winner === 'red') return true;
  if (redMovesLeft <= 0 || (game.status !== 'playing' && game.status !== 'check')) return false;
  for (const rm of getLegalMoves(game, 'red')) {
    const afterRed = makeMove(game, rm);
    if (afterRed.status === 'checkmate' && afterRed.winner === 'red') return true;
    if (redMovesLeft === 1) continue;
    const blackMoves = getLegalMoves(afterRed, 'black');
    if (blackMoves.length === 0) continue;
    if (blackMoves.every((bm) => canRedForceMate(makeMove(afterRed, bm), redMovesLeft - 1))) {
      return true;
    }
  }
  return false;
}

test('all 6 classic ENDGAME_PUZZLES start legally and have a forced Red checkmate', () => {
  assert.equal(ENDGAME_PUZZLES.length, 6);
  for (const puzzle of ENDGAME_PUZZLES) {
    const game = createEndgame(puzzle);
    assert.equal(game.status, 'playing', `${puzzle.id} should start in playing status`);
    assert.equal(isInCheck(game.board, 'black'), false, `${puzzle.id} must not start with black already in check`);
    const afterKey = makeMove(game, puzzle.keyMove);
    assert.notEqual(afterKey, game, `${puzzle.id} keyMove must be legal`);
    assert.equal(canRedForceMate(game, puzzle.maxRedMoves), true, `${puzzle.id} should have forced mate in ${puzzle.maxRedMoves}`);
  }
});

test('explainPieceRule points out blocked horse-leg and crossed-river pawn rules', () => {
  const game = makeCustomGame({
    placements: [
      { row: 9, col: 4, side: 'red', type: 'king' },
      { row: 0, col: 4, side: 'black', type: 'king' },
      { row: 4, col: 4, side: 'red', type: 'horse' },
      { row: 3, col: 4, side: 'black', type: 'pawn' },
      { row: 3, col: 2, side: 'red', type: 'pawn' },
    ],
  });
  const horseTip = explainPieceRule(game.board, 4, 4);
  assert.match(horseTip, /蹩马腿/);
  assert.match(horseTip, /上方/);
  const pawnTip = explainPieceRule(game.board, 3, 2);
  assert.match(pawnTip, /过河/);
});
