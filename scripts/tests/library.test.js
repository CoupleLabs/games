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
  assert.deepEqual(library.normalize(null), { start: "all", remember: true, recent: [] });
});

test("the current catalog and game pages agree on IDs, filters and slider navigation", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const cards = [...html.matchAll(/class="game-card" href="\.\/games\/([^/]+)\/index.html" data-tags="([^"]+)"/g)];
  const names = fs.readdirSync(path.join(root, "games"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  assert.deepEqual(cards.map((c) => c[1]).sort(), names.sort());
  const tagged = (tag) => cards.filter((c) => c[2].split(" ").includes(tag)).map((c) => c[1]).sort();
  assert.deepEqual(tagged("duo"), ["chess", "connect4", "tictactoe", "xiangqi"]);
  assert.equal(tagged("kids").length, 13);
  for (const name of names) {
    const page = fs.readFileSync(path.join(root, "games", name, "index.html"), "utf8");
    assert.ok(page.includes('src="../../src/library.js" data-game="' + name + '"'), name);
    assert.equal(page.split('href="../slider/index.html"').length, 2, name);
  }
});
