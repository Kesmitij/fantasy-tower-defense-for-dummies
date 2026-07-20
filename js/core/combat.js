/**
 * Combat resolution: damage types, status effects, special tower attacks.
 * Pure logic — used by Match simulation.
 */
(function (root) {
  'use strict';
  const FTDD = root.FTDD || (root.FTDD = {});

  /**
   * Compute final damage after armor / resists / weaken.
   */
  FTDD.computeDamage = function (raw, enemy, damageType, opts) {
    opts = opts || {};
    let dmg = raw;
    const armor = enemy.armor || 0;
    const mr = enemy.magicResist || 0;
    const tags = enemy.tags || [];

    if (opts.armorPen) {
      const effArmor = armor * (1 - opts.armorPen);
      if (damageType === 'physical') dmg *= 1 - effArmor;
      else if (damageType === 'magic' || damageType === 'holy') dmg *= 1 - mr;
    } else {
      if (damageType === 'physical') dmg *= 1 - armor;
      else if (damageType === 'magic') dmg *= 1 - mr;
      else if (damageType === 'holy') dmg *= 1 - mr * 0.5;
    }

    if (opts.armorBonus && tags.indexOf('armored') >= 0) {
      dmg *= opts.armorBonus;
    }
    if (opts.undeadMult && (tags.indexOf('undead') >= 0 || tags.indexOf('demon') >= 0)) {
      dmg *= opts.undeadMult;
    }
    if (enemy.weaken) {
      dmg *= 1 + enemy.weaken;
    }
    if (opts.critMult) dmg *= opts.critMult;

    return Math.max(1, dmg);
  };

  /**
   * Apply damage to enemy; returns { killed, actual, overkill }
   */
  FTDD.applyDamage = function (enemy, amount) {
    if (enemy.hp <= 0) return { killed: false, actual: 0, overkill: 0 };
    const actual = Math.min(enemy.hp, amount);
    enemy.hp -= actual;
    const killed = enemy.hp <= 0;
    return { killed, actual, overkill: amount - actual };
  };

  /**
   * Status effect helpers on enemy objects:
   * slowFactor, slowTimer, burnDps, burnTimer, poisonDps, poisonTimer, weaken, rootTimer, stunTimer
   */
  FTDD.applySlow = function (enemy, factor, duration) {
    // stronger slow wins; refresh duration if stronger or equal
    if (!enemy.slowFactor || factor < enemy.slowFactor) {
      enemy.slowFactor = factor;
    }
    enemy.slowTimer = Math.max(enemy.slowTimer || 0, duration);
  };

  FTDD.applyBurn = function (enemy, dps, duration) {
    enemy.burnDps = Math.max(enemy.burnDps || 0, dps);
    enemy.burnTimer = Math.max(enemy.burnTimer || 0, duration);
  };

  FTDD.applyPoison = function (enemy, dps, duration, weaken) {
    enemy.poisonDps = Math.max(enemy.poisonDps || 0, dps);
    enemy.poisonTimer = Math.max(enemy.poisonTimer || 0, duration);
    enemy.weaken = Math.max(enemy.weaken || 0, weaken || 0);
  };

  FTDD.applyRoot = function (enemy, duration) {
    enemy.rootTimer = Math.max(enemy.rootTimer || 0, duration);
  };

  FTDD.applyStun = function (enemy, duration) {
    enemy.stunTimer = Math.max(enemy.stunTimer || 0, duration);
  };

  /**
   * Tick DoTs and status timers; returns damage dealt this frame from DoTs.
   */
  FTDD.tickStatuses = function (enemy, dt) {
    let dot = 0;
    if (enemy.burnTimer > 0) {
      enemy.burnTimer -= dt;
      dot += (enemy.burnDps || 0) * dt;
      if (enemy.burnTimer <= 0) {
        enemy.burnTimer = 0;
        enemy.burnDps = 0;
      }
    }
    if (enemy.poisonTimer > 0) {
      enemy.poisonTimer -= dt;
      dot += (enemy.poisonDps || 0) * dt;
      if (enemy.poisonTimer <= 0) {
        enemy.poisonTimer = 0;
        enemy.poisonDps = 0;
        enemy.weaken = 0;
      }
    }
    if (enemy.slowTimer > 0) {
      enemy.slowTimer -= dt;
      if (enemy.slowTimer <= 0) {
        enemy.slowTimer = 0;
        enemy.slowFactor = 1;
      }
    } else {
      enemy.slowFactor = 1;
    }
    if (enemy.rootTimer > 0) enemy.rootTimer -= dt;
    if (enemy.stunTimer > 0) enemy.stunTimer -= dt;
    return dot;
  };

  /**
   * Effective movement speed multiplier for enemy.
   */
  FTDD.moveMultiplier = function (enemy) {
    if ((enemy.stunTimer || 0) > 0 || (enemy.rootTimer || 0) > 0) return 0;
    const slow = enemy.slowFactor != null ? enemy.slowFactor : 1;
    return slow;
  };

  /**
   * Find enemies in range sorted by path progress (furthest first by default).
   */
  FTDD.enemiesInRange = function (enemies, x, y, range, filterFn) {
    const r2 = range * range;
    const list = [];
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.hp <= 0 || e.reached) continue;
      if (filterFn && !filterFn(e)) continue;
      if (FTDD.dist2(x, y, e.x, e.y) <= r2) list.push(e);
    }
    list.sort((a, b) => (b.pathDist || 0) - (a.pathDist || 0));
    return list;
  };

  /**
   * Execute a tower attack given special type. Mutates enemies / match context via callbacks.
   * ctx: { goldAdd, healCastle, spawnUnit, spawnDragon, effects push }
   */
  FTDD.towerAttack = function (tower, enemies, ctx) {
    const sp = tower.special || { type: 'none' };
    const type = sp.type || 'none';
    const results = { hits: [], gold: 0, heal: 0, kills: [] };

    function deal(enemy, raw, extraOpts) {
      const opts = Object.assign({}, extraOpts || {});
      if (type === 'armorBonus') opts.armorBonus = sp.mult || 1.75;
      if (type === 'holy') opts.undeadMult = sp.undeadMult || 2;
      if (type === 'armorPenSplash') opts.armorPen = sp.pen || 0.5;
      if (type === 'crit') {
        if (Math.random() < (sp.chance || 0.25)) opts.critMult = sp.mult || 2.5;
      }

      // aura damage bonus from nearby paladins
      if (tower._auraBonus) raw *= 1 + tower._auraBonus;

      const dmg = FTDD.computeDamage(raw, enemy, tower.damageType, opts);
      const r = FTDD.applyDamage(enemy, dmg);
      results.hits.push({ enemy, damage: r.actual, crit: !!opts.critMult });
      if (r.killed) results.kills.push(enemy);

      if (type === 'slow') FTDD.applySlow(enemy, sp.factor || 0.55, sp.duration || 2);
      if (type === 'burn') FTDD.applyBurn(enemy, sp.dps || 8, sp.duration || 3);
      if (type === 'poison') FTDD.applyPoison(enemy, sp.dps || 6, sp.duration || 4, sp.weaken || 0.15);
      if (type === 'root' && Math.random() < (sp.chance || 0.45)) {
        FTDD.applyRoot(enemy, sp.duration || 1.2);
      }
      if (type === 'necrotic') {
        const g = Math.floor(r.actual * (sp.goldRatio || 0.15));
        results.gold += g;
        if (ctx && ctx.goldAdd) ctx.goldAdd(g);
        if (r.killed && Math.random() < (sp.minionChance || 0.08) && ctx && ctx.spawnUnit) {
          ctx.spawnUnit({
            x: enemy.x, y: enemy.y,
            hp: sp.minionHp || 40, dps: sp.minionDps || 8,
            source: 'necrotic',
          });
        }
      }
      if (type === 'holy' && ctx && ctx.healCastle) {
        if (Math.random() < (sp.healChance || 0.12)) {
          ctx.healCastle(sp.healAmount || 1);
          results.heal += sp.healAmount || 1;
        }
      }
      return r;
    }

    // Barracks / Dragon don't shoot normally
    if (type === 'summon') {
      return results;
    }
    if (type === 'dragon') {
      if (ctx && ctx.spawnDragon && tower._dragonCd <= 0) {
        ctx.spawnDragon({
          x: tower.x, y: tower.y,
          duration: sp.duration || 8,
          dps: sp.dps || 25,
          range: sp.dragonRange || 120,
        });
        tower._dragonCd = sp.cooldown || 14;
      }
      return results;
    }

    if (type === 'beamRamp') {
      const targets = FTDD.enemiesInRange(enemies, tower.x, tower.y, tower.range);
      let target = null;
      if (tower._beamTargetId != null) {
        target = enemies.find((e) => e.id === tower._beamTargetId && e.hp > 0 && !e.reached);
        if (target && FTDD.dist(tower.x, tower.y, target.x, target.y) > tower.range) target = null;
      }
      if (!target) {
        target = targets[0] || null;
        tower._beamFocus = 0;
      }
      if (target) {
        tower._beamTargetId = target.id;
        tower._beamFocus = (tower._beamFocus || 0) + 1 / Math.max(0.1, tower.fireRate);
        const mult = Math.min(sp.maxMult || 4, 1 + (tower._beamFocus || 0) * (sp.rampPerSec || 0.35));
        deal(target, tower.damage * mult);
      } else {
        tower._beamTargetId = null;
        tower._beamFocus = 0;
      }
      return results;
    }

    if (type === 'multi') {
      const targets = FTDD.enemiesInRange(enemies, tower.x, tower.y, tower.range);
      const n = sp.targets || 4;
      const ult = sp.ultimate;
      for (let i = 0; i < Math.min(n, targets.length); i++) {
        deal(targets[i], tower.damage * (ult ? 1.35 : 1));
      }
      if (ult && targets.length) {
        // small splash on primary
        const primary = targets[0];
        const splash = FTDD.enemiesInRange(enemies, primary.x, primary.y, 50);
        splash.forEach((e) => {
          if (e !== primary) deal(e, tower.damage * 0.4);
        });
      }
      return results;
    }

    if (type === 'chain') {
      const targets = FTDD.enemiesInRange(enemies, tower.x, tower.y, tower.range);
      if (!targets.length) return results;
      let current = targets[0];
      let dmg = tower.damage;
      const hitSet = {};
      const jumps = sp.jumps || 3;
      for (let j = 0; j < jumps && current; j++) {
        deal(current, dmg);
        hitSet[current.id] = true;
        dmg *= sp.falloff || 0.7;
        // next nearest not yet hit
        let next = null;
        let best = 100 * 100;
        for (let i = 0; i < enemies.length; i++) {
          const e = enemies[i];
          if (e.hp <= 0 || e.reached || hitSet[e.id]) continue;
          const d2 = FTDD.dist2(current.x, current.y, e.x, e.y);
          if (d2 < best && d2 < 120 * 120) {
            best = d2;
            next = e;
          }
        }
        current = next;
      }
      return results;
    }

    if (type === 'splash' || type === 'armorPenSplash' || type === 'aoeStun') {
      const targets = FTDD.enemiesInRange(enemies, tower.x, tower.y, tower.range);
      if (!targets.length) return results;
      const primary = targets[0];
      const radius = sp.radius || 55;
      const splashTargets = FTDD.enemiesInRange(enemies, primary.x, primary.y, radius);
      const list = splashTargets.length ? splashTargets : [primary];
      list.forEach((e) => {
        deal(e, e === primary ? tower.damage : tower.damage * 0.7);
        if (type === 'aoeStun' && Math.random() < (sp.stunChance || 0.2)) {
          FTDD.applyStun(e, sp.stunDuration || 0.8);
        }
      });
      return results;
    }

    // default single target
    const targets = FTDD.enemiesInRange(enemies, tower.x, tower.y, tower.range);
    if (targets.length) deal(targets[0], tower.damage);
    return results;
  };

  /**
   * Update paladin aura bonuses on towers.
   */
  FTDD.updateAuras = function (towers) {
    towers.forEach((t) => {
      t._auraBonus = 0;
    });
    towers.forEach((src) => {
      if (!src.special || src.special.type !== 'aura') return;
      const ar = src.special.auraRange || 120;
      const bonus = src.special.damageBonus || 0.15;
      towers.forEach((t) => {
        if (t === src) return;
        if (FTDD.dist(src.x, src.y, t.x, t.y) <= ar) {
          t._auraBonus = (t._auraBonus || 0) + bonus;
        }
      });
    });
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FTDD;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
