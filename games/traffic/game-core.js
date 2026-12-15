(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TrafficCore = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const EXTRA_LEVELS = [
    {
      id: "traffic-extra-01",
      title: "回旋停车场",
      targetId: "A",
      exitRow: 2,
      vehicles: [
        { id: "A", x: 1, y: 2, length: 2, axis: "h" },
        { id: "B", x: 0, y: 1, length: 3, axis: "v" },
        { id: "C", x: 3, y: 1, length: 2, axis: "v" },
        { id: "D", x: 4, y: 2, length: 3, axis: "v" },
        { id: "E", x: 1, y: 0, length: 3, axis: "h" },
        { id: "F", x: 1, y: 3, length: 2, axis: "h" },
        { id: "G", x: 1, y: 4, length: 2, axis: "v" },
        { id: "H", x: 2, y: 5, length: 3, axis: "h" },
        { id: "I", x: 4, y: 0, length: 2, axis: "h" },
      ],
      solution: [
        { id: "E", delta: -1 },
        { id: "C", delta: -1 },
        { id: "F", delta: 1 },
        { id: "G", delta: -1 },
        { id: "H", delta: -2 },
        { id: "D", delta: 1 },
        { id: "A", delta: 3 },
      ],
      instruction: "进阶 1「回旋停车场」：先腾出底部通道，让右侧大卡车往下挪！（最优 7 步）",
    },
    {
      id: "traffic-extra-02",
      title: "早高峰十字口",
      targetId: "A",
      exitRow: 2,
      vehicles: [
        { id: "A", x: 1, y: 2, length: 2, axis: "h" },
        { id: "B", x: 0, y: 0, length: 2, axis: "h" },
        { id: "C", x: 0, y: 1, length: 3, axis: "v" },
        { id: "D", x: 0, y: 4, length: 2, axis: "v" },
        { id: "E", x: 3, y: 1, length: 3, axis: "v" },
        { id: "F", x: 5, y: 0, length: 3, axis: "v" },
        { id: "G", x: 4, y: 4, length: 2, axis: "h" },
        { id: "H", x: 2, y: 5, length: 3, axis: "h" },
      ],
      solution: [
        { id: "B", delta: 1 },
        { id: "C", delta: -1 },
        { id: "D", delta: -1 },
        { id: "G", delta: -3 },
        { id: "F", delta: 3 },
        { id: "H", delta: -2 },
        { id: "E", delta: 2 },
        { id: "A", delta: 3 },
      ],
      instruction: "进阶 2「早高峰十字口」：左边的车要先往上让位，连锁打开出口通道！（最优 8 步）",
    },
    {
      id: "traffic-extra-03",
      title: "双卡车封锁",
      targetId: "A",
      exitRow: 2,
      vehicles: [
        { id: "A", x: 0, y: 2, length: 2, axis: "h" },
        { id: "B", x: 2, y: 1, length: 2, axis: "v" },
        { id: "C", x: 3, y: 0, length: 3, axis: "v" },
        { id: "D", x: 4, y: 1, length: 3, axis: "v" },
        { id: "E", x: 0, y: 0, length: 3, axis: "h" },
        { id: "F", x: 1, y: 3, length: 2, axis: "h" },
        { id: "G", x: 0, y: 3, length: 3, axis: "v" },
        { id: "H", x: 2, y: 4, length: 3, axis: "h" },
        { id: "I", x: 3, y: 5, length: 3, axis: "h" },
      ],
      solution: [
        { id: "C", delta: 1 },
        { id: "E", delta: 3 },
        { id: "B", delta: -1 },
        { id: "A", delta: 1 },
        { id: "G", delta: -3 },
        { id: "H", delta: -2 },
        { id: "I", delta: -3 },
        { id: "C", delta: 2 },
        { id: "D", delta: 2 },
        { id: "A", delta: 3 },
      ],
      instruction: "进阶 3「双卡车封锁」：两辆长巴士并排挡路，想想怎样把底下两排横车向左移！（最优 10 步）",
    },
    {
      id: "traffic-extra-04",
      title: "巴士大挪移",
      targetId: "A",
      exitRow: 2,
      vehicles: [
        { id: "A", x: 1, y: 2, length: 2, axis: "h" },
        { id: "B", x: 0, y: 0, length: 3, axis: "v" },
        { id: "C", x: 3, y: 0, length: 3, axis: "v" },
        { id: "D", x: 5, y: 1, length: 3, axis: "v" },
        { id: "E", x: 1, y: 0, length: 2, axis: "h" },
        { id: "F", x: 1, y: 3, length: 2, axis: "h" },
        { id: "G", x: 3, y: 4, length: 3, axis: "h" },
        { id: "H", x: 2, y: 4, length: 2, axis: "v" },
      ],
      solution: [
        { id: "B", delta: 3 },
        { id: "A", delta: -1 },
        { id: "E", delta: -1 },
        { id: "F", delta: 2 },
        { id: "H", delta: -4 },
        { id: "A", delta: 1 },
        { id: "B", delta: -2 },
        { id: "F", delta: -2 },
        { id: "G", delta: -3 },
        { id: "C", delta: 3 },
        { id: "D", delta: 2 },
        { id: "A", delta: 3 },
      ],
      instruction: "进阶 4「巴士大挪移」：有时主角红车要先退一步，才能给其他车让出通道！（最优 12 步）",
    },
    {
      id: "traffic-extra-05",
      title: "校车出站记",
      targetId: "A",
      exitRow: 2,
      vehicles: [
        { id: "A", x: 0, y: 2, length: 2, axis: "h" },
        { id: "B", x: 2, y: 0, length: 3, axis: "v" },
        { id: "C", x: 3, y: 1, length: 2, axis: "v" },
        { id: "D", x: 4, y: 0, length: 2, axis: "h" },
        { id: "E", x: 5, y: 2, length: 3, axis: "v" },
        { id: "F", x: 1, y: 3, length: 3, axis: "h" },
        { id: "G", x: 1, y: 4, length: 2, axis: "v" },
        { id: "H", x: 2, y: 5, length: 3, axis: "h" },
      ],
      solution: [
        { id: "D", delta: -1 },
        { id: "E", delta: -2 },
        { id: "F", delta: 2 },
        { id: "H", delta: 1 },
        { id: "B", delta: 3 },
        { id: "D", delta: -3 },
        { id: "C", delta: -1 },
        { id: "A", delta: 3 },
        { id: "B", delta: -3 },
        { id: "F", delta: -3 },
        { id: "H", delta: -1 },
        { id: "E", delta: 3 },
        { id: "A", delta: 1 },
      ],
      instruction: "进阶 5「校车出站记」：先把红车推进中间，再把身后的大巴士升回去！（最优 13 步）",
    },
    {
      id: "traffic-extra-06",
      title: "终极车库总动员",
      targetId: "A",
      exitRow: 2,
      vehicles: [
        { id: "A", x: 0, y: 2, length: 2, axis: "h" },
        { id: "B", x: 2, y: 0, length: 3, axis: "v" },
        { id: "C", x: 3, y: 1, length: 2, axis: "v" },
        { id: "D", x: 4, y: 0, length: 2, axis: "h" },
        { id: "E", x: 5, y: 2, length: 3, axis: "v" },
        { id: "F", x: 1, y: 3, length: 3, axis: "h" },
        { id: "G", x: 0, y: 3, length: 2, axis: "v" },
        { id: "H", x: 1, y: 4, length: 2, axis: "v" },
        { id: "I", x: 2, y: 5, length: 3, axis: "h" },
      ],
      solution: [
        { id: "D", delta: -1 },
        { id: "E", delta: -2 },
        { id: "F", delta: 2 },
        { id: "I", delta: 1 },
        { id: "B", delta: 3 },
        { id: "D", delta: -3 },
        { id: "C", delta: -1 },
        { id: "A", delta: 3 },
        { id: "B", delta: -3 },
        { id: "F", delta: -2 },
        { id: "I", delta: -1 },
        { id: "E", delta: 3 },
        { id: "A", delta: 1 },
      ],
      instruction: "进阶 6「终极车库总动员」：9 辆车满满当当，每一步都要精打细算！（最优 13 步）",
    },
  ];

  function createGame(level) {
    const s = {
      level,
      vehicles: level.vehicles.map((v) => ({ ...v })),
      history: [],
      moves: 0,
      status: "playing",
    };
    const used = new Set();
    for (const v of s.vehicles) {
      if (!["h", "v"].includes(v.axis) || ![2, 3].includes(v.length))
        throw Error("Invalid vehicle");
      for (const p of cells(v)) {
        if (p < 0 || p >= 36 || used.has(p)) throw Error("Overlap");
        used.add(p);
      }
      if (
        v.x < 0 ||
        v.y < 0 ||
        v.x + (v.axis === "h" ? v.length : 1) > 6 ||
        v.y + (v.axis === "v" ? v.length : 1) > 6
      )
        throw Error("Bounds");
    }
    if (new Set(s.vehicles.map((v) => v.id)).size !== s.vehicles.length)
      throw Error("Duplicate id");
    return s;
  }

  function cells(v) {
    return Array.from(
      { length: v.length },
      (_, i) =>
        (v.y + (v.axis === "v" ? i : 0)) * 6 + v.x + (v.axis === "h" ? i : 0),
    );
  }

  function moveBounds(s, id) {
    const v = s.vehicles.find((w) => w.id === id);
    if (!v || s.status === "won") return { min: 0, max: 0 };
    const occupied = new Set(
      s.vehicles.filter((w) => w.id !== id).flatMap(cells),
    );
    let min = 0,
      max = 0;
    for (let step = -1; step >= -5; step--) {
      const p = {
        ...v,
        x: v.x + (v.axis === "h" ? step : 0),
        y: v.y + (v.axis === "v" ? step : 0),
      };
      if (p.x < 0 || p.y < 0 || cells(p).some((c) => occupied.has(c))) break;
      min = step;
    }
    for (let step = 1; step <= 5; step++) {
      const p = {
        ...v,
        x: v.x + (v.axis === "h" ? step : 0),
        y: v.y + (v.axis === "v" ? step : 0),
      };
      if (
        p.x + (p.axis === "h" ? p.length : 1) > 6 ||
        p.y + (p.axis === "v" ? p.length : 1) > 6 ||
        cells(p).some((c) => occupied.has(c))
      )
        break;
      max = step;
    }
    return { min, max };
  }

  function clampDelta(s, id, desiredFloat) {
    const { min, max } = moveBounds(s, id);
    return Math.max(min, Math.min(max, desiredFloat));
  }

  function moveVehicle(s, id, delta) {
    if (s.status === "won" || !Number.isInteger(delta) || !delta) return s;
    const index = s.vehicles.findIndex((v) => v.id === id);
    if (index < 0) return s;
    const v = s.vehicles[index],
      occupied = new Set(s.vehicles.filter((w) => w.id !== id).flatMap(cells));
    for (
      let step = Math.sign(delta);
      Math.abs(step) <= Math.abs(delta);
      step += Math.sign(delta)
    ) {
      const p = {
        ...v,
        x: v.x + (v.axis === "h" ? step : 0),
        y: v.y + (v.axis === "v" ? step : 0),
      };
      if (
        p.x < 0 ||
        p.y < 0 ||
        p.x + (p.axis === "h" ? p.length : 1) > 6 ||
        p.y + (p.axis === "v" ? p.length : 1) > 6 ||
        cells(p).some((c) => occupied.has(c))
      )
        return s;
    }
    const vehicles = s.vehicles.map((w, i) =>
      i === index
        ? {
            ...w,
            x: w.x + (w.axis === "h" ? delta : 0),
            y: w.y + (w.axis === "v" ? delta : 0),
          }
        : w,
    );
    const target = vehicles.find((w) => w.id === s.level.targetId);
    return {
      ...s,
      vehicles,
      moves: s.moves + 1,
      history: [...s.history, s.vehicles],
      status:
        target.axis === "h" &&
        target.x + target.length === 6 &&
        target.y === s.level.exitRow
          ? "won"
          : "playing",
    };
  }

  function getLegalMoves(s) {
    const out = [];
    for (const v of s.vehicles)
      for (let d = -5; d <= 5; d++) {
        const n = moveVehicle(s, v.id, d);
        if (n !== s) out.push({ id: v.id, delta: d });
      }
    return out;
  }

  function undo(s) {
    return s.history.length
      ? {
          ...s,
          vehicles: s.history.at(-1),
          history: s.history.slice(0, -1),
          moves: s.moves - 1,
          status: "playing",
        }
      : s;
  }

  function optimalMoves(level) {
    return Array.isArray(level?.solution) && level.solution.length
      ? level.solution.length
      : 1;
  }

  function calcStars(moves, optimal, hintUsed = false) {
    const opt = Math.max(1, Number(optimal) || 1);
    let stars = moves <= opt ? 3 : moves <= opt + 3 ? 2 : 1;
    if (hintUsed && stars === 3) stars = 2;
    return stars;
  }

  return {
    EXTRA_LEVELS,
    createGame,
    cells,
    moveBounds,
    clampDelta,
    moveVehicle,
    getLegalMoves,
    undo,
    optimalMoves,
    calcStars,
  };
});
