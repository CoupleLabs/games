(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GuardianCore = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'mini-games:guardian:v1';
  const LEASE_KEY = 'mini-games:guardian:lease';
  const MAX_DELTA_MS = 5000;
  const RETENTION_DAYS = 14;
  const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;
  const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  const ID_RE = /^[a-z0-9-]+$/;
  const PIN_RE = /^\d{4}$/;
  const ARCADE_GAMES = Object.freeze(['circus', 'snake', 'breakout', 'invaders', 'pong', 'skyfall']);

  const DEFAULTS = Object.freeze({
    enabled: true,
    sessionMinutes: 15,
    breakMinutes: 3,
    weekdayMinutes: 30,
    weekendMinutes: 45,
    curfewStart: '21:00',
    curfewEnd: '07:30',
    graceMinutes: 2,
    puzzleFirstEnabled: false,
    puzzleGoal: 2,
    pinHash: null,
    pinSalt: null,
  });

  function clamp(value, min, max, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.max(min, Math.min(max, Math.round(num)));
  }

  function nonNegative(value) {
    const num = Number(value);
    return Number.isFinite(num) && num > 0 ? num : 0;
  }

  function toDate(value) {
    if (value instanceof Date) return new Date(value.getTime());
    if (typeof value === 'number' && Number.isFinite(value)) return new Date(value);
    return new Date();
  }

  function localDateKey(date) {
    const d = toDate(date);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseLocalDate(key) {
    const match = typeof key === 'string' && key.match(DATE_RE);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const d = new Date(year, month - 1, day);
    if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
      return null;
    }
    return d;
  }

  function isWeekend(date) {
    const day = toDate(date).getDay();
    return day === 0 || day === 6;
  }

  function parseClockMinutes(str) {
    const match = typeof str === 'string' && str.match(TIME_RE);
    if (!match) return null;
    return Number(match[1]) * 60 + Number(match[2]);
  }

  function inCurfew(date, settings) {
    const cfg = settings || DEFAULTS;
    const start = parseClockMinutes(cfg.curfewStart);
    const end = parseClockMinutes(cfg.curfewEnd);
    if (start === null || end === null || start === end) return false;
    const d = toDate(date);
    const current = d.getHours() * 60 + d.getMinutes();
    if (start < end) {
      return current >= start && current < end;
    }
    return current >= start || current < end;
  }

  function createEmptyDay() {
    return {
      usedMs: 0,
      games: {},
      graceUsed: false,
      extraMs: 0,
      puzzlesSolved: 0,
      solvedGames: [],
    };
  }

  function normalizeSettings(raw) {
    const s = raw && typeof raw === 'object' ? raw : {};
    const curfewStart = typeof s.curfewStart === 'string' && TIME_RE.test(s.curfewStart)
      ? s.curfewStart
      : DEFAULTS.curfewStart;
    const curfewEnd = typeof s.curfewEnd === 'string' && TIME_RE.test(s.curfewEnd)
      ? s.curfewEnd
      : DEFAULTS.curfewEnd;
    const hasPin = typeof s.pinHash === 'string' && s.pinHash.length > 0 &&
      typeof s.pinSalt === 'string' && s.pinSalt.length > 0;
    return {
      enabled: s.enabled !== false,
      sessionMinutes: clamp(s.sessionMinutes, 5, 60, DEFAULTS.sessionMinutes),
      breakMinutes: clamp(s.breakMinutes, 1, 15, DEFAULTS.breakMinutes),
      weekdayMinutes: clamp(s.weekdayMinutes, 10, 180, DEFAULTS.weekdayMinutes),
      weekendMinutes: clamp(s.weekendMinutes, 10, 180, DEFAULTS.weekendMinutes),
      curfewStart,
      curfewEnd,
      graceMinutes: clamp(s.graceMinutes, 0, 5, DEFAULTS.graceMinutes),
      puzzleFirstEnabled: Boolean(s.puzzleFirstEnabled),
      puzzleGoal: clamp(s.puzzleGoal, 1, 5, DEFAULTS.puzzleGoal),
      pinHash: hasPin ? s.pinHash : null,
      pinSalt: hasPin ? s.pinSalt : null,
    };
  }

  function normalize(raw, now = Date.now()) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const settings = normalizeSettings(src.settings);
    const today = toDate(now);
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const cutoffMs = todayStart - RETENTION_DAYS * 86400000;

    const days = {};
    if (src.days && typeof src.days === 'object') {
      for (const [key, entry] of Object.entries(src.days)) {
        const parsed = parseLocalDate(key);
        if (!parsed || parsed.getTime() < cutoffMs) continue;
        const games = {};
        if (entry && entry.games && typeof entry.games === 'object') {
          for (const [gid, ms] of Object.entries(entry.games)) {
            if (ID_RE.test(gid)) {
              const v = nonNegative(ms);
              if (v > 0) games[gid] = v;
            }
          }
        }
        const solvedGames = Array.isArray(entry && entry.solvedGames)
          ? [...new Set(entry.solvedGames.filter((id) => typeof id === 'string' && ID_RE.test(id)))]
          : [];
        days[key] = {
          usedMs: nonNegative(entry && entry.usedMs),
          games,
          graceUsed: Boolean(entry && entry.graceUsed),
          extraMs: nonNegative(entry && entry.extraMs),
          puzzlesSolved: Math.floor(nonNegative(entry && entry.puzzlesSolved)),
          solvedGames,
        };
      }
    }

    const sess = src.session && typeof src.session === 'object' ? src.session : {};
    return {
      version: 1,
      settings,
      days,
      session: {
        activeMs: nonNegative(sess.activeMs),
        breakUntil: nonNegative(sess.breakUntil),
        lastActiveAt: nonNegative(sess.lastActiveAt),
        curfewBypassUntil: nonNegative(sess.curfewBypassUntil),
      },
    };
  }

  function cloneData(data) {
    const days = {};
    for (const [k, d] of Object.entries(data.days || {})) {
      days[k] = {
        usedMs: d.usedMs,
        games: { ...(d.games || {}) },
        graceUsed: d.graceUsed,
        extraMs: d.extraMs,
        puzzlesSolved: Math.floor(nonNegative(d.puzzlesSolved)),
        solvedGames: Array.isArray(d.solvedGames) ? d.solvedGames.slice() : [],
      };
    }
    return {
      version: 1,
      settings: { ...data.settings },
      days,
      session: { ...data.session },
    };
  }

  function dailyLimitMs(date, settings, day) {
    const cfg = settings || DEFAULTS;
    const baseMinutes = isWeekend(date) ? cfg.weekendMinutes : cfg.weekdayMinutes;
    return baseMinutes * 60000 + nonNegative(day && day.extraMs);
  }

  function isArcadeGame(gameId) {
    return typeof gameId === 'string' && ARCADE_GAMES.includes(gameId);
  }

  function evaluate(data, now = Date.now(), gameId = null) {
    const state = data && data.settings ? data : normalize(data, now);
    const d = toDate(now);
    const key = localDateKey(d);
    const day = state.days[key] || createEmptyDay();
    const settings = state.settings;
    const limitMs = dailyLimitMs(d, settings, day);
    const remainingDailyMs = Math.max(0, limitMs - day.usedMs);
    const sessionLimitMs = settings.sessionMinutes * 60000;
    const remainingSessionMs = Math.max(0, sessionLimitMs - state.session.activeMs);
    const breakRemainingMs = Math.max(0, state.session.breakUntil - now);
    const puzzlesSolved = Math.floor(nonNegative(day.puzzlesSolved));
    const puzzleGoal = settings.puzzleGoal || DEFAULTS.puzzleGoal;
    const arcadeUnlocked = !settings.puzzleFirstEnabled || puzzlesSolved >= puzzleGoal;

    const curfewBypassed = now < nonNegative(state.session && state.session.curfewBypassUntil);
    let status = 'ok';
    if (!settings.enabled) {
      status = 'disabled';
    } else if (inCurfew(d, settings) && !curfewBypassed) {
      status = 'curfew';
    } else if (day.usedMs >= limitMs) {
      status = 'daily';
    } else if (now < state.session.breakUntil) {
      status = 'break';
    } else if (!arcadeUnlocked && isArcadeGame(gameId)) {
      status = 'puzzle_gate';
    } else if (remainingDailyMs <= 3 * 60000 || remainingSessionMs <= 60000) {
      status = 'warn';
    }

    const canGrace = status === 'daily' && !day.graceUsed && settings.graceMinutes > 0;
    return {
      status,
      remainingDailyMs,
      remainingSessionMs,
      breakRemainingMs,
      canGrace,
      puzzlesSolved,
      puzzleGoal,
      arcadeUnlocked,
    };
  }

  function tick(data, options = {}) {
    const now = Number.isFinite(options.now) ? options.now : Date.now();
    const deltaMs = Math.max(0, Math.min(MAX_DELTA_MS, Number(options.deltaMs) || 0));
    const gameId = typeof options.gameId === 'string' && ID_RE.test(options.gameId) ? options.gameId : null;
    const active = Boolean(options.active);

    const next = cloneData(data && data.settings ? data : normalize(data, now));
    const settings = next.settings;

    // Natural break: long enough idle resets continuous session timer.
    const breakMs = settings.breakMinutes * 60000;
    if (next.session.lastActiveAt > 0 && now - next.session.lastActiveAt >= breakMs) {
      next.session.activeMs = 0;
    }

    if (!active || !settings.enabled || deltaMs <= 0) {
      return next;
    }

    const pre = evaluate(next, now, gameId);
    if (
      pre.status === 'curfew' ||
      pre.status === 'daily' ||
      pre.status === 'break' ||
      pre.status === 'puzzle_gate' ||
      pre.status === 'disabled'
    ) {
      return next;
    }

    const key = localDateKey(now);
    if (!next.days[key]) {
      next.days[key] = createEmptyDay();
    }
    const day = next.days[key];
    day.usedMs += deltaMs;
    if (gameId && gameId !== 'portal') {
      day.games[gameId] = (day.games[gameId] || 0) + deltaMs;
    }
    next.session.activeMs += deltaMs;
    next.session.lastActiveAt = now;

    if (next.session.activeMs >= settings.sessionMinutes * 60000) {
      next.session.breakUntil = now + breakMs;
      next.session.activeMs = 0;
    }

    return next;
  }

  function useGrace(data, now = Date.now()) {
    const next = cloneData(data && data.settings ? data : normalize(data, now));
    const ev = evaluate(next, now);
    if (!ev.canGrace) return next;
    const key = localDateKey(now);
    if (!next.days[key]) next.days[key] = createEmptyDay();
    const limit = dailyLimitMs(now, next.settings, next.days[key]);
    const overshoot = Math.max(0, next.days[key].usedMs - limit);
    next.days[key].graceUsed = true;
    next.days[key].extraMs += overshoot + next.settings.graceMinutes * 60000;
    return next;
  }

  function parentGrant(data, now = Date.now(), minutes = 10) {
    const next = cloneData(data && data.settings ? data : normalize(data, now));
    const add = clamp(minutes, 1, 180, 10) * 60000;
    const key = localDateKey(now);
    if (!next.days[key]) next.days[key] = createEmptyDay();
    next.days[key].extraMs += add;
    return next;
  }

  function endBreak(data) {
    const next = cloneData(data && data.settings ? data : normalize(data));
    next.session.breakUntil = 0;
    next.session.activeMs = 0;
    return next;
  }

  function bypassCurfew(data, now = Date.now(), minutes = 30) {
    const next = cloneData(data && data.settings ? data : normalize(data, now));
    const dur = clamp(minutes, 1, 180, 30) * 60000;
    next.session.curfewBypassUntil = now + dur;
    return next;
  }

  function recordPuzzleSolve(data, gameId, now = Date.now()) {
    const next = cloneData(data && data.settings ? data : normalize(data, now));
    if (typeof gameId !== 'string' || !ID_RE.test(gameId) || gameId === 'portal') {
      return next;
    }
    // Pure non-math arcade runs (circus/snake/pong) do not unlock the puzzle-first gate;
    // all 26 puzzle/board/word/kids games plus math levels do.
    if (gameId === 'circus' || gameId === 'snake' || gameId === 'pong' || gameId === 'skyfall') {
      return next;
    }
    const key = localDateKey(now);
    if (!next.days[key]) next.days[key] = createEmptyDay();
    next.days[key].puzzlesSolved = Math.floor(nonNegative(next.days[key].puzzlesSolved)) + 1;
    if (!next.days[key].solvedGames.includes(gameId)) {
      next.days[key].solvedGames.push(gameId);
    }
    return next;
  }

  function fnv1a32(str) {
    let hash = 0x811c9dc5;
    for (let i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash >>> 0;
  }

  function hashPin(pin, salt) {
    let current = `${String(salt)}:${String(pin)}`;
    let h = 0;
    for (let i = 0; i < 1000; i += 1) {
      h = fnv1a32(current);
      current = h.toString(16).padStart(8, '0') + ':' + String(salt);
    }
    return h.toString(16).padStart(8, '0');
  }

  function setPin(data, pin, salt) {
    const pinStr = String(pin == null ? '' : pin);
    if (!PIN_RE.test(pinStr)) return null;
    const saltStr = String(salt || Math.random().toString(36).slice(2, 10));
    const next = cloneData(data && data.settings ? data : normalize(data));
    next.settings.pinSalt = saltStr;
    next.settings.pinHash = hashPin(pinStr, saltStr);
    return next;
  }

  function clearPin(data) {
    const next = cloneData(data && data.settings ? data : normalize(data));
    next.settings.pinSalt = null;
    next.settings.pinHash = null;
    return next;
  }

  function checkPin(data, pin) {
    const pinStr = String(pin == null ? '' : pin);
    const settings = data && data.settings;
    if (!settings || !settings.pinHash || !settings.pinSalt || !PIN_RE.test(pinStr)) {
      return false;
    }
    return hashPin(pinStr, settings.pinSalt) === settings.pinHash;
  }

  function makeGateQuestion(rand = Math.random) {
    const a = 12 + Math.floor(rand() * 28); // 12..39
    const b = 11 + Math.floor(rand() * 9);  // 11..19
    return { a, b, answer: a * b };
  }

  function verifyParentGate(data, input, currentGate) {
    const trimmed = String(input == null ? '' : input).trim();
    const settings = data && data.settings;
    const hasPin = Boolean(settings && settings.pinHash && settings.pinSalt);
    if (hasPin) {
      if (checkPin(data, trimmed)) {
        return { ok: true, error: '' };
      }
      return { ok: false, error: '密码不正确，请重试。' };
    }
    if (currentGate && /^\d+$/.test(trimmed) && Number(trimmed) === currentGate.answer) {
      return { ok: true, error: '' };
    }
    return { ok: false, error: '答案不对，请再算一次。' };
  }

  function weeklyReport(data, now = Date.now()) {
    const state = data && data.settings ? data : normalize(data, now);
    const base = toDate(now);
    const out = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
      const key = localDateKey(d);
      const day = state.days[key];
      const usedMs = day ? day.usedMs : 0;
      const topGames = day
        ? Object.entries(day.games || {})
            .filter(([, ms]) => ms > 0)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([id, ms]) => ({ id, minutes: Math.max(1, Math.round(ms / 60000)) }))
        : [];
      out.push({
        date: key,
        minutes: Math.round(usedMs / 60000),
        puzzlesSolved: day ? Math.floor(nonNegative(day.puzzlesSolved)) : 0,
        topGames,
      });
    }
    return out;
  }

  return {
    STORAGE_KEY,
    LEASE_KEY,
    ARCADE_GAMES,
    DEFAULTS,
    isArcadeGame,
    localDateKey,
    isWeekend,
    inCurfew,
    dailyLimitMs,
    normalize,
    evaluate,
    tick,
    useGrace,
    parentGrant,
    endBreak,
    bypassCurfew,
    recordPuzzleSolve,
    hashPin,
    setPin,
    clearPin,
    checkPin,
    makeGateQuestion,
    verifyParentGate,
    weeklyReport,
  };
});
