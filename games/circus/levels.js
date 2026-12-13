(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.CircusLevels = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STAGES = [
    {
      stage: 1,
      name: '初入游乐场',
      subtitle: '掌握助跑起跳与大小火圈节奏',
      stars: 1,
      meters: 100,
      timeLimit: 65,
      ringSpeed: 86,
      spawnInterval: 2.15,
      minRingGap: 185,
      theme: {
        skyTop: '#10142e',
        skyMid: '#1b2048',
        skyBottom: '#2b1e48',
        tentRed: '#c92a3b',
        tentCream: '#f7e9cd',
        wall: '#9e1b2c',
        wallDark: '#701220',
        bulb: '#ffe082',
      },
      // Patterns cycle deterministically per stage so players can learn & master each level.
      patterns: [
        { type: 'single', kind: 'big' },
        { type: 'single', kind: 'big' },
        { type: 'single', kind: 'small' },
        { type: 'single', kind: 'big' },
      ],
      pots: [
        { meter: 32, kind: 'single' },
        { meter: 60, kind: 'single' },
        { meter: 84, kind: 'single' },
      ],
    },
    {
      stage: 2,
      name: '烈焰火盆道',
      subtitle: '助跑飞跃宽火槽，急停调整过火圈',
      stars: 2,
      meters: 110,
      timeLimit: 65,
      ringSpeed: 98,
      spawnInterval: 1.98,
      minRingGap: 175,
      theme: {
        skyTop: '#1c102b',
        skyMid: '#37183c',
        skyBottom: '#57223d',
        tentRed: '#d93829',
        tentCream: '#fde7c6',
        wall: '#a62639',
        wallDark: '#6e1624',
        bulb: '#ffb74d',
      },
      patterns: [
        { type: 'single', kind: 'big' },
        { type: 'single', kind: 'small' },
        { type: 'single', kind: 'big' },
        { type: 'single', kind: 'small' },
      ],
      pots: [
        { meter: 24, kind: 'single' },
        { meter: 48, kind: 'wide' },
        { meter: 72, kind: 'single' },
        { meter: 94, kind: 'wide' },
      ],
    },
    {
      stage: 3,
      name: '连环火圈阵',
      subtitle: '双连火圈接踵而来，考验连续落点',
      stars: 3,
      meters: 120,
      timeLimit: 68,
      ringSpeed: 106,
      spawnInterval: 2.0,
      minRingGap: 175,
      theme: {
        skyTop: '#0b1e2d',
        skyMid: '#123247',
        skyBottom: '#1c4452',
        tentRed: '#c72c48',
        tentCream: '#eef7ea',
        wall: '#8f1d38',
        wallDark: '#5e1124',
        bulb: '#72efdd',
      },
      patterns: [
        { type: 'single', kind: 'big' },
        { type: 'double', kinds: ['big', 'big'], gap: 158 },
        { type: 'single', kind: 'small' },
        { type: 'double', kinds: ['big', 'small'], gap: 164 },
      ],
      pots: [
        { meter: 26, kind: 'single' },
        { meter: 52, kind: 'wide' },
        { meter: 78, kind: 'single' },
        { meter: 102, kind: 'wide' },
      ],
    },
    {
      stage: 4,
      name: '升降滑轮秀',
      subtitle: '火圈随滑轮上下摆动，看准高低再起跳',
      stars: 4,
      meters: 120,
      timeLimit: 68,
      ringSpeed: 112,
      spawnInterval: 1.9,
      minRingGap: 172,
      theme: {
        skyTop: '#191032',
        skyMid: '#2d1a52',
        skyBottom: '#432061',
        tentRed: '#c21e56',
        tentCream: '#f8e9ff',
        wall: '#881743',
        wallDark: '#590d2b',
        bulb: '#ff99c8',
      },
      patterns: [
        { type: 'single', kind: 'bobbing', bobAmp: 18, bobSpeed: 2.6 },
        { type: 'single', kind: 'small' },
        { type: 'double', kinds: ['big', 'bobbing'], gap: 166, bobAmp: 16, bobSpeed: 2.4 },
        { type: 'single', kind: 'bobbing', bobAmp: 20, bobSpeed: 3.0 },
      ],
      pots: [
        { meter: 24, kind: 'wide' },
        { meter: 50, kind: 'single' },
        { meter: 76, kind: 'wide' },
        { meter: 100, kind: 'wide' },
      ],
    },
    {
      stage: 5,
      name: '终极马戏王',
      subtitle: '全机关高速混合挑战，登顶冠军领奖台',
      stars: 5,
      meters: 140,
      timeLimit: 74,
      ringSpeed: 120,
      spawnInterval: 1.78,
      minRingGap: 168,
      theme: {
        skyTop: '#120f1c',
        skyMid: '#241a30',
        skyBottom: '#3e2329',
        tentRed: '#d4af37',
        tentCream: '#1f1926',
        wall: '#9e1b2c',
        wallDark: '#690f1b',
        bulb: '#ffd166',
      },
      patterns: [
        { type: 'double', kinds: ['big', 'small'], gap: 156 },
        { type: 'single', kind: 'bobbing', bobAmp: 20, bobSpeed: 3.1 },
        { type: 'double', kinds: ['bobbing', 'big'], gap: 164, bobAmp: 18, bobSpeed: 2.8 },
        { type: 'single', kind: 'small' },
      ],
      pots: [
        { meter: 22, kind: 'single' },
        { meter: 44, kind: 'wide' },
        { meter: 68, kind: 'single' },
        { meter: 92, kind: 'wide' },
        { meter: 118, kind: 'wide' },
      ],
    },
  ];

  function getStageConfig(stageNumber) {
    const num = Math.max(1, Math.floor(stageNumber || 1));
    if (num <= STAGES.length) {
      return STAGES[num - 1];
    }
    // Endless encore stages (Stage 6+) build on Stage 5 with escalating speed & challenge.
    const extra = num - STAGES.length;
    const base = STAGES[STAGES.length - 1];
    return {
      ...base,
      stage: num,
      name: `无尽加演 #${extra}`,
      subtitle: '更高速度与更密火圈的极限演出',
      stars: 5,
      meters: Math.min(180, base.meters + extra * 10),
      timeLimit: Math.max(66, base.timeLimit - extra * 2),
      ringSpeed: Math.min(144, base.ringSpeed + extra * 6),
      spawnInterval: Math.max(1.48, base.spawnInterval - extra * 0.08),
    };
  }

  return {
    STAGES,
    STAGE_COUNT: STAGES.length,
    getStageConfig,
  };
});
