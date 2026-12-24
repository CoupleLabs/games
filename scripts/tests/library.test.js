const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const library = require("../../src/library");
const root = path.resolve(__dirname, "../..");

test("recent history is bounded, deduplicated and optional", () => {
  const recent = ["maze", "maze", null, "invalid/path", "snake", "slider", "2048"];
  assert.deepEqual(library.normalize({ recent }).recent, ["maze", "snake", "slider"]);
  assert.deepEqual(library.normalize({ recent, remember: false }).recent, []);
  assert.deepEqual(library.normalize(null), { start: "all", remember: true, recent: [], favorites: [] });
});

test("the current catalog and game pages agree on IDs, filters and new game navigation", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const cards = [...html.matchAll(/class="game-card" href="\.\/games\/([^/]+)\/index.html" data-tags="([^"]+)"/g)];
  const names = fs.readdirSync(path.join(root, "games"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  assert.deepEqual(cards.map((c) => c[1]).sort(), names.sort());
  const sidebar = require("../../src/sidebar");
  assert.deepEqual(sidebar.GAMES_NAV.slice().sort(), names.slice().sort(), "src/sidebar.js GAMES_NAV covers all games");
  const tagged = (tag) => cards.filter((c) => c[2].split(" ").includes(tag)).map((c) => c[1]).sort();
  assert.deepEqual(tagged("duo"), ["chess", "connect4", "gomoku", "reversi", "tictactoe", "xiangqi"]);
  assert.equal(tagged("kids").length, 13);
  const libIndex = html.indexOf('src="./src/library.js"');
  const gcIndex = html.indexOf('src="./src/guardian-core.js"');
  const gqIndex = html.indexOf('src="./src/guardian-quiz.js"');
  const gIndex = html.indexOf('src="./src/guardian.js"');
  assert.ok(libIndex > 0 && gcIndex > libIndex && gqIndex > gcIndex && gIndex > gqIndex, "portal loads guardian-quiz between guardian-core and guardian");
  assert.equal(html.split('src="./src/guardian-core.js"').length, 2, "portal guardian-core once");
  assert.equal(html.split('src="./src/guardian-quiz.js"').length, 2, "portal guardian-quiz once");
  assert.equal(html.split('src="./src/guardian.js"').length, 2, "portal guardian once");
  for (const name of names) {
    const page = fs.readFileSync(path.join(root, "games", name, "index.html"), "utf8");
    const pLib = page.indexOf('src="../../src/library.js" data-game="' + name + '"');
    const pGc = page.indexOf('src="../../src/guardian-core.js"');
    const pGq = page.indexOf('src="../../src/guardian-quiz.js"');
    const pG = page.indexOf('src="../../src/guardian.js"');
    assert.ok(pLib > 0, name);
    assert.ok(pGc > pLib && pGq > pGc && pG > pGq, name + " loads guardian-quiz between guardian-core and guardian");
    assert.equal(page.split('src="../../src/guardian-core.js"').length, 2, name + " guardian-core once");
    assert.equal(page.split('src="../../src/guardian-quiz.js"').length, 2, name + " guardian-quiz once");
    assert.equal(page.split('src="../../src/guardian.js"').length, 2, name + " guardian once");
    for (const slug of ["slider", "reversi", "gomoku", "circus"]) {
      assert.equal(page.split('href="../' + slug + '/index.html"').length, 2, name);
    }
  }

  // Legacy v1 archive pages must also load guardian inside <head> (never inside <body> so migration preview stays clean).
  const v1Index = fs.readFileSync(path.join(root, "v1", "index.html"), "utf8");
  const v1IndexHead = (v1Index.match(/<head[^>]*>([\s\S]*?)<\/head>/i) || ["", ""])[1];
  const v1IndexBody = (v1Index.match(/<body[^>]*>([\s\S]*?)<\/body>/i) || ["", ""])[1];
  assert.ok(v1IndexHead.includes('src="../src/guardian-core.js"'), "v1/index.html head loads guardian-core");
  assert.ok(v1IndexHead.includes('src="../src/guardian-quiz.js"'), "v1/index.html head loads guardian-quiz");
  assert.ok(v1IndexHead.includes('src="../src/guardian.js"'), "v1/index.html head loads guardian");
  assert.equal(v1IndexBody.includes("guardian-core.js"), false, "v1/index.html body must not contain guardian scripts");
  assert.equal(v1IndexBody.includes("guardian-quiz.js"), false, "v1/index.html body must not contain guardian-quiz");

  const v1Games = fs.readdirSync(path.join(root, "v1", "games"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  for (const slug of v1Games) {
    const v1Page = fs.readFileSync(path.join(root, "v1", "games", slug, "index.html"), "utf8");
    const head = (v1Page.match(/<head[^>]*>([\s\S]*?)<\/head>/i) || ["", ""])[1];
    const body = (v1Page.match(/<body[^>]*>([\s\S]*?)<\/body>/i) || ["", ""])[1];
    const gcIdx = head.indexOf('src="../../../src/guardian-core.js"');
    const gqIdx = head.indexOf('src="../../../src/guardian-quiz.js"');
    const gIdx = head.indexOf('src="../../../src/guardian.js" data-game="' + slug + '"');
    assert.ok(gcIdx >= 0 && gqIdx > gcIdx && gIdx > gqIdx, `v1/games/${slug} head loads guardian-core, guardian-quiz, and guardian with data-game`);
    assert.equal(body.includes("guardian-core.js"), false, `v1/games/${slug} body must not contain guardian scripts`);
    assert.equal(body.includes("guardian-quiz.js"), false, `v1/games/${slug} body must not contain guardian-quiz`);
    assert.equal(body.includes("guardian.js"), false, `v1/games/${slug} body must not contain guardian scripts`);
  }
});

test("favorites survive visits and clearing or disabling recent history", (t) => {
  const records = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "localStorage", original);
    else delete globalThis.localStorage;
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (key) => records.get(key), setItem: (key, value) => records.set(key, value) },
  });
  library.save({ favorites: ["chess", "bad/id", "chess"], recent: ["maze"] });
  library.visit("reversi");
  assert.deepEqual(library.read().recent, ["reversi", "maze"]);
  library.save({ ...library.read(), remember: false });
  library.visit("snake");
  assert.deepEqual(library.read().recent, []);
  assert.deepEqual(library.read().favorites, ["chess"]);

  const sudoku = require("../../games/sudoku/levels");
  const kids = require("../../games/sokoban/kids-levels");
  const write = (key, data) => records.set(key, JSON.stringify({ version: 1, ...data }));
  const key = "mini-games:sudoku:progress:v1";
  records.set(key, "{broken");
  assert.equal(library.progress("sudoku"), null);
  write(key, { last: sudoku.at(-1).id, completed: [sudoku[0].id, sudoku[0].id, "unknown"] });
  assert.deepEqual(library.progress("sudoku"), { completed: 1, level: 24, total: sudoku.length });
  const kidsKey = "mini-games:sokoban:kids:v1";
  const completed = kids.map((l) => l.id);
  write(kidsKey, { mode: "kids", completed, index: 1 });
  assert.deepEqual(library.progress("sokoban"), { completed: 12, level: 2, total: kids.length });
  write(kidsKey, { mode: "classic", completed, index: 1 });
  assert.equal(library.progress("sokoban").level, null);
  assert.equal(library.progress("circus"), null);
  assert.equal(library.report("circus", { completed: 3, total: 5, best: 1800 }), true);
  assert.deepEqual(library.progress("circus"), { completed: 3, total: 5, level: null });
  assert.deepEqual(library.summary("circus"), { completed: 3, total: 5, best: 1800 });

  const quests = library.dailyQuests("2026-12-15");
  assert.equal(quests.length, 3);
  assert.equal(new Set(quests.map((q) => q.dimension)).size, 3);
  assert.deepEqual(quests, library.dailyQuests("2026-12-15"));
  assert.equal(library.report("bad/id", { completed: 1, total: 5 }), false);
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true, get() { throw new Error("blocked"); },
  });
  assert.equal(library.progress("sudoku"), null);
  assert.equal(library.progress("circus"), null);
  assert.equal(library.report("circus", { completed: 1, total: 5 }), false);
  assert.equal(library.save({}), false);
});
