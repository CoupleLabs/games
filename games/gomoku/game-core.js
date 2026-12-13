(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.GomokuCore = factory();
})(globalThis, function () {
  "use strict";
  const SIZES = [9, 13, 15];
  const AXES = [[1, 0], [0, 1], [1, 1], [1, -1]];

  function createGame(size = 9) {
    if (!SIZES.includes(size)) throw new RangeError("Unsupported board size");
    return { size, board: Array(size * size).fill(0), history: [], turn: 1, line: [], over: false };
  }

  function winningLine(board, size, index) {
    const row = Math.floor(index / size), col = index % size;
    for (const [dr, dc] of AXES) {
      const line = [index];
      for (const sign of [-1, 1]) {
        let r = row + dr * sign, c = col + dc * sign;
        while (r >= 0 && r < size && c >= 0 && c < size && board[r * size + c] === board[index]) {
          line.push(r * size + c);
          r += dr * sign;
          c += dc * sign;
        }
      }
      if (line.length >= 5) return line;
    }
    return [];
  }

  function play(state, index) {
    if (state.over || !Number.isInteger(index) || state.board[index] !== 0) return state;
    const board = state.board.slice();
    board[index] = state.turn;
    const line = winningLine(board, state.size, index);
    const history = [...state.history, index];
    const over = line.length > 0 || history.length === board.length;
    return { size: state.size, board, history, line, over, turn: over ? null : -state.turn };
  }

  function undo(state) {
    if (!state.history.length) return state;
    const index = state.history.at(-1);
    const board = state.board.slice();
    board[index] = 0;
    return {
      size: state.size, board, history: state.history.slice(0, -1),
      turn: state.board[index], over: false, line: [],
    };
  }

  return { SIZES, createGame, play, undo };
});
