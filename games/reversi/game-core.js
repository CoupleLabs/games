(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ReversiCore = factory();
})(globalThis, function () {
  "use strict";
  const BLACK = 1, WHITE = -1;
  const directions = [
    [-1, -1], [-1, 0], [-1, 1], [0, -1],
    [0, 1], [1, -1], [1, 0], [1, 1],
  ];

  function createGame() {
    const board = Array(64).fill(0);
    board[28] = board[35] = BLACK;
    board[27] = board[36] = WHITE;
    return { board, turn: BLACK, passed: null, last: null, over: false };
  }

  function flips(board, index, side) {
    if (!Number.isInteger(index) || board[index] !== 0) return [];
    const result = [];
    for (const [dr, dc] of directions) {
      let r = Math.floor(index / 8) + dr, c = index % 8 + dc;
      const line = [];
      while (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const i = r * 8 + c;
        if (board[i] !== -side) {
          if (board[i] === side) result.push(...line);
          break;
        }
        line.push(i);
        r += dr;
        c += dc;
      }
    }
    return result;
  }

  function legalMoves(board, side) {
    const moves = [];
    for (let i = 0; i < 64; i++) {
      if (flips(board, i, side).length) moves.push(i);
    }
    return moves;
  }

  function play(state, index) {
    if (state.over) return state;
    const side = state.turn;
    const captured = flips(state.board, index, side);
    if (!captured.length) return state;
    const board = state.board.slice();
    board[index] = side;
    for (const cell of captured) board[cell] = side;
    const opponentCanPlay = legalMoves(board, -side).length > 0;
    const over = !opponentCanPlay && !legalMoves(board, side).length;
    return {
      board, last: index, over,
      turn: over ? null : opponentCanPlay ? -side : side,
      passed: !opponentCanPlay && !over ? -side : null,
    };
  }

  function score(board) {
    const black = board.filter((v) => v === BLACK).length;
    const white = board.filter((v) => v === WHITE).length;
    return { black, white, winner: Math.sign(black - white) };
  }

  // Prefer safe corners and limit the opponent's replies. Terminal results dominate.
  function chooseMove(state) {
    if (state.over) return null;
    const side = state.turn;
    let best = null, highest = -Infinity;
    for (const index of legalMoves(state.board, side)) {
      const next = play(state, index);
      const { black, white } = score(next.board);
      const diff = (black - white) * side;
      const corners = [0, 7, 56, 63].reduce((sum, i) => sum + next.board[i] * side, 0);
      const mobility = legalMoves(next.board, side).length - legalMoves(next.board, -side).length;
      const value = next.over ? Math.sign(diff) * 10000 + diff
        : corners * 100 + mobility * 4 + diff;
      if (value > highest) {
        highest = value;
        best = index;
      }
    }
    return best;
  }

  return { BLACK, WHITE, createGame, flips, legalMoves, play, score, chooseMove };
});
