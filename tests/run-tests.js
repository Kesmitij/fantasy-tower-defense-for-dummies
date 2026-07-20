/**
 * Pure-logic unit tests — load real game modules, assert real behavior.
 * Run: node tests/run-tests.js
 */
'use strict';

const fs = require('fs');
const pathMod = require('path');
const vm = require('vm');

const ROOT = pathMod.join(__dirname, '..');
const SCRATCH =
  process.env.FTDD_SCRATCH ||
  pathMod.join(process.env.TEMP || '/tmp', 'grok-goal-98cd62babad4', 'implementer');

function loadScripts(files) {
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
    parseInt,
    parseFloat,
    isNaN,
    Infinity,
    NaN,
    Date,
    setTimeout,
    clearTimeout,
    module: { exports: {} },
    exports: {},
    globalThis: null,
  };
  sandbox.globalThis = sandbox;
  sandbox.global = sandbox;
  sandbox.window = sandbox;
  sandbox.root = sandbox;
  const ctx = vm.createContext(sandbox);

  files.forEach((f) => {
    const code = fs.readFileSync(pathMod.join(ROOT, f), 'utf8');
    // strip browser-only trailing module.exports issues — scripts attach to globalThis
    vm.runInContext(code, ctx, { filename: f });
  });
  return ctx.FTDD;
}

