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
  const tagged = (tag) => cards.filter((c) => c[2].split(" ").includes(tag)).map((c) => c[1]).sort();
  assert.deepEqual(tagged("duo"), ["chess", "connect4", "gomoku", "reversi", "tictactoe", "xiangqi"]);
  assert.equal(tagged("kids").length, 13);
  for (const name of names) {
    const page = fs.readFileSync(path.join(root, "games", name, "index.html"), "utf8");
    assert.ok(page.includes('src="../../src/library.js" data-game="' + name + '"'), name);
    for (const slug of ["slider", "reversi", "gomoku", "circus"]) {
      assert.equal(page.split('href="../' + slug + '/index.html"').length, 2, name);
    }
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
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true, get() { throw new Error("blocked"); },
  });
  assert.equal(library.progress("sudoku"), null);
  assert.equal(library.save({}), false);
});
