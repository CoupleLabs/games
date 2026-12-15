'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const core = require('../game-core.js');

test('classic script exposes the CommonJS API as SkyfallCore', () => {
  const context = {};
  vm.runInNewContext(fs.readFileSync(require.resolve('../game-core.js'), 'utf8'), context);
  assert.deepEqual(Object.keys(context.SkyfallCore), Object.keys(core));
  assert.equal(context.SkyfallCore.roundRules(false).seconds, 30);
});

test('long and quick rounds retain their timers and drop intervals', () => {
  assert.deepEqual(core.roundRules(true), {seconds:7200, speed:12, dropHeight:5.7, dropInterval:35});
  assert.deepEqual(core.roundRules(false), {seconds:30, speed:12, dropHeight:5.7, dropInterval:8});
});

test('boss hits round remaining health and preserve crush damage', () => {
  const boss = Object.freeze({maxHp:16666, hits:0, limit:100, crush:6});
  assert.deepEqual(core.bossHit(boss), {hits:1, hp:16493, points:35});
  assert.deepEqual(core.bossHit(boss, 2), {hits:2, hp:16327, points:35});
});

test('overkill caps hits and awards one hit plus the defeat bonus', () => {
  const hit = core.bossHit({maxHp:9996, hits:99, limit:100, crush:6}, 3);
  assert.deepEqual(hit, {hits:100, hp:0, points:35});
  assert.equal(hit.points + core.bossReward(false), 635);
  assert.equal(hit.points + core.bossReward(true), 2535);
});

test('basketball reaches an elevated target on descent and expires after landing', () => {
  const {vx, vy, vz, gravity, lifetime} = core.basketballTrajectory(2, 6, -8, 4, .148);
  const height = t => 2 + vy*t - gravity*t*t/2;
  const time = 6/vx;
  assert.equal(gravity, 9.81);
  assert.ok(time > vy/gravity);
  assert.ok(Math.abs(height(vy/gravity) - 5.3) < 1e-10);
  assert.ok(Math.abs(vz*time + 8) < 1e-10);
  assert.ok(Math.abs(height(time) - 4) < 1e-10);
  assert.ok(Math.abs(height(lifetime - .08) - .148) < 1e-10);
});

test('vertical and distant throws keep spin within bounds', () => {
  assert.equal(core.basketballTrajectory(2, 0, 0, 2, .148).spinRate, 7.4);
  assert.equal(core.basketballTrajectory(2, 34, 0, 2, .148).spinRate, 14.5);
});

test('roundConfig supports 10-minute kids expedition alongside quick and hour modes', () => {
  assert.equal(core.roundConfig('kids').seconds, 600);
  assert.equal(core.roundConfig('quick').seconds, 30);
  assert.equal(core.roundConfig('hour').seconds, 7200);
});

test('compassBearing maps all 8 Chinese cardinal and intercardinal directions accurately', () => {
  assert.deepEqual(core.compassBearing(0, 73), {dir:'正北', angle:0, distance:73});
  assert.equal(core.compassBearing(50, 50).dir, '东北');
  assert.equal(core.compassBearing(76, 0).dir, '正东');
  assert.equal(core.compassBearing(50, -50).dir, '东南');
  assert.equal(core.compassBearing(0, -60).dir, '正南');
  assert.equal(core.compassBearing(-50, -50).dir, '西南');
  assert.equal(core.compassBearing(-76, 0).dir, '正西');
  assert.equal(core.compassBearing(-50, 50).dir, '西北');
});

test('all 10 EXPLORER_QUESTS verify math elevator floors, islands, weather, and ball physics', () => {
  assert.equal(core.EXPLORER_QUESTS.length, 10);
  assert.equal(core.checkExplorerQuest(core.EXPLORER_QUESTS[0], {equipped:false}), false);
  assert.equal(core.checkExplorerQuest(core.EXPLORER_QUESTS[0], {equipped:true}), true);
  assert.equal(core.checkExplorerQuest(core.EXPLORER_QUESTS[1], {floor:199}), false);
  assert.equal(core.checkExplorerQuest(core.EXPLORER_QUESTS[1], {floor:200}), true);
  assert.equal(core.checkExplorerQuest(core.EXPLORER_QUESTS[3], {floor:72}), true);
  assert.equal(core.checkExplorerQuest(core.EXPLORER_QUESTS[4], {island:3, season:'冬'}), true);
  assert.equal(core.checkExplorerQuest(core.EXPLORER_QUESTS[6], {floor:365}), true);
  assert.equal(core.checkExplorerQuest(core.EXPLORER_QUESTS[9], {floor:600}), true);
  assert.match(core.scienceTipFor({disaster:'龙卷风'}), /上升气流/);
  assert.match(core.scienceTipFor({weather:'冰雹'}), /积雨云/);
});
