const { test } = require('node:test');
const assert = require('node:assert/strict');
const G = require('../../src/guardian-core');

function localMs(year, month, day, hour = 10, minute = 0) {
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

test('curfew boundaries handle overnight range and equal start/end disables curfew', () => {
  const s = { ...G.DEFAULTS, curfewStart: '21:00', curfewEnd: '07:30' };
  assert.equal(G.inCurfew(new Date(2026, 11, 14, 21, 0), s), true);
  assert.equal(G.inCurfew(new Date(2026, 11, 14, 23, 59), s), true);
  assert.equal(G.inCurfew(new Date(2026, 11, 15, 7, 29), s), true);
  assert.equal(G.inCurfew(new Date(2026, 11, 14, 20, 59), s), false);
  assert.equal(G.inCurfew(new Date(2026, 11, 15, 7, 30), s), false);
  assert.equal(G.inCurfew(new Date(2026, 11, 14, 22, 0), { ...s, curfewStart: '21:00', curfewEnd: '21:00' }), false);
});

test('weekday vs weekend limits apply local dates accurately', () => {
  // 2026-12-14 is Monday; 2026-12-13 is Sunday; 2026-12-12 is Saturday.
  const mon = localMs(2026, 12, 14, 15, 0);
  const sat = localMs(2026, 12, 12, 15, 0);
  const sun = localMs(2026, 12, 13, 15, 0);
  assert.equal(G.isWeekend(mon), false);
  assert.equal(G.isWeekend(sat), true);
  assert.equal(G.isWeekend(sun), true);
  assert.equal(G.dailyLimitMs(mon, G.DEFAULTS), 30 * 60000);
  assert.equal(G.dailyLimitMs(sat, G.DEFAULTS), 45 * 60000);
});

test('tick ignores inactive frames, clamps deltaMs to 5000, and does not mutate input', () => {
  const now = localMs(2026, 12, 14, 15, 0);
  const initial = G.normalize({ settings: { puzzleFirstEnabled: false } }, now);
  const idle = G.tick(initial, { now, deltaMs: 2000, gameId: 'circus', active: false });
  assert.equal(idle.session.activeMs, 0);
  assert.deepEqual(idle.days, {});

  const jumped = G.tick(initial, { now, deltaMs: 60000, gameId: 'circus', active: true });
  assert.equal(initial.session.activeMs, 0);
  assert.equal(jumped.session.activeMs, 5000);
  const key = G.localDateKey(now);
  assert.equal(jumped.days[key].usedMs, 5000);
  assert.equal(jumped.days[key].games.circus, 5000);
});

test('15-minute continuous session triggers break and natural idle resets session', () => {
  let now = localMs(2026, 12, 14, 15, 0);
  let data = G.normalize({ settings: { puzzleFirstEnabled: false } }, now);
  // Accumulate 14m 55s
  for (let i = 0; i < 179; i += 1) {
    now += 5000;
    data = G.tick(data, { now, deltaMs: 5000, gameId: 'snake', active: true });
  }
  assert.equal(G.evaluate(data, now).status, 'warn');

  // Final 5s hits 15m -> triggers 3m break
  now += 5000;
  data = G.tick(data, { now, deltaMs: 5000, gameId: 'snake', active: true });
  const ev = G.evaluate(data, now);
  assert.equal(ev.status, 'break');
  assert.equal(ev.breakRemainingMs, 3 * 60000);

  // During break, tick does not accumulate more time
  const frozenUsed = data.days[G.localDateKey(now)].usedMs;
  const duringBreak = G.tick(data, { now: now + 5000, deltaMs: 5000, gameId: 'snake', active: true });
  assert.equal(duringBreak.days[G.localDateKey(now)].usedMs, frozenUsed);

  // Natural idle longer than breakMinutes resets activeMs
  let natural = G.normalize({ settings: { puzzleFirstEnabled: false } }, now);
  natural = G.tick(natural, { now, deltaMs: 5000, gameId: 'maze', active: true });
  assert.equal(natural.session.activeMs, 5000);
  const afterIdle = G.tick(natural, { now: now + 3 * 60000, deltaMs: 0, gameId: 'maze', active: false });
  assert.equal(afterIdle.session.activeMs, 0);
});

test('daily lock allows grace once, parentGrant adds extra time, and disabled unlocks all', () => {
  let now = localMs(2026, 12, 14, 15, 0);
  const key = G.localDateKey(now);
  let data = G.normalize({
    days: { [key]: { usedMs: 30 * 60000, games: { circus: 30 * 60000 }, graceUsed: false, extraMs: 0 } },
  }, now);

  let ev = G.evaluate(data, now);
  assert.equal(ev.status, 'daily');
  assert.equal(ev.canGrace, true);

  data = G.useGrace(data, now);
  ev = G.evaluate(data, now);
  assert.equal(ev.status, 'warn');
  assert.equal(ev.remainingDailyMs, 2 * 60000);

  // Burn the 2m grace -> daily lock again, grace cannot be reused
  data.days[key].usedMs += 2 * 60000;
  ev = G.evaluate(data, now);
  assert.equal(ev.status, 'daily');
  assert.equal(ev.canGrace, false);

  const ignored = G.useGrace(data, now);
  assert.equal(ignored.days[key].extraMs, data.days[key].extraMs);

  // Parent grants +10 minutes
  data = G.parentGrant(data, now, 10);
  ev = G.evaluate(data, now);
  assert.equal(ev.status, 'ok');
  assert.equal(ev.remainingDailyMs, 10 * 60000);

  // Disabled overrides curfew/daily/break
  const disabled = G.normalize({ ...data, settings: { ...data.settings, enabled: false } }, now);
  assert.equal(G.evaluate(disabled, localMs(2026, 12, 14, 22, 30)).status, 'disabled');
});

test('PIN hashing/verification and multiplication gate question work deterministically', () => {
  const base = G.normalize(null);
  assert.equal(G.setPin(base, '123'), null);
  assert.equal(G.setPin(base, 'abcd'), null);
  const withPin = G.setPin(base, '2580', 'fixedsalt');
  assert.ok(withPin.settings.pinHash);
  assert.notEqual(withPin.settings.pinHash, '2580');
  assert.equal(G.checkPin(withPin, '2580'), true);
  assert.equal(G.checkPin(withPin, '0000'), false);

  const q = G.makeGateQuestion(() => 0.5);
  assert.ok(q.a >= 13 && q.a <= 29);
  assert.ok(q.b >= 12 && q.b <= 19);
  assert.notEqual(q.b, 11);
  assert.ok(q.c >= 17 && q.c <= 49);
  assert.equal(q.answer, q.a * q.b + q.c);
  assert.equal(q.prompt, `${q.a} × ${q.b} + ${q.c}`);
});

test('normalize clamps out-of-range settings, prunes days older than 14 days, and weeklyReport spans 7 days', () => {
  const now = localMs(2026, 12, 14, 15, 0);
  const data = G.normalize({
    settings: {
      sessionMinutes: 2,
      breakMinutes: 99,
      weekdayMinutes: 999,
      weekendMinutes: -5,
      graceMinutes: 12,
      curfewStart: '99:99',
      curfewEnd: 'bad',
    },
    days: {
      '2026-11-20': { usedMs: 600000, games: { snake: 600000 } },
      '2026-12-14': { usedMs: 900000, games: { circus: 600000, sudoku: 300000 } },
    },
  }, now);

  assert.equal(data.settings.sessionMinutes, 5);
  assert.equal(data.settings.breakMinutes, 15);
  assert.equal(data.settings.weekdayMinutes, 180);
  assert.equal(data.settings.weekendMinutes, 10);
  assert.equal(data.settings.graceMinutes, 5);
  assert.equal(data.settings.curfewStart, '21:00');
  assert.equal(data.settings.curfewEnd, '07:30');
  assert.equal(data.days['2026-11-20'], undefined);
  assert.ok(data.days['2026-12-14']);

  const report = G.weeklyReport(data, now);
  assert.equal(report.length, 7);
  const todayRow = report[report.length - 1];
  assert.equal(todayRow.date, '2026-12-14');
  assert.equal(todayRow.minutes, 15);
  assert.equal(todayRow.topGames[0].id, 'circus');
});

test('puzzleFirstEnabled supports all-game default scope, arcade-only scope, legacy migration, and quiz solves', () => {
  const now = localMs(2026, 12, 14, 15, 0);

  // Default state enables puzzle_gate across all games (goal 3), leaving portal unlocked
  let fresh = G.normalize(null, now);
  assert.equal(fresh.settings.puzzleFirstEnabled, true);
  assert.equal(fresh.settings.puzzleGateScope, 'all');
  assert.equal(fresh.settings.puzzleGoal, 3);
  assert.equal(fresh.settings.studyBonusMinutes, 5);
  assert.equal(G.evaluate(fresh, now, '2048').status, 'puzzle_gate');
  assert.equal(G.evaluate(fresh, now, 'circus').status, 'puzzle_gate');
  assert.equal(G.evaluate(fresh, now, 'portal').status, 'ok');
  assert.equal(G.evaluate(fresh, now).status, 'ok');

  // Solving 3 illustrated quiz cards across math/chinese/english unlocks all games and records subject stats
  fresh = G.recordQuizSolve(fresh, { questionId: 'math-make100', subject: 'math' }, now);
  fresh = G.recordQuizSolve(fresh, { questionId: 'cn-story-caochong', subject: 'chinese' }, now);
  assert.equal(G.evaluate(fresh, now, '2048').status, 'puzzle_gate');
  fresh = G.recordQuizSolve(fresh, { questionId: 'ket-sign-zoo', subject: 'english' }, now);
  const unlockedAll = G.evaluate(fresh, now, '2048');
  assert.equal(unlockedAll.status, 'ok');
  assert.equal(unlockedAll.quizSolved, 3);
  assert.deepEqual(unlockedAll.quizSubjects, { math: 1, chinese: 1, english: 1 });
  assert.deepEqual(fresh.quiz.seenIds, ['math-make100', 'cn-story-caochong', 'ket-sign-zoo']);

  // Legacy v1 stored payload without quizSchemaVersion migrates to puzzleFirstEnabled: true once;
  // v2 payload with puzzleFirstEnabled: false persists parent opt-out.
  const migrated = G.normalize({ version: 1, settings: { puzzleFirstEnabled: false } }, now);
  assert.equal(migrated.settings.puzzleFirstEnabled, true);
  assert.equal(migrated.settings.quizSchemaVersion, 2);
  const optedOut = G.normalize({ version: 1, settings: { puzzleFirstEnabled: false, quizSchemaVersion: 2 } }, now);
  assert.equal(optedOut.settings.puzzleFirstEnabled, false);

  // Arcade-only scope gates arcade games while keeping puzzle games unlocked
  let data = G.normalize({
    settings: { puzzleFirstEnabled: true, puzzleGateScope: 'arcade', puzzleGoal: 2 },
  }, now);
  assert.equal(G.evaluate(data, now, 'circus').status, 'puzzle_gate');
  assert.equal(G.evaluate(data, now, 'snake').status, 'puzzle_gate');
  assert.equal(G.evaluate(data, now, 'skyfall').status, 'puzzle_gate');
  assert.equal(G.evaluate(data, now, 'sudoku').status, 'ok');
  assert.equal(G.evaluate(data, now).status, 'ok');

  // Pure arcade runs do not increment puzzlesSolved
  data = G.recordPuzzleSolve(data, 'circus', now);
  data = G.recordPuzzleSolve(data, 'skyfall', now);
  assert.equal(G.evaluate(data, now, 'circus').puzzlesSolved, 0);
  assert.equal(G.evaluate(data, now, 'skyfall').status, 'puzzle_gate');

  // Solving 2 puzzles unlocks arcade games
  data = G.recordPuzzleSolve(data, 'sudoku', now);
  assert.equal(G.evaluate(data, now, 'circus').status, 'puzzle_gate');
  assert.equal(G.evaluate(data, now, 'circus').puzzlesSolved, 1);

  data = G.recordPuzzleSolve(data, 'tangram', now);
  const unlocked = G.evaluate(data, now, 'circus');
  assert.equal(unlocked.status, 'ok');
  assert.equal(unlocked.arcadeUnlocked, true);
  assert.equal(unlocked.puzzlesSolved, 2);
});

test('claimStudyBonus grants extra play minutes once per day when daily limit is hit', () => {
  const now = localMs(2026, 12, 14, 15, 0);
  const key = G.localDateKey(now);
  let data = G.normalize({
    settings: { puzzleFirstEnabled: false, studyBonusMinutes: 5 },
    days: { [key]: { usedMs: 30 * 60000, games: { circus: 30 * 60000 }, graceUsed: true, extraMs: 0 } },
  }, now);

  let ev = G.evaluate(data, now, 'circus');
  assert.equal(ev.status, 'daily');
  assert.equal(ev.canStudyBonus, true);

  data = G.claimStudyBonus(data, now);
  ev = G.evaluate(data, now, 'circus');
  assert.equal(ev.status, 'ok');
  assert.equal(ev.remainingDailyMs, 5 * 60000);

  // Burn the 5m bonus -> daily lock again, cannot claim second time today
  data.days[key].usedMs += 5 * 60000;
  ev = G.evaluate(data, now, 'circus');
  assert.equal(ev.status, 'daily');
  assert.equal(ev.canStudyBonus, false);
  const second = G.claimStudyBonus(data, now);
  assert.equal(second.days[key].extraMs, data.days[key].extraMs);

  // Disabled when studyBonusMinutes === 0
  const disabledBonus = G.normalize({
    settings: { puzzleFirstEnabled: false, studyBonusMinutes: 0 },
    days: { [key]: { usedMs: 30 * 60000, games: { circus: 30 * 60000 } } },
  }, now);
  assert.equal(G.evaluate(disabledBonus, now, 'circus').canStudyBonus, false);
});

test('bypassCurfew persists curfew bypass across evaluations and expires after granted minutes', () => {
  const nightNow = localMs(2026, 12, 14, 21, 30);
  let data = G.normalize({ settings: { puzzleFirstEnabled: false } }, nightNow);
  assert.equal(G.evaluate(data, nightNow, '2048').status, 'curfew');

  data = G.bypassCurfew(data, nightNow, 30);
  const restored = G.normalize(JSON.parse(JSON.stringify(data)), nightNow);
  assert.equal(G.evaluate(restored, nightNow + 10 * 60000, 'sudoku').status, 'ok');
  assert.equal(G.evaluate(restored, nightNow + 29 * 60000, '2048').status, 'ok');
  assert.equal(G.evaluate(restored, nightNow + 30 * 60000, '2048').status, 'curfew');
});

test('auth lockout enforces 3-strike 60s freeze and clearAuthFailures resets counter', () => {
  const now = localMs(2026, 12, 14, 15, 0);
  let data = G.normalize({ settings: { puzzleFirstEnabled: false } }, now);
  data = G.recordAuthFailure(data, now);
  assert.equal(data.session.authFailures, 1);
  assert.equal(G.evaluate(data, now).authLockRemainingMs, 0);

  data = G.recordAuthFailure(data, now + 1000);
  assert.equal(data.session.authFailures, 2);
  assert.equal(G.evaluate(data, now + 1000).authLockRemainingMs, 0);

  data = G.recordAuthFailure(data, now + 2000);
  assert.equal(data.session.authFailures, 0);
  assert.equal(G.evaluate(data, now + 2000).authLockRemainingMs, 60000);
  assert.equal(G.evaluate(data, now + 62000).authLockRemainingMs, 0);

  data = G.recordAuthFailure(data, now + 70000);
  data = G.clearAuthFailures(data);
  assert.equal(data.session.authFailures, 0);
  assert.equal(data.session.authLockUntil, 0);
});

test('backward clock rollback triggers clock lock and syncClock / shiftBreakUntil / appendAudit work', () => {
  const t0 = localMs(2026, 12, 14, 15, 0);
  let data = G.normalize({ settings: { puzzleFirstEnabled: false } }, t0);
  data = G.tick(data, { now: t0, deltaMs: 5000, gameId: 'snake', active: true });
  assert.equal(data.session.maxObservedAt, t0);

  // Rolling clock backward by 5 minutes triggers clock lock
  const rolledBack = t0 - 5 * 60000;
  assert.equal(G.evaluate(data, rolledBack, 'snake').status, 'clock');

  // Parent syncClock recalibrates baseline
  data = G.syncClock(data, rolledBack);
  assert.equal(data.session.maxObservedAt, rolledBack);
  assert.equal(G.evaluate(data, rolledBack, 'snake').status, 'ok');

  // shiftBreakUntil pushes break deadline forward when OS clock jumps ahead
  data = G.normalize({
    settings: { puzzleFirstEnabled: false },
    session: { breakUntil: t0 + 180000, maxObservedAt: t0 },
  }, t0);
  const shifted = G.shiftBreakUntil(data, 120000);
  assert.equal(shifted.session.breakUntil, t0 + 300000);

  // appendAudit caps at 20 entries and keeps newest last
  let audited = G.normalize(null, t0);
  for (let i = 0; i < 25; i += 1) {
    audited = G.appendAudit(audited, `action-${i}`, t0 + i * 1000);
  }
  assert.equal(audited.auditLog.length, 20);
  assert.equal(audited.auditLog[0].action, 'action-5');
  assert.equal(audited.auditLog[19].action, 'action-24');
});

test('recordQuizMistake tracks mistakes and first-try recordQuizSolve clears them and unlocks notebook card', () => {
  const now = localMs(2026, 12, 14, 15, 0);
  let data = G.normalize(null, now);
  data = G.recordQuizMistake(data, 'math-make100-dyn-123', now);
  assert.deepEqual(data.quiz.mistakeIds, ['math-make100']);

  // Solving after wrong tries keeps it in mistakeIds for spaced review, while unlocking card
  data = G.recordQuizSolve(data, { questionId: 'math-make100-dyn-456', subject: 'math', wrongTries: 1 }, now);
  assert.ok(data.quiz.unlockedIds.includes('math-make100'));
  assert.ok(data.quiz.mistakeIds.includes('math-make100'));

  // Solving cleanly on first try clears it from mistakeIds
  data = G.recordQuizSolve(data, { questionId: 'math-make100-dyn-789', subject: 'math', wrongTries: 0 }, now);
  assert.equal(data.quiz.mistakeIds.includes('math-make100'), false);
});
