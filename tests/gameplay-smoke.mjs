/**
 * End-to-end gameplay smoke: place towers via UI clicks, start wave, see enemies/kills.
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
const OUT = join(SCRATCH, 'gameplay');
const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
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
      res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
      res.end(readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
  });
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const log = [];
  const push = (m) => {
    log.push(m);
    console.log(m);
  };

  const require = createRequire(import.meta.url);
  let playwright;
  try {
    playwright = require('playwright');
  } catch {
    playwright = await import('playwright');
  }

  const { server, port } = await startServer();
  const base = `http://127.0.0.1:${port}/`;
  const browser = await playwright.chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await page.goto(base, { waitUntil: 'networkidle', timeout: 30000 });
    push('Loaded menu');

    // Clear howto flag so tutorial appears, then new game
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });

    await page.click('#btn-new-game');
    // skip story
    for (let i = 0; i < 8; i++) {
      if (await page.isVisible('#btn-story-next')) {
        await page.click('#btn-story-next');
        await page.waitForTimeout(120);
      }
    }
    await page.waitForSelector('#screen-map.active', { timeout: 10000 });
    push('On map');

    // click first node
    const map = page.locator('#map-canvas');
    const mbox = await map.boundingBox();
    await page.mouse.click(mbox.x + (80 / 960) * mbox.width, mbox.y + (480 / 640) * mbox.height);
    await page.waitForTimeout(200);
    await page.click('#btn-play-level');

    // story then help
    for (let i = 0; i < 8; i++) {
      if (await page.isVisible('#btn-story-next')) {
        await page.click('#btn-story-next');
        await page.waitForTimeout(100);
      }
    }
    // close help if open
    if (await page.isVisible('#btn-help-close')) {
      push('Help overlay visible — good');
      await page.click('#btn-help-close');
      await page.waitForTimeout(200);
    }

    await page.waitForSelector('#game-canvas', { timeout: 8000 });
    push('In match');

    // Banner should mention how to play
    const banner = await page.textContent('#howto-banner');
    push('Banner: ' + banner);
    if (!banner || banner.length < 10) throw new Error('How-to banner missing');

    // Tutorial may already pre-select Archer — only click bar if not placing
    let placing = await page.evaluate(() => {
      const m = window.FTDD_APP.getMatch();
      return m && m.getState().placingType;
    });
    push('placingType before bar click: ' + placing);
    if (placing !== 'archer') {
      await page.click('.tower-slot[data-tower="archer"]');
      await page.waitForTimeout(150);
      placing = await page.evaluate(() => window.FTDD_APP.getMatch().getState().placingType);
    }
    push('placingType ready: ' + placing);
    if (placing !== 'archer') throw new Error('Tower bar click did not enter place mode');

    // click canvas grass
    const gbox = await page.locator('#game-canvas').boundingBox();
    const clickWorld = async (wx, wy) => {
      await page.mouse.click(gbox.x + (wx / 960) * gbox.width, gbox.y + (wy / 540) * gbox.height);
    };
    await clickWorld(80, 180);
    await page.waitForTimeout(200);
    let st = await page.evaluate(() => {
      const m = window.FTDD_APP.getMatch();
      const s = m.getState();
      return { gold: s.gold, towers: s.towers.length, placing: s.placingType };
    });
    push('After place: ' + JSON.stringify(st));
    if (st.towers < 1) {
      // try alternate spot
      await clickWorld(200, 200);
      await page.waitForTimeout(150);
      st = await page.evaluate(() => {
        const s = window.FTDD_APP.getMatch().getState();
        return { gold: s.gold, towers: s.towers.length };
      });
      push('Retry place: ' + JSON.stringify(st));
    }
    if (st.towers < 1) throw new Error('Could not place tower via UI');

    // place spear too
    await page.click('.tower-slot[data-tower="spear"]');
    await clickWorld(400, 200);
    await page.waitForTimeout(100);
    await clickWorld(550, 280);
    await page.waitForTimeout(100);

    // supercharge and start wave
    await page.evaluate(() => {
      const m = window.FTDD_APP.getMatch();
      m.getState().towers.forEach((t) => {
        t.damage = 400;
        t.fireRate = 8;
        t.range = 500;
      });
    });
    await page.click('#btn-start-wave');
    push('Wave started');

    // run until kills or win
    let kills = 0;
    let status = 'playing';
    for (let i = 0; i < 80; i++) {
      await page.waitForTimeout(200);
      const snap = await page.evaluate(() => {
        const s = window.FTDD_APP.getMatch().getState();
        // keep towers OP for stable test
        s.towers.forEach((t) => {
          t.damage = 400;
          t.fireRate = 8;
          t.range = 500;
        });
        return { kills: s.kills, status: s.status, enemies: s.enemies.length, wave: s.waveIndex };
      });
      kills = snap.kills;
      status = snap.status;
      if (kills > 0 || status !== 'playing') {
        push('Progress: ' + JSON.stringify(snap));
        break;
      }
    }
    if (kills < 1 && status === 'playing') {
      // force more time
      for (let i = 0; i < 100; i++) {
        await page.waitForTimeout(100);
        const snap = await page.evaluate(() => {
          const s = window.FTDD_APP.getMatch().getState();
          s.towers.forEach((t) => {
            t.damage = 800;
            t.fireRate = 12;
            t.range = 600;
          });
          return { kills: s.kills, status: s.status };
        });
        kills = snap.kills;
        status = snap.status;
        if (kills > 0) break;
      }
    }

    await page.screenshot({ path: join(OUT, 'gameplay.png'), fullPage: true });
    push('kills=' + kills + ' status=' + status + ' errors=' + errors.length);
    errors.forEach((e) => push('ERR ' + e));
    if (errors.length) throw new Error('page errors');
    if (kills < 1) throw new Error('No kills during gameplay smoke');

    // How to Play from menu path
    push('GAMEPLAY SMOKE OK');
    writeFileSync(join(OUT, 'gameplay.log'), log.join('\n'), 'utf8');
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => {
  console.error(e);
  try {
    mkdirSync(OUT, { recursive: true });
    writeFileSync(join(OUT, 'gameplay.log'), String(e.stack || e), 'utf8');
  } catch (_) {}
  process.exit(1);
});
