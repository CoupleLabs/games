(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.Game2048Core = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";
  const SIZE = 4;
  const WIN_VALUE = 2048;
  const MAX_UNDO = 3;

  function cloneBoard(board) {
    return board.map((row) => row.slice());
  }

  function createEmptyBoard() {
    return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  }

  function maxTileOf(board) {
    let m = 0;
    for (const row of board) {
      for (const cell of row) {
        if (cell > m) m = cell;
      }
    }
    return m;
  }

  function isWinningBoard(board) {
    return board.some((row) => row.some((cell) => cell >= WIN_VALUE));
  }

  function hasAvailableMoves(board) {
    for (let r = 0; r < SIZE; r += 1) {
      for (let c = 0; c < SIZE; c += 1) {
        const value = board[r][c];
        if (value === 0) {
          return true;
        }
        if (c + 1 < SIZE && value === board[r][c + 1]) {
          return true;
        }
        if (r + 1 < SIZE && value === board[r + 1][c]) {
          return true;
        }
      }
    }
    return false;
  }

  function mergeLineLeft(line) {
    const compact = line.filter((n) => n !== 0);
    const merged = [];
    const merges = [];
    let scoreGain = 0;

    for (let i = 0; i < compact.length; i += 1) {
      if (compact[i] === compact[i + 1]) {
        const value = compact[i] * 2;
        merged.push(value);
        merges.push(value);
        scoreGain += value;
        i += 1;
      } else {
        merged.push(compact[i]);
      }
    }

    while (merged.length < SIZE) {
      merged.push(0);
    }

    return { line: merged, scoreGain, merges };
  }

  function runMove(board, direction) {
    const next = createEmptyBoard();
    const merges = [];
    let scoreGain = 0;

    if (direction === "left" || direction === "right") {
      for (let r = 0; r < SIZE; r += 1) {
        const source =
          direction === "left" ? board[r].slice() : board[r].slice().reverse();
        const { line, scoreGain: gain, merges: lineMerges } = mergeLineLeft(source);
        scoreGain += gain;
        merges.push(...lineMerges);
        next[r] = direction === "left" ? line : line.slice().reverse();
      }
    } else if (direction === "up" || direction === "down") {
      for (let c = 0; c < SIZE; c += 1) {
        const column = [];
        for (let r = 0; r < SIZE; r += 1) {
          column.push(
            direction === "up" ? board[r][c] : board[SIZE - 1 - r][c],
          );
        }
        const { line, scoreGain: gain, merges: colMerges } = mergeLineLeft(column);
        scoreGain += gain;
        merges.push(...colMerges);
        for (let r = 0; r < SIZE; r += 1) {
          if (direction === "up") {
            next[r][c] = line[r];
          } else {
            next[SIZE - 1 - r][c] = line[r];
          }
        }
      }
    } else {
      return { board: cloneBoard(board), scoreGain: 0, moved: false, merges: [] };
    }

    const moved = JSON.stringify(next) !== JSON.stringify(board);
    return { board: next, scoreGain, moved, merges };
  }

  function spawnRandomTile(board, randomFn = Math.random) {
    const empties = [];
    for (let r = 0; r < SIZE; r += 1) {
      for (let c = 0; c < SIZE; c += 1) {
        if (board[r][c] === 0) {
          empties.push([r, c]);
        }
      }
    }
    if (empties.length === 0) {
      return cloneBoard(board);
    }

    const choiceIndex = Math.floor(randomFn() * empties.length);
    const [row, col] = empties[choiceIndex];
    const value = randomFn() < 0.9 ? 2 : 4;
    const next = cloneBoard(board);
    next[row][col] = value;
    return next;
  }

  function createGame(randomFn = Math.random) {
    let board = createEmptyBoard();
    board = spawnRandomTile(board, randomFn);
    board = spawnRandomTile(board, randomFn);
    return {
      board,
      score: 0,
      won: false,
      over: false,
      moved: false,
      merges: [],
      maxTile: maxTileOf(board),
      undoLeft: MAX_UNDO,
      history: [],
    };
  }

  function move(game, direction, randomFn = Math.random) {
    const { board, scoreGain, moved, merges } = runMove(game.board, direction);
    const nextBoard = moved ? spawnRandomTile(board, randomFn) : board;
    const nextScore = game.score + scoreGain;
    const won = Boolean(game.won) || isWinningBoard(nextBoard);
    const over = !hasAvailableMoves(nextBoard);
    const prevHistory = Array.isArray(game.history) ? game.history : [];
    const history = moved
      ? [
          ...prevHistory.slice(-(MAX_UNDO - 1)),
          {
            board: cloneBoard(game.board),
            score: game.score,
            won: Boolean(game.won),
          },
        ]
      : prevHistory;

    return {
      board: nextBoard,
      score: nextScore,
      won,
      over,
      moved,
      merges: moved ? merges : [],
      maxTile: maxTileOf(nextBoard),
      undoLeft: game.undoLeft ?? MAX_UNDO,
      history,
    };
  }

  function undo(game) {
    const history = Array.isArray(game.history) ? game.history : [];
    const undoLeft = game.undoLeft ?? MAX_UNDO;
    if (!history.length || undoLeft <= 0) {
      return game;
    }
    const snap = history[history.length - 1];
    return {
      board: cloneBoard(snap.board),
      score: snap.score,
      won: snap.won,
      over: false,
      moved: false,
      merges: [],
      maxTile: maxTileOf(snap.board),
      undoLeft: undoLeft - 1,
      history: history.slice(0, -1),
    };
  }

  function strategyCoach(board) {
    const max = maxTileOf(board);
    const corners = [
      board[0][0],
      board[0][SIZE - 1],
      board[SIZE - 1][0],
      board[SIZE - 1][SIZE - 1],
    ];
    const inCorner = corners.includes(max);
    if (max < 16) {
      return "💡 守角秘诀：选定一个角落（比如左下角），尽量只用两个方向滑动，让最大数字一直待在角落！";
    }
    if (inCorner) {
      return `👑 做得好！最大数字 ${max} 正稳稳守在角落，在它旁边继续培养 ${max / 2} 吧！`;
    }
    return `⚠️ 最大数字 ${max} 离开角落啦！试着把它滑回角落，或者点「思考悔棋」重选方向。`;
  }

  return {
    SIZE,
    MAX_UNDO,
    createGame,
    move,
    undo,
    maxTileOf,
    strategyCoach,
    hasAvailableMoves,
    isWinningBoard,
  };
});
