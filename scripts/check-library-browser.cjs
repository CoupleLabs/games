// Optional browser regressions, using the same external Playwright setup as check-kids-browser.cjs.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const assert = require("node:assert/strict");
const base = (process.env.GAMES_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

async function check(browser, width) {
  const context = await browser.newContext({
    viewport: { width, height: 844 },
    hasTouch: width < 500,
  });
  // External font availability should not gate local interaction tests.
  await context.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(8000);
  const find = (selector) => page.locator(selector);
  const read = (selector) => find(selector).innerText();
  const press = (selector) => width < 500 ? find(selector).tap() : find(selector).click();
  const fits = async () => assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth), page.url());
  const visit = async (id) => {
    await page.goto(id ? base + "/games/" + id + "/" : base + "/");
    await fits();
  };

  await visit();
  await press("[data-filter=duo]");
  assert.equal(await find(".game-card:visible").count(), 5);
  await press('[aria-label="收藏黑白棋"]');
  await press("[data-filter=favorites]");
  assert.equal(await find(".game-card:visible").count(), 1);
  await press(".game-card:visible");
  await find("#board .hint").first().waitFor();
  await fits();
  assert.equal(await find(".hint").count(), 4);
  await press("#hints");
  assert.equal(await find(".hint").count(), 0);
  await press("#hints");
  await press("#board button:nth-child(20)");
  await press("#undo");
  await page.waitForTimeout(500);
  assert.equal(await read("#black"), "2");
  assert.equal(await read("#white"), "2");
  await press("#board button:nth-child(20)");
  await page.waitForFunction(() => document.querySelectorAll(".black, .white").length === 6);
  await press("#undo");
  assert.equal(await read("#black"), "2");
  await press("[data-mode=duo]");
  await press("#board button:nth-child(20)");
  assert.match(await read("#status"), /白方落子/);
  await press("#undo");
  assert.equal(await read("#white"), "2");
  await press("header a");
  await press("#settings");
  await press("#clear-history");
  await press("dialog .home-start");
  await press("[data-filter=favorites]");
  assert.equal(await find(".game-card:visible").count(), 1);
  await press("[data-filter=recent]");
  assert.equal(await find(".game-card:visible").count(), 0);

  await visit("sokoban");
  await find("#mode").selectOption("kids");
  await press("[data-dir=right]");
  assert.match(await read("#progress"), /已完成 1 \/ 12/);
  await find("#level").selectOption("2");
  await visit("sudoku");
  await find("#level").selectOption("4");
  await visit();
  assert.match(await read('[href*="sokoban"] .progress'), /1\/12 · 回到第 3 关/);
  assert.match(await read('[href*="sudoku"] .progress'), /0\/24 · 回到第 5 关/);
  await press('[href*="sudoku"]');
  assert.equal(await find("#level").inputValue(), "4");

  await visit("minesweeper");
  await press("#flag");
  const first = "#board button:first-child";
  await press(first);
  assert.equal(await read("#mines-left"), "9");
  assert.equal(await find(".revealed").count(), 0);
  await press(first);
  assert.equal(await read("#mines-left"), "10");
  await press("#restart");
  assert.equal(await find("#reveal").getAttribute("aria-pressed"), "true");
  await find(first).click({ button: "right" });
  assert.equal(await read("#mines-left"), "9");
  await press(first);
  assert.equal(await find(".revealed").count(), 0);
  await press("#board button:nth-child(2)");
  assert.ok(await find(".revealed").count() > 0);

  await visit("maze");
  assert.equal(await find("#try-robot").isVisible(), false);
  for (const move of await page.evaluate(() => MazeLevels[0].solution)) {
    await page.keyboard.press("Arrow" + move[0].toUpperCase() + move.slice(1));
  }
  await press("#try-robot");
  assert.equal(await find("#level").inputValue(), "0");
  await press("#from-maze a");
  await find("#try-robot").waitFor({ state: "attached" });

  // Place the first food directly in front of the snake and track timer replacement.
  await context.addInitScript(() => {
    if (!location.pathname.includes("/snake/")) return;
    Math.random = () => 134.5 / 253;
    const schedule = window.setInterval;
    const cancel = window.clearInterval;
    window.intervals = new Map();
    window.setInterval = (fn, ms) => {
      const id = schedule(fn, ms);
      window.intervals.set(id, ms);
      return id;
    };
    window.clearInterval = (id) => {
      window.intervals.delete(id);
      cancel(id);
    };
  });
  await visit("snake");
  const timers = () => page.evaluate(() => [...window.intervals.values()]);
  await press("[data-speed=slow]");
  await press("[data-dir=right]");
  assert.deepEqual(await timers(), [200]);
  await page.waitForFunction(() => document.querySelector("#best").textContent === "1");
  await press("[data-speed=fast]");
  assert.deepEqual(await timers(), []);
  assert.equal(await read("#best"), "0");
  await press("#pause");
  assert.deepEqual(await timers(), [90]);
  await press("[data-speed=normal]");
  await press("#restart");
  assert.deepEqual(await timers(), [130]);
  await page.keyboard.press("Space");
  assert.deepEqual(await timers(), []);
  await page.reload();
  await press("[data-speed=slow]");
  assert.equal(await read("#best"), "1");

  await context.addInitScript(() => Object.defineProperty(window, "localStorage", {
    get() { throw new Error("blocked"); },
  }));
  await visit();
  await press('[aria-label="收藏黑白棋"]');
  await press("[data-filter=favorites]");
  assert.equal(await find(".game-card:visible").count(), 1);
  assert.match(await read("#save-warning"), /无法保存/);
  await visit("snake");
  await press("#pause");
  await page.waitForFunction(() => document.querySelector("#best").textContent === "1");
  assert.deepEqual(errors, []);
  await context.close();
  console.log(width + "px library, reversi, progress, flags, maze, speeds and blocked storage passed");
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [1440, 390, 320]) await check(browser, width);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
