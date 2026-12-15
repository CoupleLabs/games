(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MakeTenCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const VALID_TARGETS = [5, 10, 20, 100];
  const MODES = [
    { id: "make-five", name: "凑 5 热身", kind: "sum", target: 5, instruction: "点两张卡，让它们加起来等于 5。" },
    { id: "make-ten", name: "凑 10 基础", kind: "sum", target: 10, instruction: "点两张卡，让它们加起来等于 10。" },
    { id: "make-twenty", name: "凑 20 进位", kind: "sum", target: 20, instruction: "练习 20 以内进位加法，找出相加等于 20 的两张卡！" },
    { id: "make-hundred", name: "凑 100 心算", kind: "sum", target: 100, instruction: "个位凑十、十位凑九：找出相加等于 100 的两张卡！" },
    { id: "mult-match", name: "乘法口诀配对", kind: "mult", target: 0, instruction: "把乘法算式卡和它对应的得数卡配成一对！" },
  ];

  function drawRand(randomFn) {
    const raw = randomFn();
    if (!Number.isFinite(raw) || raw < 0 || raw >= 1) {
      throw Error("Invalid random value");
    }
    return raw;
  }

  function shuffleCards(cards, randomFn) {
    for (let i = cards.length - 1; i > 0; i -= 1) {
      const raw = drawRand(randomFn);
      const j = Math.floor(raw * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
  }

  function buildMultCards(randomFn) {
    const allPairs = [];
    for (let a = 2; a <= 9; a += 1) {
      for (let b = a; b <= 9; b += 1) {
        allPairs.push([a, b, a * b]);
      }
    }
    const usedProducts = new Set();
    const chosen = [];
    for (let pick = 0; pick < 4; pick += 1) {
      const candidates = allPairs.filter((p) => !usedProducts.has(p[2]));
      const idx = Math.floor(drawRand(randomFn) * candidates.length);
      const item = candidates[idx];
      usedProducts.add(item[2]);
      chosen.push(item);
    }
    const cards = [];
    chosen.forEach(([a, b, prod], i) => {
      cards.push(
        { id: 2 * i, value: prod, label: `${a} × ${b}`, role: "expr" },
        { id: 2 * i + 1, value: prod, label: String(prod), role: "num" }
      );
    });
    shuffleCards(cards, randomFn);
    return cards;
  }

  function createGame({ target = 10, kind = "sum", randomFn = Math.random } = {}) {
    const modeKind = kind === "mult" || target === 0 ? "mult" : "sum";
    if (modeKind === "mult") {
      const cards = buildMultCards(randomFn);
      return {
        kind: "mult",
        target: 0,
        cards,
        selectedIds: [],
        matchedIds: [],
        attempts: 0,
        locked: false,
        lastEquation: "",
        status: "playing",
      };
    }

    if (!VALID_TARGETS.includes(target)) throw Error("Invalid target");
    const cards = [];
    for (let i = 0; i < 4; i += 1) {
      const raw = drawRand(randomFn);
      const a = 1 + Math.floor(raw * (target - 1));
      const b = target - a;
      cards.push(
        { id: 2 * i, value: a, label: String(a), role: "num" },
        { id: 2 * i + 1, value: b, label: String(b), role: "num" }
      );
    }
    shuffleCards(cards, randomFn);
    return {
      kind: "sum",
      target,
      cards,
      selectedIds: [],
      matchedIds: [],
      attempts: 0,
      locked: false,
      lastEquation: "",
      status: "playing",
    };
  }

  function cardsMatch(s, c1, c2) {
    if (s.kind === "mult") {
      return c1.value === c2.value && c1.role !== c2.role;
    }
    return c1.value + c2.value === s.target;
  }

  function formatAttemptEquation(s, c1, c2, matched) {
    const l1 = c1.label || String(c1.value);
    const l2 = c2.label || String(c2.value);
    if (s.kind === "mult") {
      return matched ? `${l1} = ${l2} ✓` : `${l1} ≠ ${l2}`;
    }
    const sum = c1.value + c2.value;
    return matched
      ? `${c1.value} + ${c2.value} = ${s.target} ✓`
      : `${c1.value} + ${c2.value} = ${sum} ≠ ${s.target}`;
  }

  function deselectCard(s, id) {
    if (s.status === "won" || s.locked || !s.selectedIds.includes(id)) return s;
    return {
      ...s,
      selectedIds: s.selectedIds.filter((x) => x !== id),
    };
  }

  function selectCard(s, id) {
    if (
      s.status === "won" ||
      s.locked ||
      s.matchedIds.includes(id) ||
      s.selectedIds.includes(id) ||
      !s.cards.some((c) => c.id === id)
    )
      return s;
    const selectedIds = [...s.selectedIds, id];
    if (selectedIds.length === 1) return { ...s, selectedIds };
    const c1 = s.cards.find((c) => c.id === selectedIds[0]);
    const c2 = s.cards.find((c) => c.id === selectedIds[1]);
    const matched = cardsMatch(s, c1, c2);
    const lastEquation = formatAttemptEquation(s, c1, c2, matched);
    if (!matched) {
      return { ...s, selectedIds, locked: true, attempts: s.attempts + 1, lastEquation };
    }
    const matchedIds = [...s.matchedIds, ...selectedIds];
    return {
      ...s,
      selectedIds: [],
      matchedIds,
      attempts: s.attempts + 1,
      lastEquation,
      status: matchedIds.length === s.cards.length ? "won" : "playing",
    };
  }

  function resolveAttempt(s) {
    return s.locked ? { ...s, selectedIds: [], locked: false } : s;
  }

  function getHint(s) {
    const cards = s.cards.filter((c) => !s.matchedIds.includes(c.id));
    const a = s.selectedIds.length
      ? cards.find((c) => c.id === s.selectedIds[0])
      : cards[0];
    if (!a) return null;
    const b = cards.find((c) => c.id !== a.id && cardsMatch(s, a, c));
    if (!b) return null;
    if (s.kind === "mult") {
      return {
        ids: [a.id, b.id],
        text: `想想乘法口诀：${a.label} 和 ${b.label} 是一对！`,
      };
    }
    return {
      ids: [a.id, b.id],
      text: `${a.value} 还需要 ${b.value}，合起来正好是 ${s.target}。`,
    };
  }

  function starsFor(s) {
    if (s.status !== "won") return 0;
    if (s.attempts <= 4) return 3;
    if (s.attempts <= 6) return 2;
    return 1;
  }

  return { MODES, createGame, selectCard, deselectCard, resolveAttempt, getHint, starsFor };
});
