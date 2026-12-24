#!/usr/bin/env node
// Sync or verify the inline <nav class="nav"> sidebar links across all current games/<name>/index.html pages.
const fs = require('node:fs');
const path = require('node:path');
const { GAMES_NAV, renderSidebarLinks } = require('../src/sidebar.js');

const rootDir = path.resolve(__dirname, '..');
const checkOnly = process.argv.includes('--check');

function syncGameNav(root = rootDir, { check = checkOnly } = {}) {
  const gamesDir = path.join(root, 'games');
  const slugs = fs.readdirSync(gamesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const missingFromCatalog = slugs.filter((s) => !GAMES_NAV.includes(s));
  const extraInCatalog = GAMES_NAV.filter((s) => !slugs.includes(s));
  if (missingFromCatalog.length || extraInCatalog.length) {
    throw new Error(`Sidebar catalog mismatch: missing=${missingFromCatalog.join(',')} extra=${extraInCatalog.join(',')}`);
  }

  const changed = [];
  for (const slug of slugs) {
    const file = path.join(gamesDir, slug, 'index.html');
    const html = fs.readFileSync(file, 'utf8');
    const navRe = /(<nav\b[^>]*class="nav"[^>]*>)([\s\S]*?)(<\/nav>)/;
    const match = html.match(navRe);
    if (!match) {
      throw new Error(`Missing <nav class="nav"> in games/${slug}/index.html`);
    }
    const desired = `${match[1]}\n${renderSidebarLinks(slug)}\n    ${match[3]}`;
    const next = html.replace(navRe, desired);
    if (next !== html) {
      changed.push(slug);
      if (!check) {
        fs.writeFileSync(file, next);
      }
    }
  }
  return { slugs, changed };
}

if (require.main === module) {
  const res = syncGameNav();
  if (checkOnly && res.changed.length) {
    console.error('Out-of-sync sidebars:', res.changed.join(', '));
    process.exitCode = 1;
  } else {
    console.log(checkOnly ? `Verified ${res.slugs.length} game sidebars` : `Synced ${res.changed.length} of ${res.slugs.length} game sidebars`);
  }
}

module.exports = { syncGameNav };
