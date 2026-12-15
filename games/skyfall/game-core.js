'use strict';

(function () {
  function roundRules(hourMode) {
    return hourMode
      ? {seconds:7200, speed:12, dropHeight:5.7, dropInterval:35}
      : {seconds:30, speed:12, dropHeight:5.7, dropInterval:8};
  }

  function bossHit({hits, limit, maxHp, crush}, power = 1) {
    hits = Math.min(limit, hits + power);
    const hp = Math.max(0, Math.round(maxHp * Math.max(0, limit - hits) / limit) - crush);
    return {hits, hp, points:35};
  }

  function bossReward(giant) {
    return giant ? 2500 : 600;
  }

  function basketballTrajectory(y, ax, az, targetY, ballRadius) {
    const gravity = 9.81;
    const distance = Math.hypot(ax, az);
    // Solve ascent and descent separately to clear both endpoints.
    const rise = Math.max(.48, Math.min(3.35, .25 + .105 * distance));
    const apex = Math.max(y, targetY) + rise;
    const up = Math.sqrt(2 * (apex - y) / gravity);
    const time = up + Math.sqrt(2 * (apex - targetY) / gravity);
    const landing = up + Math.sqrt(2 * (apex - ballRadius) / gravity);
    return {vx:ax/time, vy:gravity*up, vz:az/time, lifetime:landing+.08, gravity,
      spinRate:Math.max(7.4, Math.min(14.5, distance/time*.94))};
  }

  function roundConfig(mode) {
    if (mode === 'quick') return roundRules(false);
    if (mode === 'kids') return {seconds:600, speed:12, dropHeight:5.7, dropInterval:20};
    return roundRules(true);
  }

  const COMPASS_DIRS = ['正北', '东北', '正东', '东南', '正南', '西南', '正西', '西北'];

  function compassBearing(dx, dz) {
    const distance = Math.round(Math.hypot(dx, dz));
    if (distance === 0) return {dir:'脚下', angle:0, distance:0};
    const angle = Math.atan2(dx, dz);
    const index = ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;
    return {dir:COMPASS_DIRS[index], angle, distance};
  }

  const EXPLORER_QUESTS = Object.freeze([
    {
      id: 'q1-supply',
      title: '1. 空投整备',
      prompt: '在日光岛找到空投补给箱，靠近按 E 穿戴科考装备！',
      reward: 300,
    },
    {
      id: 'q2-floor-add',
      title: '2. 高塔加法电梯',
      prompt: '走进任意房屋，心算 125 + 75 = ?，乘电梯抵达对应楼层看海岸风景！',
      targetFloor: 200,
      reward: 500,
    },
    {
      id: 'q3-north-island',
      title: '3. 指南针正北航线',
      prompt: '观察左下角指南针，穿梭（G）或飞行（F）抵达 2 号「潮音岛」！',
      targetIsland: 2,
      reward: 400,
    },
    {
      id: 'q4-floor-mul',
      title: '4. 乘法口诀登塔',
      prompt: '走进房屋，心算 8 × 9 = ?，乘电梯到该楼层考察！',
      targetFloor: 72,
      reward: 500,
    },
    {
      id: 'q5-winter-emerald',
      title: '5. 四季气象观察',
      prompt: '前往 3 号「翡翠岛」并按 Z 切换到「冬季」，观察海岛四季色彩变化！',
      targetIsland: 3,
      targetSeason: '冬',
      reward: 450,
    },
    {
      id: 'q6-night-acoustics',
      title: '6. 夜间声学观察',
      prompt: '按 N 切换到夜晚，观察岛上守卫进入安静睡眠（Zzz）！',
      requireNight: true,
      reward: 400,
    },
    {
      id: 'q7-floor-sub',
      title: '7. 一年有多少天',
      prompt: '在房屋内算一算 500 − 135 = ?，乘电梯抵达这一层！',
      targetFloor: 365,
      reward: 600,
    },
    {
      id: 'q8-parabola-ball',
      title: '8. 抛物线物理实验',
      prompt: '按 B 切换黄金篮球并投出一次抛物线（体验重力加速度 9.81 m/s²）！',
      requireBallThrow: true,
      reward: 500,
    },
    {
      id: 'q9-frost-island',
      title: '9. 远洋跨岛导航',
      prompt: '切换导航（M）前往远方的 9 号「霜羽岛」！',
      targetIsland: 9,
      reward: 550,
    },
    {
      id: 'q10-top-floor',
      title: '10. 云端顶层大满贯',
      prompt: '心算 150 × 4 = ?，乘电梯登上摩天高塔最高层俯瞰十岛全景！',
      targetFloor: 600,
      reward: 1000,
    },
  ]);

  function checkExplorerQuest(quest, snap) {
    if (!quest || !snap) return false;
    if (quest.id === 'q1-supply') return Boolean(snap.equipped);
    if (quest.targetFloor && snap.floor !== quest.targetFloor) return false;
    if (quest.targetIsland && snap.island !== quest.targetIsland) return false;
    if (quest.targetSeason && snap.season !== quest.targetSeason) return false;
    if (quest.requireNight && !snap.night) return false;
    if (quest.requireBallThrow && !snap.threwBall) return false;
    return true;
  }

  const DISASTER_TIPS = {
    '地震': '🌍 防震科学：地震波分纵波与横波，避险记住「伏地、遮挡、手抓牢」，震后撤往空旷场地！',
    '龙卷风': '🌪 气象科学：龙卷风中心气压极低会产生强烈上升气流，遇到时应远离空旷高处躲入坚固建筑！',
    '沙尘暴': '🏜 气象科学：强风卷起沙尘会使能见度骤降，进入室内关闭门窗是最安全的避险方式！',
    '地裂': '⛰ 地质科学：地壳应力释放会引起地表裂隙，观察地面预警纹路并迅速横向远离危险带！',
    '自然坍塌': '🏗 结构安全：受强震或风化影响的建筑可能失稳，切勿靠近受损墙体！',
  };

  const WEATHER_TIPS = {
    '雷雨': '⛈ 气象小知识：闪电传播速度远快于声音，所以总是先看到闪电再听到雷声；雷雨天别站大树下！',
    '冰雹': '🧊 气象小知识：冰雹是在强对流积雨云里反复升降、一层层冻结长大的冰球！',
    '雪': '❄️ 气象小知识：高空水汽在 0℃ 以下凝华成六角形冰晶，飘落下来就是雪花！',
    '雨': '🌧 水循环知识：海水受阳光蒸发成云，遇冷凝结成水滴落回海岛，这就是大自然的水循环！',
  };

  function scienceTipFor(info) {
    if (!info) return '🧭 指南针口诀：上北下南、左西右东，跟着方向角就能找到每一座岛屿！';
    if (info.disaster && DISASTER_TIPS[info.disaster]) return DISASTER_TIPS[info.disaster];
    if (info.weather && WEATHER_TIPS[info.weather]) return WEATHER_TIPS[info.weather];
    if (info.night) return '🌙 声学与昼夜：夜晚万籁俱寂，声音更容易被察觉，轻轻行动就不会惊醒守卫！';
    return '🧭 指南针口诀：正北 0°、正东 90°、正南 180°、正西 270°，结合距离估算航线吧！';
  }

  const core = {
    roundRules,
    roundConfig,
    bossHit,
    bossReward,
    basketballTrajectory,
    compassBearing,
    EXPLORER_QUESTS,
    checkExplorerQuest,
    scienceTipFor,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  else globalThis.SkyfallCore = core;
})();
