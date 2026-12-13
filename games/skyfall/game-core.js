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

  const core = {roundRules, bossHit, bossReward, basketballTrajectory};
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  else globalThis.SkyfallCore = core;
})();
