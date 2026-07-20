/**
 * Structural + persistence evidence for verification plan steps 3–4.
 * Run: node tests/verify-structure.js
 */
'use strict';
const fs = require('fs');
const pathMod = require('path');
const { spawnSync } = require('child_process');

const ROOT = pathMod.join(__dirname, '..');
const SCRATCH =
  process.env.FTDD_SCRATCH ||
  pathMod.join(process.env.TEMP || '/tmp', 'grok-goal-98cd62babad4', 'implementer');

const lines = [];
function log(s) {
  lines.push(s);
  console.log(s);
}

// Load FTDD via unit test loader pattern
const vm = require('vm');
function loadFTDD() {
  const files = [
    'js/core/utils.js',
    'js/data/towers.js',
    'js/data/enemies.js',
    'js/data/levels.js',
    'js/data/story.js',
    'js/data/achievements.js',
    'js/core/save.js',
    'js/core/path.js',
    'js/core/combat.js',
    'js/core/match.js',
  ];
  const sandbox = {
    console,
    Math,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Error,
    Date,
    setTimeout,
    clearTimeout,
    module: { exports: {} },
    exports: {},
  };
  sandbox.globalThis = sandbox;
  sandbox.global = sandbox;
  sandbox.window = sandbox;
  const ctx = vm.createContext(sandbox);
  files.forEach((f) => {
    vm.runInContext(fs.readFileSync(pathMod.join(ROOT, f), 'utf8'), ctx, { filename: f });
  });
  return ctx.FTDD;
}

const FTDD = loadFTDD();

log('=== Structural verification ===');
log('Towers: ' + FTDD.TOWER_ORDER.length);
log('Levels: ' + FTDD.LEVELS.length + ' (campaign ' + FTDD.campaignLevelCount() + ')');
log('Story keys: ' + Object.keys(FTDD.STORY).length);
log('Codex: ' + FTDD.CODEX.length);

const html = fs.readFileSync(pathMod.join(ROOT, 'index.html'), 'utf8');
[
  'screen-menu',
  'btn-continue',
  'btn-new-game',
  'btn-workshop',
  'btn-codex',
  'btn-settings',
  'screen-map',
  'screen-workshop',
  'screen-codex',
  'screen-settings',
  'btn-reset-progress',
  'set-sound',
  'set-quality',
  'btn-pause',
  'btn-speed',
  'btn-sell',
].forEach((id) => {
  const ok = html.includes('id="' + id + '"') || html.includes("id='" + id + "'");
  log((ok ? 'OK  ' : 'MISS') + ' entry point: ' + id);
});

// Assets
log('\n=== Asset files ===');
const assetChecks = [];
FTDD.TOWER_ORDER.forEach((id) => {
  const rel = FTDD.TOWERS[id].asset;
  const p = pathMod.join(ROOT, rel);
  const ok = fs.existsSync(p) && fs.statSync(p).size > 1000;
  assetChecks.push(ok);
  if (!ok) log('MISSING tower asset: ' + rel);
});
Object.keys(FTDD.ENEMIES).forEach((id) => {
  const rel = FTDD.ENEMIES[id].asset;
  const p = pathMod.join(ROOT, rel);
  const ok = fs.existsSync(p) && fs.statSync(p).size > 1000;
  assetChecks.push(ok);
  if (!ok) log('MISSING enemy asset: ' + rel);
});
['assets/ui/logo.png', 'assets/ui/menu-bg.png', 'assets/maps/world-map.png'].forEach((rel) => {
  const p = pathMod.join(ROOT, rel);
  const ok = fs.existsSync(p) && fs.statSync(p).size > 1000;
  assetChecks.push(ok);
  log((ok ? 'OK  ' : 'MISS') + ' ' + rel + (ok ? ' (' + fs.statSync(p).size + ' bytes)' : ''));
});
Object.values(FTDD.PORTRAITS).forEach((rel) => {
  const p = pathMod.join(ROOT, rel);
  const ok = fs.existsSync(p) && fs.statSync(p).size > 1000;
  assetChecks.push(ok);
  if (!ok) log('MISSING portrait: ' + rel);
});
const assetOk = assetChecks.every(Boolean);
log('All required assets present: ' + assetOk + ' (' + assetChecks.filter(Boolean).length + '/' + assetChecks.length + ')');

// Persistence exercise
log('\n=== Persistence exercise ===');
const mem = {};
const storage = {
  getItem: (k) => (mem[k] != null ? mem[k] : null),
  setItem: (k, v) => {
    mem[k] = String(v);
  },
  removeItem: (k) => {
    delete mem[k];
  },
};
const SM = FTDD.createSaveManager(storage);
let s = SM.load();
s.hasSave = true;
const level = FTDD.getLevel('l01');
const reward = SM.applyVictory(s, level, {
  kills: 25,
  goldEarned: 200,
  wavesCleared: 5,
  highestWave: 5,
  perfect: true,
});
s = SM.load();
log('After victory essence: ' + s.essence + ' (gain ' + reward.essenceGain + ')');
log('Unlocked levels: ' + s.unlockedLevels.join(','));
log('Unlocked towers: ' + s.unlockedTowers.join(','));
log('Completed: ' + s.completedLevels.join(','));
log('Stats kills: ' + s.stats.totalKills);
s.essence = 500;
SM.save(s);
const up = SM.upgradeTowerPermanent(s, 'archer');
s = SM.load();
log('Workshop upgrade: ' + JSON.stringify(up) + ' archer lvl=' + s.towerLevels.archer);
const raw = mem[FTDD.SAVE_KEY];
log('localStorage blob length: ' + (raw ? raw.length : 0));
const reloaded = SM.load();
log(
  'Reload OK: essence=' +
    reloaded.essence +
    ' towers=' +
    reloaded.unlockedTowers.length +
    ' map=' +
    reloaded.unlockedLevels.length +
    ' storyFlags=' +
    Object.keys(reloaded.storyFlags || {}).length
);
const fresh = SM.reset();
const afterReset = SM.load();
log('Reset: essence=' + afterReset.essence + ' completed=' + afterReset.completedLevels.length);
const persistOk =
  reward.essenceGain > 0 &&
  s.unlockedLevels.indexOf('l02') >= 0 &&
  reloaded.towerLevels.archer >= 1 &&
  afterReset.essence === 0 &&
  afterReset.completedLevels.length === 0;
log('Persistence checks OK: ' + persistOk);

// Script load smoke (no window errors for pure modules)
log('\n=== Script files exist ===');
const scripts = [
  'js/core/utils.js',
  'js/data/towers.js',
  'js/data/enemies.js',
  'js/data/levels.js',
  'js/data/story.js',
  'js/data/achievements.js',
  'js/core/save.js',
  'js/core/path.js',
  'js/core/combat.js',
  'js/core/match.js',
  'js/audio.js',
  'js/ui/renderer.js',
  'js/ui/screens.js',
  'js/game.js',
  'css/style.css',
  'index.html',
];
scripts.forEach((f) => {
  const ok = fs.existsSync(pathMod.join(ROOT, f));
  log((ok ? 'OK  ' : 'MISS') + ' ' + f);
});

const out = lines.join('\n') + '\n';
fs.mkdirSync(SCRATCH, { recursive: true });
fs.writeFileSync(pathMod.join(SCRATCH, 'persist.log'), out, 'utf8');
log('\nWrote ' + pathMod.join(SCRATCH, 'persist.log'));

if (!assetOk || !persistOk) process.exit(1);
process.exit(0);
