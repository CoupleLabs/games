// Canonical 32-game navigation catalog and relative-link renderer (browser UMD + Node CommonJS).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GameSidebar = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const GAMES_NAV = Object.freeze([
    '2048',
    'breakout',
    'chess',
    'circus',
    'codebreaker',
    'connect4',
    'gomoku',
    'hackerword',
    'hangman',
    'invaders',
    'lightsout',
    'make-ten',
    'maze',
    'memory',
    'minesweeper',
    'nonogram',
    'patterns',
    'pipes',
    'pong',
    'reversi',
    'robot',
    'simon',
    'skyfall',
    'slider',
    'snake',
    'sokoban',
    'sudoku',
    'symmetry',
    'tangram',
    'tictactoe',
    'traffic',
    'xiangqi',
  ]);

  function renderSidebarLinks(activeGame) {
    return GAMES_NAV.map((game) => {
      const isActive = game === activeGame;
      const cls = isActive ? 'nav-item active' : 'nav-item';
      const current = isActive ? ' aria-current="page"' : '';
      return `      <a href="../${game}/index.html" class="${cls}"${current}>$ ${game}</a>`;
    }).join('\n');
  }

  return {
    GAMES_NAV,
    renderSidebarLinks,
  };
});