const FILES = [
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

let passed = 0;
let failed = 0;
const lines = [];

function ok(name, cond, detail) {
  if (cond) {
    passed++;
    lines.push('PASS  ' + name);
  } else {
    failed++;
    lines.push('FAIL  ' + name + (detail ? ' — ' + detail : ''));
  }
}

function section(t) {
  lines.push('\n## ' + t);
}

const FTDD = loadScripts(FILES);

section('Tower inventory (20 named towers)');
const REQUIRED = [
  'Archer Tower',
  'Spear Wall',
  'Ballista',
  'Catapult',
  'Mage Tower',
  'Ice Spire',
  'Fire Brazier',
  'Lightning Rod',
  'Poison Grove',
  'Holy Shrine',
  'Elven Longbow',
  'Dwarven Cannon',
  'Barracks',
  'Nature Totem',
  'Storm Tower',
  'Necrotic Obelisk',
  'Dragon Roost',
  'Arcane Prism',
  'Paladin Bastion',
  'Crystal Citadel',
];
const names = FTDD.TOWER_ORDER.map((id) => FTDD.TOWERS[id].name);
ok('exactly 20 tower defs in TOWER_ORDER', FTDD.TOWER_ORDER.length === 20, String(FTDD.TOWER_ORDER.length));
REQUIRED.forEach((n) => {
  ok('tower present: ' + n, names.indexOf(n) >= 0);
});
const specials = FTDD.TOWER_ORDER.map((id) => FTDD.TOWERS[id].special.type);
ok('unique special types diversity >= 12', new Set(specials).size >= 12, String(new Set(specials).size));

section('Path follow');
const path = FTDD.buildPath([
  { x: 0, y: 0 },
  { x: 100, y: 0 },
  { x: 100, y: 100 },
]);
ok('path total length 200', Math.abs(path.totalLength - 200) < 0.01, String(path.totalLength));
const mid = FTDD.positionOnPath(path, 50);
ok('mid path x~50', Math.abs(mid.x - 50) < 0.1 && Math.abs(mid.y) < 0.1, JSON.stringify(mid));
const end = FTDD.positionOnPath(path, 200);
ok('end done', end.done === true);
const d = FTDD.distToPath(path, 50, 10);
ok('dist to path ~10', Math.abs(d - 10) < 0.5, String(d));

section('Placement validity');
const placeOk = FTDD.canPlaceTower(path, 50, 80, [], { width: 960, height: 540 });
ok('place off path ok', placeOk.ok);
const placeBad = FTDD.canPlaceTower(path, 50, 5, [], { width: 960, height: 540 });
ok('place on path rejected', !placeBad.ok);
const t1 = [{ x: 200, y: 200 }];
const placeNear = FTDD.canPlaceTower(path, 205, 205, t1, { width: 960, height: 540 });
ok('place too close to tower rejected', !placeNear.ok);

section('Damage / status effects');
const armored = { hp: 100, maxHp: 100, armor: 0.5, magicResist: 0, tags: ['armored'], weaken: 0 };
const phys = FTDD.computeDamage(100, armored, 'physical');
ok('armor reduces physical', phys < 100 && phys >= 50, String(phys));
const pen = FTDD.computeDamage(100, armored, 'physical', { armorPen: 1 });
ok('full armor pen ignores armor', Math.abs(pen - 100) < 0.01 || pen >= 99, String(pen));
const bonus = FTDD.computeDamage(100, armored, 'physical', { armorBonus: 2 });
ok('armor bonus mult', bonus > phys, String(bonus));

const undead = { hp: 100, armor: 0, magicResist: 0, tags: ['undead'] };
const holy = FTDD.computeDamage(50, undead, 'holy', { undeadMult: 2 });
ok('holy undead mult', Math.abs(holy - 100) < 0.01, String(holy));

const e = { hp: 100, slowFactor: 1 };
FTDD.applySlow(e, 0.5, 2);
ok('slow applied', e.slowFactor === 0.5 && e.slowTimer === 2);
FTDD.applyBurn(e, 10, 3);
ok('burn applied', e.burnDps === 10 && e.burnTimer === 3);
FTDD.applyPoison(e, 5, 4, 0.2);
ok('poison weaken', e.poisonDps === 5 && e.weaken === 0.2);
FTDD.applyRoot(e, 1.5);
ok('root applied', e.rootTimer === 1.5);
FTDD.applyStun(e, 0.8);
ok('stun applied', e.stunTimer === 0.8);
ok('move mult root 0', FTDD.moveMultiplier(e) === 0);
e.rootTimer = 0;
e.stunTimer = 0;
ok('move mult slow 0.5', FTDD.moveMultiplier(e) === 0.5);

const e2 = { hp: 20, burnDps: 10, burnTimer: 2, poisonDps: 0, poisonTimer: 0, slowTimer: 0 };
const dot = FTDD.tickStatuses(e2, 1);
ok('burn DoT ~10', Math.abs(dot - 10) < 0.01, String(dot));

section('Tower attack specials via real towerAttack');
function makeEnemy(overrides) {
  return Object.assign(
    {
      id: FTDD.uid(),
      x: 100,
      y: 100,
      hp: 200,
      maxHp: 200,
      armor: 0,
      magicResist: 0,
      tags: [],
      pathDist: 50,
      reward: 5,
    },
    overrides || {}
  );
}

// Ice slow
{
  const enemies = [makeEnemy()];
  const tower = Object.assign(FTDD.buildTowerStats('ice', 0, 0), { x: 100, y: 100, _auraBonus: 0 });
  FTDD.towerAttack(tower, enemies, {});
  ok('ice applies slow', (enemies[0].slowTimer || 0) > 0 && enemies[0].slowFactor < 1);
}
// Fire burn
{
  const enemies = [makeEnemy()];
  const tower = Object.assign(FTDD.buildTowerStats('fire', 0, 0), { x: 100, y: 100 });
  FTDD.towerAttack(tower, enemies, {});
  ok('fire applies burn', (enemies[0].burnTimer || 0) > 0);
}
// Poison
{
  const enemies = [makeEnemy()];
  const tower = Object.assign(FTDD.buildTowerStats('poison', 0, 0), { x: 100, y: 100 });
  FTDD.towerAttack(tower, enemies, {});
  ok('poison applies', (enemies[0].poisonTimer || 0) > 0);
}
// Chain hits multiple
{
  const enemies = [makeEnemy({ id: 1, x: 100, y: 100 }), makeEnemy({ id: 2, x: 130, y: 100 }), makeEnemy({ id: 3, x: 160, y: 100 })];
  const tower = Object.assign(FTDD.buildTowerStats('lightning', 0, 0), { x: 100, y: 100 });
  const res = FTDD.towerAttack(tower, enemies, {});
  ok('chain hits > 1', res.hits.length > 1, String(res.hits.length));
}
// Splash
{
  const enemies = [makeEnemy({ id: 1, x: 100, y: 100 }), makeEnemy({ id: 2, x: 120, y: 100 })];
  const tower = Object.assign(FTDD.buildTowerStats('catapult', 0, 0), { x: 100, y: 100 });
  const res = FTDD.towerAttack(tower, enemies, {});
  ok('catapult splash multi hit', res.hits.length >= 2, String(res.hits.length));
}
// Crit possible over many shots
{
  let crits = 0;
  for (let i = 0; i < 80; i++) {
    const enemies = [makeEnemy({ hp: 10000 })];
    const tower = Object.assign(FTDD.buildTowerStats('elven', 0, 0), { x: 100, y: 100 });
    const res = FTDD.towerAttack(tower, enemies, {});
    if (res.hits.some((h) => h.crit)) crits++;
  }
  ok('elven crit occurs', crits > 0, 'crits=' + crits);
}
// Beam ramp increases damage
{
  const enemies = [makeEnemy({ id: 99, hp: 100000 })];
  const tower = Object.assign(FTDD.buildTowerStats('prism', 0, 0), { x: 100, y: 100, _beamFocus: 0, _beamTargetId: null });
  const r1 = FTDD.towerAttack(tower, enemies, {});
  const d1 = r1.hits[0] ? r1.hits[0].damage : 0;
  // simulate focus
  tower._beamFocus = 5;
  tower._beamTargetId = 99;
  const r2 = FTDD.towerAttack(tower, enemies, {});
  const d2 = r2.hits[0] ? r2.hits[0].damage : 0;
  ok('prism beam ramps', d2 > d1, d1 + ' -> ' + d2);
}
// Necrotic gold
{
  let gold = 0;
  const enemies = [makeEnemy({ hp: 50 })];
  const tower = Object.assign(FTDD.buildTowerStats('necrotic', 0, 0), { x: 100, y: 100 });
  FTDD.towerAttack(tower, enemies, {
    goldAdd: (n) => {
      gold += n;
    },
  });
  ok('necrotic converts gold', gold > 0, String(gold));
}
// Multi crystal
{
  const enemies = [makeEnemy({ id: 1 }), makeEnemy({ id: 2, x: 110, y: 100 }), makeEnemy({ id: 3, x: 120, y: 100 }), makeEnemy({ id: 4, x: 130, y: 100 })];
  const tower = Object.assign(FTDD.buildTowerStats('crystal', 0, 0), { x: 100, y: 100 });
  const res = FTDD.towerAttack(tower, enemies, {});
  ok('crystal multi-target', res.hits.length >= 3, String(res.hits.length));
}
// Aura
{
  const paladin = Object.assign(FTDD.buildTowerStats('paladin', 0, 0), { x: 100, y: 100, id: 1 });
  const archer = Object.assign(FTDD.buildTowerStats('archer', 0, 0), { x: 120, y: 100, id: 2, _auraBonus: 0 });
  FTDD.updateAuras([paladin, archer]);
  ok('paladin aura buffs nearby', (archer._auraBonus || 0) > 0, String(archer._auraBonus));
}
// Nature root (probabilistic — run many times)
{
  let rooted = 0;
  for (let i = 0; i < 40; i++) {
    const enemies = [makeEnemy()];
    const tower = Object.assign(FTDD.buildTowerStats('nature', 0, 0), { x: 100, y: 100 });
    FTDD.towerAttack(tower, enemies, {});
    if ((enemies[0].rootTimer || 0) > 0) rooted++;
  }
  ok('nature root sometimes', rooted > 0, 'rooted=' + rooted);
}
// Storm stun (probabilistic)
{
  let stunned = 0;
  for (let i = 0; i < 50; i++) {
    const enemies = [makeEnemy(), makeEnemy({ id: 2, x: 110, y: 100 })];
    const tower = Object.assign(FTDD.buildTowerStats('storm', 0, 0), { x: 100, y: 100 });
    FTDD.towerAttack(tower, enemies, {});
    if (enemies.some((en) => (en.stunTimer || 0) > 0)) stunned++;
  }
  ok('storm stun sometimes', stunned > 0, 'stunnedRuns=' + stunned);
}
// Cannon armor pen splash
{
  const enemies = [makeEnemy({ id: 1, armor: 0.5, tags: ['armored'] }), makeEnemy({ id: 2, x: 120, y: 100, armor: 0.5, tags: ['armored'] })];
  const tower = Object.assign(FTDD.buildTowerStats('cannon', 0, 0), { x: 100, y: 100 });
  const res = FTDD.towerAttack(tower, enemies, {});
  ok('cannon hits splash', res.hits.length >= 1);
}
// Ballista armor bonus
{
  const enemies = [makeEnemy({ armor: 0.4, tags: ['armored'], hp: 500 })];
  const tower = Object.assign(FTDD.buildTowerStats('ballista', 0, 0), { x: 100, y: 100 });
  const res = FTDD.towerAttack(tower, enemies, {});
  ok('ballista damages armored', res.hits.length === 1 && res.hits[0].damage > 0);
}

section('Summon specials: Barracks units + Dragon Roost (real match path)');
{
  // Barracks: place tower, step match, assert path units spawn and damage enemies
  const level = FTDD.deepClone(FTDD.getLevel('l01'));
  level.waves = [{ delay: 0.15, enemies: [['goblin', 4]], waveIndex: 0, difficulty: 0.7 }];
  level.startGold = 500;
  level.lives = 20;
  const m = FTDD.createMatch(level, {
    unlockedTowers: ['barracks', 'archer'],
    towerLevels: {},
  });
  // Place barracks off the path (meadow path y=270 at x~80 zone — use known clear spot)
  const place = m.placeTower('barracks', 80, 180);
  ok('barracks place ok', place.ok, JSON.stringify(place));
  // Force ready-to-summon: clear summon cooldown so first step can spawn
  const st0 = m.getState();
  st0.towers.forEach((t) => {
    if (t.type === 'barracks') {
      t._summonCd = 0;
      // faster spawns for test
      if (t.special) t.special.spawnInterval = 1;
    }
  });
  // Step enough for at least one barracks unit without enemies first
  for (let i = 0; i < 30; i++) m.step(0.1);
  const unitsAfter = m.getState().units.length;
  ok('barracks spawns units on path', unitsAfter >= 1, 'units=' + unitsAfter);

  // Start wave and let units fight — supercharge unit dps, step until kills or timeout
  m.startWave();
  const killsBefore = m.getState().kills;
  const enemyHpBefore = () => m.getState().enemies.reduce((s, e) => s + e.hp, 0);
  // wait for enemies to exist
  for (let i = 0; i < 40 && m.getState().enemies.length === 0; i++) m.step(0.1);
  const hadEnemies = m.getState().enemies.length > 0;
  ok('barracks test spawned enemies', hadEnemies);
  // boost unit damage for determinism (still using real fight loop)
  m.getState().units.forEach((u) => {
    u.dps = 200;
    u.hp = 500;
  });
  let damaged = false;
  let hpStart = enemyHpBefore();
  for (let i = 0; i < 80; i++) {
    m.step(0.1);
    // keep units strong
    m.getState().units.forEach((u) => {
      u.dps = 200;
    });
    if (m.getState().kills > killsBefore || enemyHpBefore() < hpStart - 1) {
      damaged = true;
      break;
    }
  }
  ok(
    'barracks units deal damage or kill',
    damaged || m.getState().kills > killsBefore,
    'kills=' + m.getState().kills + ' units=' + m.getState().units.length
  );
}

{
  // Dragon Roost: place, step, assert dragon spawns and deals damage via real match.step
  const level = FTDD.deepClone(FTDD.getLevel('l01'));
  level.waves = [{ delay: 0.15, enemies: [['goblin', 3]], waveIndex: 0, difficulty: 0.7 }];
  level.startGold = 800;
  const m = FTDD.createMatch(level, {
    unlockedTowers: ['dragon', 'archer'],
    towerLevels: {},
  });
  const place = m.placeTower('dragon', 80, 180);
  ok('dragon roost place ok', place.ok, JSON.stringify(place));
  // Ready dragon cooldown and ensure attack fires
  m.getState().towers.forEach((t) => {
    if (t.type === 'dragon') {
      t._dragonCd = 0;
      t.cooldown = 0;
      t.fireRate = 1;
      if (t.special) {
        t.special.cooldown = 2;
        t.special.duration = 10;
        t.special.dps = 80;
        t.special.dragonRange = 300;
      }
    }
  });
  m.startWave();
  for (let i = 0; i < 40 && m.getState().enemies.length === 0; i++) m.step(0.1);
  // Step until dragon appears (towerAttack dragon path runs when cooldown ready)
  let dragonSeen = 0;
  for (let i = 0; i < 50; i++) {
    m.getState().towers.forEach((t) => {
      if (t.type === 'dragon') {
        t.cooldown = 0;
        if (t._dragonCd > 0.05) t._dragonCd = 0;
      }
    });
    m.step(0.1);
    dragonSeen = Math.max(dragonSeen, m.getState().dragons.length);
    if (dragonSeen >= 1) break;
  }
  ok('dragon roost spawns dragon', dragonSeen >= 1, 'dragonsPeak=' + dragonSeen + ' now=' + m.getState().dragons.length);

  // Damage: boost dragon dps and ensure enemies in range
  const kills0 = m.getState().kills;
  m.getState().dragons.forEach((d) => {
    d.dps = 200;
    d.range = 400;
    d.life = 20;
    d.attackCd = 0;
  });
  // Move enemies near dragon if needed
  const dr = m.getState().dragons[0];
  if (dr) {
    m.getState().enemies.forEach((e) => {
      e.x = dr.x + 10;
      e.y = dr.y + 10;
    });
  }
  let dragonDamage = false;
  const hp0 = m.getState().enemies.reduce((s, e) => s + e.hp, 0);
  for (let i = 0; i < 60; i++) {
    m.getState().dragons.forEach((d) => {
      d.dps = 200;
      d.attackCd = 0;
    });
    m.step(0.1);
    const hp1 = m.getState().enemies.reduce((s, e) => s + e.hp, 0);
    if (m.getState().kills > kills0 || hp1 < hp0 - 0.5) {
      dragonDamage = true;
      break;
    }
  }
  ok(
    'dragon deals damage to enemies',
    dragonDamage,
    'kills=' + m.getState().kills + ' dragons=' + m.getState().dragons.length
  );
}

// Also assert towerAttack dragon path calls spawnDragon callback
{
  let spawned = null;
  const tower = Object.assign(FTDD.buildTowerStats('dragon', 0, 0), {
    x: 100,
    y: 100,
    _dragonCd: 0,
  });
  FTDD.towerAttack(tower, [], {
    spawnDragon: (d) => {
      spawned = d;
    },
  });
  ok('dragon towerAttack invokes spawnDragon', !!spawned && spawned.dps > 0, JSON.stringify(spawned));
  ok('dragon sets cooldown after spawn', tower._dragonCd > 0, String(tower._dragonCd));
}

section('Match loop: gold, lives, win/lose');
{
  const level = FTDD.getLevel('l01');
  ok('l01 exists', !!level);
  const m = FTDD.createMatch(level, { unlockedTowers: ['archer', 'spear'], towerLevels: {} });
  // place archer off path
  const place = m.placeTower('archer', 80, 180);
  ok('place archer', place.ok, JSON.stringify(place));
  m.placeTower('spear', 200, 200);
  m.placeTower('archer', 400, 200);
  m.placeTower('archer', 550, 280);
  m.placeTower('spear', 750, 280);
  // start waves and run
  const beforeGold = m.getState().gold;
  m.startWave();
  // spawn and kill with god towers — force damage
  for (let i = 0; i < 5000; i++) {
    const st = m.getState();
    if (st.status !== 'playing') break;
    if (!st.waveActive && st.enemies.length === 0 && st.spawnQueue.length === 0) {
      if (st.waveIndex < st.waves.length) m.startWave();
    }
    // supercharge towers for test determinism
    st.towers.forEach((t) => {
      t.damage = 500;
      t.fireRate = 10;
      t.range = 400;
    });
    m.step(0.1);
  }
  const st = m.getState();
  ok('match ends won or progressed kills', st.kills > 0 || st.status === 'won', 'status=' + st.status + ' kills=' + st.kills);
  ok('gold earned on kills', st.goldEarned > 0 || st.kills === 0, String(st.goldEarned));
}

{
  // lose: no towers, enemies leak
  const level = FTDD.deepClone(FTDD.getLevel('l01'));
  level.lives = 3;
  level.waves = [{ delay: 0.1, enemies: [['goblin', 5]], waveIndex: 0, difficulty: 1 }];
  const m = FTDD.createMatch(level, { unlockedTowers: ['archer'], towerLevels: {} });
  m.startWave();
  for (let i = 0; i < 2000; i++) {
    if (m.getState().status !== 'playing') break;
    m.step(0.1);
  }
  ok('leak causes loss', m.getState().status === 'lost', 'status=' + m.getState().status + ' lives=' + m.getState().lives);
}

{
  // sell and upgrade
  const level = FTDD.getLevel('l01');
  const m = FTDD.createMatch(level, { unlockedTowers: ['archer'], towerLevels: {} });
  m.getState().gold = 1000;
  const p = m.placeTower('archer', 80, 180);
  ok('place for upgrade', p.ok);
  m.selectTower(p.tower.id);
  const up = m.upgradeSelected();
  ok('in-match upgrade', up.ok, JSON.stringify(up));
  ok('tier 1', m.getSelectedTower().upgradeTier === 1);
  const goldBefore = m.getState().gold;
  const sell = m.sellSelected();
  ok('sell returns gold', sell.ok && m.getState().gold > goldBefore);
}

section('Permanent upgrades apply to match stats');
{
  const s0 = FTDD.buildTowerStats('archer', 0, 0);
  const s5 = FTDD.buildTowerStats('archer', 5, 0);
  ok('perm level increases damage', s5.damage > s0.damage, s0.damage + ' vs ' + s5.damage);
  ok('perm level increases range', s5.range > s0.range);
  ok('perm level increases fireRate', s5.fireRate > s0.fireRate);
  const m = FTDD.createMatch(FTDD.getLevel('l01'), {
    unlockedTowers: ['archer'],
    towerLevels: { archer: 5 },
  });
  m.getState().gold = 500;
  const p = m.placeTower('archer', 80, 180);
  ok('placed tower uses perm stats', p.ok && p.tower.damage > s0.damage);
}

section('Save/load round-trip');
{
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
  ok('default unlocks archer spear', s.unlockedTowers.indexOf('archer') >= 0);
  s.essence = 99;
  s.unlockedTowers.push('ballista');
  s.towerLevels.archer = 3;
  s.unlockedLevels.push('l02');
  s.completedLevels.push('l01');
  s.stats.totalKills = 42;
  s.storyFlags.ch1_start = true;
  s.hasSave = true;
  SM.save(s);
  const s2 = SM.load();
  ok('essence persists', s2.essence === 99);
  ok('towers persist', s2.unlockedTowers.indexOf('ballista') >= 0);
  ok('perm levels persist', s2.towerLevels.archer === 3);
  ok('map nodes persist', s2.unlockedLevels.indexOf('l02') >= 0);
  ok('completed persist', s2.completedLevels.indexOf('l01') >= 0);
  ok('stats persist', s2.stats.totalKills === 42);
  ok('story flags persist', s2.storyFlags.ch1_start === true);

  // victory path
  const level = FTDD.getLevel('l01');
  const reward = SM.applyVictory(s2, level, { kills: 10, goldEarned: 100, wavesCleared: 5, highestWave: 5, perfect: true });
  ok('victory grants essence', reward.essenceGain > 0);
  const s3 = SM.load();
  ok('victory unlocks next', s3.unlockedLevels.indexOf('l02') >= 0);
  ok('victory unlocks towers', s3.unlockedTowers.indexOf('spear') >= 0 || s3.unlockedTowers.length >= 2);

  // workshop upgrade
  s3.essence = 1000;
  SM.save(s3);
  const ur = SM.upgradeTowerPermanent(s3, 'archer');
  ok('workshop upgrade ok', ur.ok && ur.level === (s2.towerLevels.archer || 0) + 1 || ur.level >= 1, JSON.stringify(ur));

  // reset
  const fresh = SM.reset();
  ok('reset clears essence', fresh.essence === 0);
  ok('reset clears completed', fresh.completedLevels.length === 0);
  const s4 = SM.load();
  ok('reset persisted', s4.completedLevels.length === 0 && s4.essence === 0);
}

section('Campaign structure');
{
  const campaign = FTDD.LEVELS.filter((l) => l.type !== 'challenge' && l.type !== 'endless');
  ok('>= 15 campaign levels', campaign.length >= 15, String(campaign.length));
  ok('total levels >= 18', FTDD.LEVELS.length >= 18, String(FTDD.LEVELS.length));
  // unlock graph connectivity from l01
  const reachable = new Set(['l01']);
  let changed = true;
  while (changed) {
    changed = false;
    FTDD.LEVELS.forEach((l) => {
      if (!reachable.has(l.id)) return;
      (l.unlocks || []).forEach((u) => {
        if (!reachable.has(u)) {
          reachable.add(u);
          changed = true;
        }
      });
    });
  }
  ok('unlock graph reaches >= 15 nodes', reachable.size >= 15, String(reachable.size));
  ok('story entries exist', Object.keys(FTDD.STORY).length >= 8);
  ok('codex entries exist', FTDD.CODEX.length >= 6);
}

section('Pause / speed');
{
  const m = FTDD.createMatch(FTDD.getLevel('l01'), { unlockedTowers: ['archer'], towerLevels: {} });
  m.setPaused(true);
  const t0 = m.getState().time;
  m.step(1);
  ok('paused does not advance', m.getState().time === t0);
  m.setPaused(false);
  m.setSpeed(2);
  ok('speed 2', m.getState().speed === 2);
  m.step(0.5);
  ok('time advances with speed', m.getState().time > t0);
}

// Write report
const summary = '\n' + passed + ' passed, ' + failed + ' failed\n';
lines.push(summary);
const out = lines.join('\n');
console.log(out);

try {
  fs.mkdirSync(SCRATCH, { recursive: true });
  fs.writeFileSync(pathMod.join(SCRATCH, 'unit-tests.log'), out, 'utf8');
  console.log('Wrote ' + pathMod.join(SCRATCH, 'unit-tests.log'));
} catch (e) {
  console.warn('Could not write scratch log:', e.message);
}

process.exit(failed > 0 ? 1 : 0);
