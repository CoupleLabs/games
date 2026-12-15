/* global XiangqiCore, XiangqiAI */
(function () {
  const {
    ENDGAME_PUZZLES,
    createGame,
    createEndgame,
    findKing,
    explainPieceRule,
    getLegalMovesForPiece,
    makeMove,
    getPieceText,
  } = XiangqiCore;
  const { chooseMove } = XiangqiAI;

  const ENDGAME_STORAGE_KEY = 'mini-games:xiangqi-endgames:v1';

  const boardEl = document.getElementById('board');
  const modeSelect = document.getElementById('mode-select');
  const endgameField = document.getElementById('endgame-field');
  const endgameSelect = document.getElementById('endgame-select');
  const levelField = document.getElementById('level-field');
  const sideField = document.getElementById('side-field');
  const levelSelect = document.getElementById('level-select');
  const humanSideSelect = document.getElementById('human-side-select');
  const ruleCoachEl = document.getElementById('rule-coach');
  const soundSlotEl = document.getElementById('sound-slot');
  const turnTextEl = document.getElementById('turn-text');
  const statusTextEl = document.getElementById('status-text');
  const reasonTextEl = document.getElementById('reason-text');
  const aiTextEl = document.getElementById('ai-text');
  const topSideLabelEl = document.getElementById('top-side-label');
  const bottomSideLabelEl = document.getElementById('bottom-side-label');
  const topSideStatusEl = document.getElementById('top-side-status');
  const bottomSideStatusEl = document.getElementById('bottom-side-status');
  const hintBtn = document.getElementById('hint-btn');
  const undoBtn = document.getElementById('undo-btn');
  const restartBtn = document.getElementById('restart-btn');

  let settings = {
    mode: 'pvp',
    level: 'medium',
    humanSide: 'red',
    endgameIndex: 0,
  };

  let solvedEndgames = loadSolvedEndgames();
  let game = createGame();
  let snapshots = [game];
  let selected = null;
  let legalTargets = [];
  let hintMove = null;
  let coachText = '';
  let thinking = false;
  let aiTimer = null;

  function loadSolvedEndgames() {
    try {
      const raw = window.localStorage.getItem(ENDGAME_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveSolvedEndgames() {
    try {
      window.localStorage.setItem(ENDGAME_STORAGE_KEY, JSON.stringify(Array.from(solvedEndgames)));
    } catch (_) {
      // ignore storage errors
    }
  }

  function reportXiangqiProgress(creditSolve) {
    const total = ENDGAME_PUZZLES.length;
    const completed = solvedEndgames.size;
    if (typeof KidsShell !== 'undefined' && KidsShell && typeof KidsShell.reportProgress === 'function') {
      KidsShell.reportProgress(
        'xiangqi',
        {
          completed: completed,
          total: total,
          stars: completed * 3,
          label: '残局闯关 ' + completed + '/' + total,
        },
        Boolean(creditSolve),
      );
    }
  }

  function currentEndgame() {
    return ENDGAME_PUZZLES[settings.endgameIndex] || ENDGAME_PUZZLES[0];
  }

  function populateEndgameOptions() {
    if (!endgameSelect) return;
    endgameSelect.innerHTML = ENDGAME_PUZZLES.map(function (p, idx) {
      const mark = solvedEndgames.has(p.id) ? ' ★' : '';
      return '<option value="' + idx + '">' + p.title + mark + '</option>';
    }).join('');
    endgameSelect.value = String(settings.endgameIndex);
  }

  function sideLabel(side) {
    if (side === 'red') return '红方';
    if (side === 'black') return '黑方';
    return '-';
  }

  function statusLabel(currentGame) {
    switch (currentGame.status) {
      case 'playing':
        return '进行中';
      case 'check':
        return '将军';
      case 'checkmate':
        return '将死';
      case 'stalemate':
        return '困毙';
      case 'draw':
        return '和棋';
      case 'forbidden-repeat-loss':
        return '重复禁着判负';
      default:
        return currentGame.status || '-';
    }
  }

  function reasonLabel(currentGame) {
    switch (currentGame.reason) {
      case 'check':
        return '被将军';
      case 'checkmate':
        return '将死';
      case 'stalemate':
        return '困毙';
      case 'long-check':
        return '长将禁着';
      case 'long-chase':
        return '长捉禁着';
      case 'repeat-draw':
        return '重复局面和棋';
      default:
        if (currentGame.winner) {
          return sideLabel(currentGame.winner) + '胜';
        }
        return '-';
    }
  }

  function isGameActive() {
    return game.status === 'playing' || game.status === 'check';
  }

  function aiSide() {
    if (settings.mode === 'endgame') return 'black';
    return settings.humanSide === 'red' ? 'black' : 'red';
  }

  function isHumanTurn() {
    if (!isGameActive() || thinking) return false;
    if (settings.mode === 'pvp') return true;
    if (settings.mode === 'endgame') return game.sideToMove === 'red';
    return game.sideToMove === settings.humanSide;
  }

  function clearSelection() {
    selected = null;
    legalTargets = [];
  }

  function moveKey(move) {
    return move.to.row + ':' + move.to.col;
  }

  function recomputeSelectionMoves() {
    if (!selected) {
      legalTargets = [];
      return;
    }
    legalTargets = getLegalMovesForPiece(game, selected.row, selected.col);
    if (!legalTargets.length) {
      clearSelection();
    }
  }

  function pushState(nextGame) {
    snapshots.push(nextGame);
    game = nextGame;
  }

  function defaultCoachText() {
    if (settings.mode === 'endgame') {
      const eg = currentEndgame();
      return '🏯 ' + eg.title + '：' + eg.intro;
    }
    return '💡 点击任意己方棋子，即可查看走法口诀与「蹩马腿 / 塞象眼 / 炮架」实时提醒！';
  }

  function startNewGame() {
    if (aiTimer) {
      clearTimeout(aiTimer);
      aiTimer = null;
    }
    thinking = false;
    hintMove = null;
    clearSelection();
    game = settings.mode === 'endgame' ? createEndgame(settings.endgameIndex) : createGame();
    snapshots = [game];
    coachText = defaultCoachText();
    render();
    maybeTriggerAiTurn();
  }

  function applyMove(move) {
    const nextGame = makeMove(game, move);
    if (nextGame === game) {
      return false;
    }
    pushState(nextGame);
    hintMove = null;
    clearSelection();

    const last = nextGame.history[nextGame.history.length - 1];
    if (typeof KidsAudio !== 'undefined' && KidsAudio) {
      if (last && last.capturedPieceType) KidsAudio.good();
      else KidsAudio.tap();
    }

    if (nextGame.status === 'checkmate' || nextGame.status === 'stalemate') {
      if (settings.mode === 'endgame' && nextGame.winner === 'red') {
        const eg = currentEndgame();
        solvedEndgames.add(eg.id);
        saveSolvedEndgames();
        populateEndgameOptions();
        reportXiangqiProgress(true);
        coachText = '🎉 破解成功！' + eg.title + '已拿下，点击关卡下拉框试试下一关吧！';
        if (typeof KidsShell !== 'undefined' && KidsShell) {
          KidsShell.celebrate('残局闯关成功！', eg.title, 3);
        }
      } else if (nextGame.winner && typeof KidsShell !== 'undefined' && KidsShell) {
        KidsShell.celebrate(sideLabel(nextGame.winner) + '获胜！', statusLabel(nextGame), 3);
      }
    } else if (nextGame.status === 'check') {
      coachText = '🔥 将军！注意保护好被将军的主帅！';
    }

    render();
    maybeTriggerAiTurn();
    return true;
  }

  function handleCellClick(row, col) {
    if (!isHumanTurn()) {
      return;
    }

    const piece = game.board[row][col];
    if (!selected) {
      if (piece && piece.side === game.sideToMove) {
        selected = { row: row, col: col };
        coachText = explainPieceRule(game.board, row, col) || defaultCoachText();
        recomputeSelectionMoves();
        if (typeof KidsAudio !== 'undefined' && KidsAudio) KidsAudio.tap();
        render();
      }
      return;
    }

    if (piece && piece.side === game.sideToMove) {
      selected = { row: row, col: col };
      coachText = explainPieceRule(game.board, row, col) || defaultCoachText();
      recomputeSelectionMoves();
      if (typeof KidsAudio !== 'undefined' && KidsAudio) KidsAudio.tap();
      render();
      return;
    }

    const match = legalTargets.find(function (candidate) {
      return candidate.to.row === row && candidate.to.col === col;
    });
    if (match) {
      applyMove(match);
      return;
    }

    clearSelection();
    coachText = defaultCoachText();
    render();
  }

  function levelBudget(level) {
    if (level === 'easy') return 120;
    if (level === 'hard') return 900;
    return 300;
  }

  function maybeTriggerAiTurn() {
    if (settings.mode !== 'pve' && settings.mode !== 'endgame') return;
    if (!isGameActive()) return;
    if (game.sideToMove !== aiSide()) return;
    if (thinking) return;

    thinking = true;
    renderStatus();
    renderControls();

    const aiLevel = settings.mode === 'endgame' ? 'hard' : settings.level;
    aiTimer = setTimeout(function () {
      aiTimer = null;
      let move = null;
      try {
        move = chooseMove(game, {
          level: aiLevel,
          timeBudgetMs: levelBudget(aiLevel),
        });
      } catch (error) {
        console.error(error);
      }

      thinking = false;
      if (move) {
        applyMove(move);
      } else {
        render();
      }
    }, 60);
  }

  function undoMoves() {
    if (thinking || snapshots.length <= 1) {
      return;
    }

    let steps = 1;
    const humanColor = settings.mode === 'endgame' ? 'red' : settings.humanSide;
    if ((settings.mode === 'pve' || settings.mode === 'endgame') && game.sideToMove === humanColor && snapshots.length >= 3) {
      steps = 2;
    }

    while (steps > 0 && snapshots.length > 1) {
      snapshots.pop();
      steps -= 1;
    }

    game = snapshots[snapshots.length - 1];
    hintMove = null;
    clearSelection();
    coachText = defaultCoachText();
    if (typeof KidsAudio !== 'undefined' && KidsAudio) KidsAudio.tap();
    render();
  }

  function showHint() {
    if (!isHumanTurn()) return;
    if (settings.mode === 'endgame' && game.history.length === 0) {
      const eg = currentEndgame();
      hintMove = eg.keyMove || chooseMove(game, { level: 'hard', timeBudgetMs: 260 });
      coachText = '💡 残局锦囊：' + eg.hint;
    } else {
      hintMove = chooseMove(game, { level: 'medium', timeBudgetMs: 220 });
      if (hintMove) {
        const p = game.board[hintMove.from.row][hintMove.from.col];
        coachText =
          '💡 招法建议：试试移动第 ' +
          (hintMove.from.row + 1) +
          ' 行第 ' +
          (hintMove.from.col + 1) +
          ' 列的「' +
          getPieceText(p) +
          '」到高亮格！';
      }
    }
    if (hintMove) {
      selected = { row: hintMove.from.row, col: hintMove.from.col };
      recomputeSelectionMoves();
    }
    if (typeof KidsAudio !== 'undefined' && KidsAudio) KidsAudio.hint();
    render();
  }

  function targetMap() {
    const map = new Map();
    for (let i = 0; i < legalTargets.length; i += 1) {
      const move = legalTargets[i];
      map.set(moveKey(move), move);
    }
    return map;
  }

  function isFlipped() {
    return settings.mode === 'pve' && settings.humanSide === 'black';
  }

  function renderBoard() {
    const targets = targetMap();
    const flipped = isFlipped();
    const lastEntry = game.history.length > 0 ? game.history[game.history.length - 1] : null;
    const checkedKing = game.inCheck ? findKing(game.board, game.sideToMove) : null;
    boardEl.innerHTML = '';

    for (let viewRow = 0; viewRow < game.rows; viewRow += 1) {
      for (let viewCol = 0; viewCol < game.cols; viewCol += 1) {
        const row = flipped ? game.rows - 1 - viewRow : viewRow;
        const col = flipped ? game.cols - 1 - viewCol : viewCol;
        const piece = game.board[row][col];
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cell';
        cell.setAttribute('role', 'gridcell');
        cell.ariaLabel = '第' + (row + 1) + '行第' + (col + 1) + '列';

        if (!isHumanTurn()) {
          cell.disabled = true;
          cell.classList.add('is-disabled');
        }

        if (
          lastEntry &&
          ((lastEntry.from.row === row && lastEntry.from.col === col) ||
            (lastEntry.to.row === row && lastEntry.to.col === col))
        ) {
          cell.classList.add('is-last');
        }

        if (
          hintMove &&
          ((hintMove.from.row === row && hintMove.from.col === col) ||
            (hintMove.to.row === row && hintMove.to.col === col))
        ) {
          cell.classList.add('is-hint');
        }

        if (selected && selected.row === row && selected.col === col) {
          cell.classList.add('is-selected');
        }

        const targetMove = targets.get(row + ':' + col);
        if (targetMove) {
          cell.classList.add('is-target');
          if (piece && piece.side !== game.sideToMove) {
            cell.classList.add('is-capture');
          }
        }

        if (piece) {
          const pieceEl = document.createElement('span');
          pieceEl.className = 'piece ' + piece.side;
          if (checkedKing && checkedKing.row === row && checkedKing.col === col) {
            pieceEl.classList.add('is-check');
          }
          pieceEl.textContent = getPieceText(piece);
          cell.appendChild(pieceEl);
        }

        cell.addEventListener('click', function () {
          handleCellClick(row, col);
        });

        boardEl.appendChild(cell);
      }
    }
  }

  function renderStatus() {
    turnTextEl.textContent = isGameActive() ? sideLabel(game.sideToMove) : '-';
    statusTextEl.textContent = statusLabel(game);
    reasonTextEl.textContent = reasonLabel(game);

    if (settings.mode === 'pvp') {
      aiTextEl.textContent = '未启用';
    } else if (thinking) {
      aiTextEl.textContent = '思考中…';
    } else {
      aiTextEl.textContent = game.sideToMove === aiSide() && isGameActive() ? '等待落子' : '待机';
    }

    const flipped = isFlipped();
    const topSide = flipped ? 'red' : 'black';
    const bottomSide = flipped ? 'black' : 'red';
    if (topSideLabelEl) topSideLabelEl.textContent = sideLabel(topSide);
    if (bottomSideLabelEl) bottomSideLabelEl.textContent = sideLabel(bottomSide);

    topSideStatusEl.textContent = game.sideToMove === topSide && isGameActive() ? '行棋中' : '等待';
    bottomSideStatusEl.textContent = game.sideToMove === bottomSide && isGameActive() ? '行棋中' : '等待';

    if (game.winner === bottomSide) {
      bottomSideStatusEl.textContent = '获胜';
      topSideStatusEl.textContent = '落败';
    } else if (game.winner === topSide) {
      topSideStatusEl.textContent = '获胜';
      bottomSideStatusEl.textContent = '落败';
    } else if (game.status === 'draw') {
      topSideStatusEl.textContent = '和棋';
      bottomSideStatusEl.textContent = '和棋';
    }
  }

  function renderControls() {
    const pve = settings.mode === 'pve';
    const endgame = settings.mode === 'endgame';
    if (endgameField) endgameField.hidden = !endgame;
    if (levelField) levelField.hidden = endgame;
    if (sideField) sideField.hidden = endgame;
    levelSelect.disabled = !pve;
    humanSideSelect.disabled = !pve;
    if (hintBtn) hintBtn.disabled = !isHumanTurn();
    undoBtn.disabled = thinking || snapshots.length <= 1;
    if (ruleCoachEl) {
      ruleCoachEl.textContent = coachText || defaultCoachText();
    }
  }

  function render() {
    renderBoard();
    renderStatus();
    renderControls();
  }

  function updateSettingsFromControls() {
    settings = {
      mode: modeSelect.value,
      level: levelSelect.value,
      humanSide: humanSideSelect.value,
      endgameIndex: endgameSelect ? Number(endgameSelect.value) || 0 : 0,
    };
  }

  modeSelect.addEventListener('change', function () {
    updateSettingsFromControls();
    startNewGame();
  });

  if (endgameSelect) {
    endgameSelect.addEventListener('change', function () {
      updateSettingsFromControls();
      startNewGame();
    });
  }

  levelSelect.addEventListener('change', function () {
    updateSettingsFromControls();
    startNewGame();
  });

  humanSideSelect.addEventListener('change', function () {
    updateSettingsFromControls();
    startNewGame();
  });

  if (hintBtn) {
    hintBtn.addEventListener('click', function () {
      showHint();
    });
  }

  undoBtn.addEventListener('click', function () {
    undoMoves();
  });

  restartBtn.addEventListener('click', function () {
    startNewGame();
  });

  if (typeof KidsShell !== 'undefined' && KidsShell && soundSlotEl) {
    KidsShell.mountSoundToggle(soundSlotEl);
  }
  populateEndgameOptions();
  updateSettingsFromControls();
  coachText = defaultCoachText();
  reportXiangqiProgress(false);
  render();
  maybeTriggerAiTurn();
})();
