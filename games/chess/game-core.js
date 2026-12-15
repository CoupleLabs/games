(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(root);
  } else {
    root.ChessGameCore = factory(root);
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function (root) {
  const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const UNICODE_PIECES = {
    wp: "♙",
    wn: "♘",
    wb: "♗",
    wr: "♖",
    wq: "♕",
    wk: "♔",
    bp: "♟",
    bn: "♞",
    bb: "♝",
    br: "♜",
    bq: "♛",
    bk: "♚",
  };

  function getChessCtor() {
    if (typeof root.Chess === "function") {
      return root.Chess;
    }
    return null;
  }

  function ensureChessAvailable() {
    const ChessCtor = getChessCtor();
    if (!ChessCtor) {
      throw new Error("本地棋库未加载，请检查 vendor/chess.min.js。");
    }
    return ChessCtor;
  }

  function createEngine() {
    const ChessCtor = ensureChessAvailable();
    return new ChessCtor();
  }

  function cloneEngine(chess) {
    const next = createEngine();
    safeLoadFen(next, chess.fen());
    return next;
  }

  function safeLoadFen(chess, fen) {
    if (typeof chess.load === "function") {
      chess.load(fen);
      return chess;
    }
    throw new Error("Current chess.js version does not support load(fen).");
  }

  function createGameFromSetup(setupMoves) {
    const chess = createEngine();
    applySanSequence(chess, setupMoves || []);
    return chess;
  }

  function applySanSequence(chess, moves) {
    for (const san of moves) {
      const result = chess.move(san);
      if (!result) {
        throw new Error(`Invalid SAN in sequence: ${san}`);
      }
    }
    return chess;
  }

  // Both live modes start from the standard position. Reapply SAN so that
  // castling, en passant and repetition history belong to the review only.
  function reviewPosition(live, ply) {
    const moves = live.history();
    if (!Number.isInteger(ply) || ply < 0 || ply > moves.length) {
      throw new RangeError("Invalid review position");
    }
    return createGameFromSetup(moves.slice(0, ply));
  }

  function replayLesson(lesson, stepIndex) {
    const chess = createEngine();
    const limit = Math.max(0, Math.min(Number.isInteger(stepIndex) ? stepIndex : 0, lesson.moves.length));
    for (let i = 0; i < limit; i += 1) {
      const san = lesson.moves[i].san;
      const result = chess.move(san);
      if (!result) {
        throw new Error(`Invalid lesson move at step ${i + 1}: ${san}`);
      }
    }
    return chess;
  }

  function getBoardSquares(chess) {
    const board = chess.board();
    const result = [];

    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const rank = 8 - row;
        const file = FILES[col];
        const square = `${file}${rank}`;
        const piece = board[row][col];
        const colorClass = (row + col) % 2 === 0 ? "light" : "dark";

        result.push({
          square,
          file,
          rank,
          colorClass,
          piece: piece
            ? {
                type: piece.type,
                color: piece.color,
                glyph: UNICODE_PIECES[`${piece.color}${piece.type}`] || "",
              }
            : null,
        });
      }
    }

    return result;
  }

  function getLegalMovesFrom(chess, square) {
    if (!square) {
      return [];
    }
    try {
      return chess.moves({ square, verbose: true }) || [];
    } catch (_) {
      return [];
    }
  }

  function normalizeSan(san) {
    return String(san || "")
      .replace(/[!?+#]+/g, "")
      .replace(/\s+/g, "")
      .trim();
  }

  function sanMatches(actualSan, expectedSan) {
    return normalizeSan(actualSan) === normalizeSan(expectedSan);
  }

  function callBoolMethod(chess, names) {
    for (const name of names) {
      if (typeof chess[name] === "function") {
        return Boolean(chess[name]());
      }
    }
    return false;
  }

  function isInCheck(chess) {
    return callBoolMethod(chess, ["isCheck", "inCheck", "in_check"]);
  }

  function isCheckmate(chess) {
    return callBoolMethod(chess, ["isCheckmate", "inCheckmate", "in_checkmate"]);
  }

  function isDraw(chess) {
    return callBoolMethod(chess, ["isDraw", "inDraw", "in_draw"]);
  }

  function isStalemate(chess) {
    return callBoolMethod(chess, ["isStalemate", "inStalemate", "in_stalemate"]);
  }

  function isThreefold(chess) {
    return callBoolMethod(chess, ["isThreefoldRepetition", "inThreefoldRepetition", "in_threefold_repetition"]);
  }

  function isInsufficientMaterial(chess) {
    return callBoolMethod(chess, ["isInsufficientMaterial", "insufficientMaterial", "insufficient_material"]);
  }

  function isGameOver(chess) {
    return callBoolMethod(chess, ["isGameOver", "game_over"]);
  }

  function getPositionStatus(chess) {
    const turn = typeof chess.turn === "function" ? chess.turn() : "w";
    const turnLabel = turn === "w" ? "白方" : "黑方";

    if (isCheckmate(chess)) {
      const winner = turn === "w" ? "黑方" : "白方";
      return {
        phase: "ended",
        kind: "checkmate",
        turn,
        statusText: `将死，${winner}获胜`,
        detailText: `${turnLabel}无子可解。`,
      };
    }

    if (isDraw(chess)) {
      let reason = "和棋";
      if (isStalemate(chess)) {
        reason = "逼和（无子可走）";
      } else if (isThreefold(chess)) {
        reason = "三次重复局面";
      } else if (isInsufficientMaterial(chess)) {
        reason = "子力不足";
      }
      return {
        phase: "ended",
        kind: "draw",
        turn,
        statusText: "和棋",
        detailText: reason,
      };
    }

    const inCheck = isInCheck(chess);
    return {
      phase: "playing",
      kind: inCheck ? "check" : "normal",
      turn,
      statusText: `${turnLabel}行棋`,
      detailText: inCheck ? `${turnLabel}被将军` : "进行中",
    };
  }

  function getMoveHistory(chess) {
    const history = typeof chess.history === "function" ? chess.history({ verbose: true }) : [];
    const rows = [];
    for (let i = 0; i < history.length; i += 2) {
      const whiteMove = history[i];
      const blackMove = history[i + 1];
      rows.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: whiteMove ? whiteMove.san : "",
        black: blackMove ? blackMove.san : "",
      });
    }
    return rows;
  }

  function findKingSquare(chess, color) {
    const board = chess.board();
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const piece = board[row][col];
        if (piece && piece.type === "k" && piece.color === color) {
          return `${FILES[col]}${8 - row}`;
        }
      }
    }
    return null;
  }

  function getLastMoveSquareSet(chess) {
    const history = typeof chess.history === "function" ? chess.history({ verbose: true }) : [];
    const move = history.length > 0 ? history[history.length - 1] : null;
    if (!move) {
      return new Set();
    }
    return new Set([move.from, move.to]);
  }

  function getPromotionMoves(chess, fromSquare, toSquare) {
    return getLegalMovesFrom(chess, fromSquare).filter(
      (move) => move.to === toSquare && Object.prototype.hasOwnProperty.call(move, "promotion")
    );
  }

  function chooseMoveFromVerboseList(chess, fromSquare, toSquare, preferredPromotion) {
    const candidates = getLegalMovesFrom(chess, fromSquare).filter((move) => move.to === toSquare);
    if (candidates.length === 0) {
      return null;
    }

    if (candidates.length === 1) {
      return candidates[0];
    }

    return (
      candidates.find((move) => move.promotion === preferredPromotion) ||
      candidates.find((move) => move.promotion === "q") ||
      candidates[0]
    );
  }

  function getPieceAtSquare(chess, square) {
    if (typeof chess.get === "function") {
      return chess.get(square);
    }
    return null;
  }

  function isSquareAttackedOnBoard(board, targetRow, targetCol, attackerColor) {
    if (!board || targetRow < 0 || targetRow >= 8 || targetCol < 0 || targetCol >= 8) {
      return false;
    }
    const pawnRow = attackerColor === "w" ? targetRow + 1 : targetRow - 1;
    if (pawnRow >= 0 && pawnRow < 8) {
      for (const dc of [-1, 1]) {
        const pc = targetCol + dc;
        if (pc >= 0 && pc < 8) {
          const p = board[pawnRow][pc];
          if (p && p.color === attackerColor && p.type === "p") return true;
        }
      }
    }
    const knightDeltas = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of knightDeltas) {
      const r = targetRow + dr;
      const c = targetCol + dc;
      if (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const p = board[r][c];
        if (p && p.color === attackerColor && p.type === "n") return true;
      }
    }
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const r = targetRow + dr;
        const c = targetCol + dc;
        if (r >= 0 && r < 8 && c >= 0 && c < 8) {
          const p = board[r][c];
          if (p && p.color === attackerColor && p.type === "k") return true;
        }
      }
    }
    const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of orthoDirs) {
      let r = targetRow + dr;
      let c = targetCol + dc;
      while (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const p = board[r][c];
        if (p) {
          if (p.color === attackerColor && (p.type === "r" || p.type === "q")) return true;
          break;
        }
        r += dr;
        c += dc;
      }
    }
    const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diagDirs) {
      let r = targetRow + dr;
      let c = targetCol + dc;
      while (r >= 0 && r < 8 && c >= 0 && c < 8) {
        const p = board[r][c];
        if (p) {
          if (p.color === attackerColor && (p.type === "b" || p.type === "q")) return true;
          break;
        }
        r += dr;
        c += dc;
      }
    }
    return false;
  }

  function getThreatenedSquares(chess, color) {
    const threatened = new Set();
    if (!chess || typeof chess.board !== "function") {
      return threatened;
    }
    const side = color || (typeof chess.turn === "function" ? chess.turn() : "w");
    const attacker = side === "w" ? "b" : "w";
    const board = chess.board();
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const piece = board[row][col];
        if (!piece || piece.color !== side) continue;
        if (isSquareAttackedOnBoard(board, row, col, attacker)) {
          threatened.add(`${FILES[col]}${8 - row}`);
        }
      }
    }
    return threatened;
  }

  return {
    FILES,
    UNICODE_PIECES,
    createEngine,
    cloneEngine,
    createGameFromSetup,
    applySanSequence,
    reviewPosition,
    replayLesson,
    getBoardSquares,
    getLegalMovesFrom,
    chooseMoveFromVerboseList,
    getPromotionMoves,
    getPieceAtSquare,
    getThreatenedSquares,
    normalizeSan,
    sanMatches,
    getPositionStatus,
    getMoveHistory,
    isGameOver,
    isCheckmate,
    isDraw,
    isInCheck,
    findKingSquare,
    getLastMoveSquareSet,
    safeLoadFen,
  };
});
