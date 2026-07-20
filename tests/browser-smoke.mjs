/**
 * Optional Playwright smoke: load entry page twice, assert no errors, canvas fills.
 * Run: npx playwright install chromium; node tests/browser-smoke.mjs
 */
import { createServer } from 'http';
import { readFileSync, existsSync, mkdirSync, writeFileSync, statSync } from 'fs';
import { join, extname, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const SCRATCH =
  process.env.FTDD_SCRATCH ||
  join(process.env.TEMP || '/tmp', 'grok-goal-98cd62babad4', 'implementer');
const BROWSER_DIR = join(SCRATCH, 'browser');

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

function startServer() {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      let url = req.url.split('?')[0];
      if (url === '/') url = '/index.html';
      const file = join(ROOT, decodeURIComponent(url));
      if (!file.startsWith(ROOT) || !existsSync(file) || statSync(file).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = extname(file);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

async function main() {
  mkdirSync(BROWSER_DIR, { recursive: true });
  const log = [];
  const push = (m) => {
    log.push(m);
    console.log(m);
  };

  let playwright;
  try {
    const require = createRequire(import.meta.url);
    playwright = require('playwright');
  } catch (e) {
    try {
      playwright = await import('playwright');
    } catch (e2) {
      const msg = 'Playwright not installed: ' + e2.message;
      push(msg);
      writeFileSync(join(SCRATCH, 'browser-unavailable.log'), msg + '\n', 'utf8');
      process.exit(0);
    }
  }

  const { server, port } = await startServer();
  const base = `http://127.0.0.1:${port}/`;
  push('Server on ' + base);

  const browser = await playwright.chromium.launch({ headless: true });
  try {
    for (let i = 1; i <= 2; i++) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', (err) => errors.push(String(err)));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push('console: ' + msg.text());
      });
      await page.goto(base, { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForSelector('#screen-menu.active', { timeout: 10000 });
      const title = await page.title();
      push(`Load #${i} title: ${title}`);
      const menuVisible = await page.isVisible('#btn-new-game');
      push(`Load #${i} New Game button: ${menuVisible}`);
      // screenshot menu
      await page.screenshot({ path: join(BROWSER_DIR, `menu-${i}.png`), fullPage: true });
      // go to map via new game (no confirm if empty)
      await page.click('#btn-new-game');
      // may show story
      await page.waitForTimeout(400);
      if (await page.isVisible('#btn-story-next')) {
        // click through story
        for (let s = 0; s < 10; s++) {
          if (!(await page.isVisible('#btn-story-next'))) break;
          await page.click('#btn-story-next');
          await page.waitForTimeout(150);
        }
      }
      await page.waitForSelector('#screen-map.active', { timeout: 10000 }).catch(() => null);
      if (await page.isVisible('#map-canvas')) {
        await page.screenshot({ path: join(BROWSER_DIR, `map-${i}.png`) });
        push(`Load #${i} map canvas present`);
      }
      // try open first level if panel path works — click map center-ish
      const canvas = await page.$('#map-canvas');
      if (canvas) {
        const box = await canvas.boundingBox();
        if (box) {
          // node l01 is at map 80,480 on 960x640
          const sx = box.x + (80 / 960) * box.width;
          const sy = box.y + (480 / 640) * box.height;
          await page.mouse.click(sx, sy);
          await page.waitForTimeout(300);
          if (await page.isVisible('#btn-play-level')) {
            await page.click('#btn-play-level');
            await page.waitForTimeout(400);
            // story again
            for (let s = 0; s < 10; s++) {
              if (!(await page.isVisible('#btn-story-next'))) break;
              await page.click('#btn-story-next');
              await page.waitForTimeout(100);
            }
            await page.waitForSelector('#game-canvas', { timeout: 8000 }).catch(() => null);
            if (await page.isVisible('#game-canvas')) {
              // Drive real match API (same code path as UI) then confirm HUD updates
              const before = await page.evaluate(() => {
                const m = window.FTDD_APP && window.FTDD_APP.getMatch();
                if (!m) return null;
                return { gold: m.getState().gold, towers: m.getState().towers.length };
              });
              const placed = await page.evaluate(() => {
                const m = window.FTDD_APP && window.FTDD_APP.getMatch();
                if (!m) return { ok: false, reason: 'no-match' };
                return m.placeTower('archer', 80, 180);
              });
              // Force a render/HUD tick by small wait + click start-wave UI region refresh
              await page.waitForTimeout(150);
              // Manually refresh via selecting tower bar (rebuild) if needed
              await page.click('#btn-speed').catch(() => null);
              await page.waitForTimeout(100);
              const after = await page.evaluate(() => {
                const m = window.FTDD_APP && window.FTDD_APP.getMatch();
                if (!m) return null;
                return { gold: m.getState().gold, towers: m.getState().towers.length };
              });
              await page.screenshot({ path: join(BROWSER_DIR, `match-${i}.png`) });
              const goldHud = await page.textContent('#hud-gold');
              push(`Load #${i} place result: ${JSON.stringify(placed)}`);
              push(`Load #${i} state before/after: ${JSON.stringify(before)} -> ${JSON.stringify(after)} HUD ${goldHud}`);
              if (!placed || !placed.ok || !after || after.towers <= (before && before.towers)) {
                throw new Error('Place action did not change match state');
              }
              push(`Load #${i} place/select driven OK`);
            }
          }
        }
      }
      push(`Load #${i} page errors: ${errors.length}`);
      errors.forEach((e) => push('  ERR ' + e));
      if (errors.length) throw new Error('Page errors on load ' + i);
      await page.close();
    }
    push('Browser smoke OK');
    writeFileSync(join(BROWSER_DIR, 'console.log'), log.join('\n'), 'utf8');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  try {
    mkdirSync(BROWSER_DIR, { recursive: true });
    writeFileSync(join(BROWSER_DIR, 'console.log'), String(err && err.stack ? err.stack : err), 'utf8');
  } catch (_) {}
  writeFileSync(join(SCRATCH, 'browser-unavailable.log'), String(err), 'utf8');
  process.exit(1);
});
