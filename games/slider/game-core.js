(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SliderCore = factory();
})(globalThis, function () {
  "use strict";

  function neighbors(size, index) {
    const result = [];
    if (index >= size) result.push(index - size);
    if (index % size > 0) result.push(index - 1);
    if (index % size < size - 1) result.push(index + 1);
    if (index < size * (size - 1)) result.push(index + size);
    return result;
  }

  function solved(board) {
    return board.every((tile, i) => tile === (i + 1) % board.length);
  }

  function swap(board, a, b) {
    [board[a], board[b]] = [board[b], board[a]];
  }

  function createGame(size = 3, random = Math.random) {
    if (size !== 3 && size !== 4) throw new RangeError("Expected size 3 or 4");
    const board = Array.from({ length: size * size }, (_, i) => (i + 1) % (size * size));
    let blank = board.length - 1;
    let previous = -1;
    // A legal walk from the goal always has a reverse solution.
    for (let i = 0; i < board.length * 12; i++) {
      const choices = neighbors(size, blank).filter((n) => n !== previous);
      const next = choices[Math.floor(random() * choices.length)];
      swap(board, blank, next);
      previous = blank;
      blank = next;
    }
    if (solved(board)) swap(board, blank, blank - 1);
    return { size, board, initial: board, moves: 0, previous: null, won: false };
  }

  function move(state, index) {
    const blank = state.board.indexOf(0);
    if (state.won || !neighbors(state.size, blank).includes(index)) return state;
    const board = state.board.slice();
    swap(board, blank, index);
    return { ...state, board, moves: state.moves + 1, previous: state, won: solved(board) };
  }

  function undo(state) {
    return state.previous || state;
  }

  function restart(state) {
    return { ...state, board: state.initial, moves: 0, previous: null, won: false };
  }

  return { createGame, move, undo, restart, neighbors };
});
