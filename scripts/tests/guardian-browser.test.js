const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Core = require('../../src/guardian-core');
const script = new vm.Script(fs.readFileSync(require.resolve('../../src/guardian.js'), 'utf8'));

// Run the page controller with a Saturday clock and isolated storage.
function page({ used = 0, session = 0, mode = 'normal' } = {}) {
  let now = new Date(2026, 11, 19, 10).getTime();
  const key = Core.localDateKey(now);
  const store = new Map([[Core.STORAGE_KEY, JSON.stringify({
    settings: { puzzleFirstEnabled: false, quizSchemaVersion: 2 },
    days: { [key]: { usedMs: used } }, session: { activeMs: session, lastActiveAt: now },
  })]]);
  const storage = {
    mode,
    getItem(k) {
      if (this.mode === 'blocked') throw new Error('unavailable');
      return store.get(k) ?? null;
    },
    setItem(k, value) {
      if (this.mode !== 'normal') throw new Error('cannot save');
      store.set(k, value);
    },
    removeItem(k) { store.delete(k); },
  };
  const events = [];
  const elements = {};
  function element() {
    return {
      append(...children) {
        this.children = children;
        for (const node of children) if (node.id) elements[node.id] = node;
      },
      appendChild() {}, setAttribute() {}, addEventListener() {}, querySelector() { return null; },
    };
  }
  let tick, input;
  const ctx = {
    GuardianCore: Core, localStorage: storage, Date: { now: () => now },
    document: {
      head: element(), body: element(), visibilityState: 'visible', createElement: element,
      querySelector: s => s.includes('data-game') ? { dataset: { game: 'snake' } } : null,
      getElementById: id => elements[id], addEventListener() {},
    },
    setInterval(fn) { tick = fn; },
    addEventListener(type, fn) { if (type === 'pointerdown') input = fn; },
    CustomEvent: class { constructor(type) { this.type = type; } },
    dispatchEvent(event) { events.push(event.type); },
  };
  ctx.window = ctx;
  script.runInNewContext(ctx);
  return {
    api: ctx.Guardian, storage, events, key, elements,
    advance(seconds) {
      for (let i = 0; i < seconds; i++) {
        now += 1000;
        if (i % 30 === 0) input();
        tick();
      }
    },
  };
}

test('readable stale storage cannot reset play time or cancel a break', () => {
  const p = page({ used: 899000, session: 899000, mode: 'read-only' });
  p.advance(1);
  assert.equal(p.api.today().usedMs, 900000);
  assert.equal(p.api.status().status, 'break');
  assert.equal(p.elements['guardian-overlay'].hidden, false);
  p.advance(179);
  assert.equal(p.api.today().usedMs, 900000);
  assert.equal(p.api.status().breakRemainingMs, 1000);
  p.advance(1);
  assert.equal(p.elements['guardian-overlay'].hidden, true);
  assert.deepEqual(p.events, ['guardian:pause', 'guardian:resume']);
});

test('normal storage and completely blocked storage both count active play', () => {
  for (const mode of ['normal', 'blocked']) {
    const p = page({ mode });
    if (mode === 'blocked') {
      for (let i = 0; i < Core.DEFAULTS.puzzleGoal; i++) p.api.recordSolve('sudoku');
    }
    p.advance(65);
    assert.equal(p.api.today().usedMs, 65000);
  }
});

test('when writes recover the next save includes time spent in memory', () => {
  const p = page({ used: 60000, mode: 'read-only' });
  p.advance(2);
  p.storage.mode = 'normal';
  p.advance(1);
  const saved = JSON.parse(p.storage.getItem(Core.STORAGE_KEY));
  assert.equal(saved.days[p.key].usedMs, 63000);
});

test('retry never overwrites a newer snapshot from another tab', () => {
  const p = page({ mode: 'read-only' });
  p.advance(1);
  p.storage.mode = 'normal';
  const other = JSON.stringify({ settings: { weekendMinutes: 20 } });
  p.storage.setItem(Core.STORAGE_KEY, other);
  p.advance(1);
  assert.equal(p.storage.getItem(Core.STORAGE_KEY), other);
});

test('reminder distinguishes an upcoming break from the daily limit', () => {
  const p = page({ used: 839000, session: 839000 });
  const pill = p.elements['guardian-pill'];
  assert.equal(pill.hidden, true);
  p.advance(1);
  assert.equal(p.api.status().remainingDailyMs, 31 * 60000);
  assert.equal(pill.hidden, false);
  assert.equal(pill.children[0].textContent, '再玩 1 分钟就要休息啦');
});

test('reminder uses the daily label when the daily limit comes first or ties', () => {
  for (const [used, session, minutes] of [[42, 0, 3], [44, 14, 1]]) {
    const p = page({ used: used * 60000, session: session * 60000 });
    const pill = p.elements['guardian-pill'];
    assert.equal(pill.hidden, false);
    assert.equal(pill.children[0].textContent, `今天还能玩 ${minutes} 分钟`);
  }
});
