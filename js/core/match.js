/**
 * Match simulation — pure game logic for a single tower defense level.
 * No DOM. Drive with createMatch + step/tick.
 */
(function (root) {
  'use strict';
  const FTDD = root.FTDD || (root.FTDD = {});

  /**
   * @param {object} level - from FTDD.LEVELS
   * @param {object} opts
   * @param {object} opts.towerLevels - permanent levels map
   * @param {string[]} opts.unlockedTowers
   * @param {function} [opts.rng] - optional Math.random replacement
   */
  FTDD.createMatch = function (level, opts) {
    opts = opts || {};
    const rng = opts.rng || Math.random;
    const path = FTDD.buildPath(level.path);
    const permanentLevels = opts.towerLevels || {};
    const unlocked = opts.unlockedTowers || ['archer', 'spear'];

    const state = {
      levelId: level.id,
      levelName: level.name,
      path,
      width: 960,
      height: 540,
      gold: level.startGold || 100,
      lives: level.lives || 20,
      maxLives: level.lives || 20,
      waveIndex: 0,
      waves: level.waves || [],
      endless: !!level.endless,
      difficulty: level.difficulty || 1,
      enemies: [],
      towers: [],
      units: [], // barracks / necrotic minions
      dragons: [],
      effects: [], // visual only hints {type,x,y,life,color}
      projectiles: [],
      spawnQueue: [],
      spawnTimer: 0,
      waveActive: false,
      wavesCleared: 0,
      paused: false,
      speed: 1,
      status: 'playing', // playing | won | lost
      kills: 0,
      goldEarned: 0,
      selectedTowerId: null,
      placingType: null,
      time: 0,
      permanentLevels,
      unlockedTowers: unlocked.slice(),
      _id: 1,
    };

    function nextId() {
      return state._id++;
    }

    function addGold(n) {
      state.gold += n;
      if (n > 0) state.goldEarned += n;
    }

    function healCastle(n) {
      state.lives = Math.min(state.maxLives, state.lives + n);
    }

    function spawnUnit(u) {
      state.units.push({
        id: nextId(),
        x: u.x,
        y: u.y,
        hp: u.hp,
        maxHp: u.hp,
        dps: u.dps,
        source: u.source || 'barracks',
        targetId: null,
        pathDist: nearestPathDist(u.x, u.y),
        radius: 8,
      });
    }

    function spawnDragon(d) {
      state.dragons.push({
        id: nextId(),
        x: d.x,
        y: d.y,
        life: d.duration,
        dps: d.dps,
        range: d.range,
        attackCd: 0,
      });
    }

    function nearestPathDist(x, y) {
      // approximate: find closest point on path and return path distance to it
      let bestD = Infinity;
      let bestDist = 0;
      const step = 10;
      for (let d = 0; d <= path.totalLength; d += step) {
        const p = FTDD.positionOnPath(path, d);
        const dd = FTDD.dist2(x, y, p.x, p.y);
        if (dd < bestD) {
          bestD = dd;
          bestDist = d;
        }
      }
      return bestDist;
    }

    function ctx() {
      return {
        goldAdd: addGold,
        healCastle,
        spawnUnit,
        spawnDragon,
      };
    }

    function enqueueWave(wave) {
      state.spawnQueue = [];
      const wIdx = wave.waveIndex != null ? wave.waveIndex : state.waveIndex;
      const diff = wave.difficulty != null ? wave.difficulty : state.difficulty;
      (wave.enemies || []).forEach((pair) => {
        const typeId = pair[0];
        const count = pair[1];
        for (let i = 0; i < count; i++) {
          state.spawnQueue.push({ typeId, wIdx, diff });
        }
      });
      state.spawnTimer = 0.3;
      state.waveActive = true;
    }

    function spawnOne(item) {
      const stats = FTDD.scaleEnemy(item.typeId, item.wIdx, item.diff);
      const start = FTDD.positionOnPath(path, 0);
      state.enemies.push({
        id: nextId(),
        typeId: item.typeId,
        name: stats.name,
        maxHp: stats.maxHp,
        hp: stats.hp,
        speed: stats.speed,
        armor: stats.armor,
        magicResist: stats.magicResist,
        reward: stats.reward,
        tags: stats.tags,
        color: stats.color,
        radius: stats.radius,
        asset: stats.asset,
        x: start.x,
        y: start.y,
        pathDist: 0,
        reached: false,
        slowFactor: 1,
        slowTimer: 0,
        burnDps: 0,
        burnTimer: 0,
        poisonDps: 0,
        poisonTimer: 0,
        weaken: 0,
        rootTimer: 0,
        stunTimer: 0,
      });
    }

    /**
     * Generate next endless wave when needed.
     */
    function nextEndlessWave() {
      const n = state.waveIndex;
      const types = ['goblin', 'wolf', 'skeleton', 'armored', 'flyer', 'demon', 'wraith', 'slime', 'troll'];
      const count = 8 + n * 2;
      const enemies = [];
      const batches = 1 + Math.floor(n / 3);
      for (let b = 0; b < batches; b++) {
        const t = types[Math.min(types.length - 1, Math.floor(n / 2) + b) % types.length];
        enemies.push([t, Math.max(3, Math.floor(count / batches))]);
      }
      if (n > 0 && n % 5 === 0) enemies.push(['boss_shadow', 1 + Math.floor(n / 10)]);
      return {
        delay: Math.max(0.25, 0.55 - n * 0.01),
        enemies,
        waveIndex: n,
        difficulty: state.difficulty * (1 + n * 0.08),
      };
    }

    const api = {
      getState() {
        return state;
      },

      setPaused(p) {
        state.paused = !!p;
      },

      setSpeed(s) {
        state.speed = s === 2 ? 2 : 1;
      },

      toggleSpeed() {
        state.speed = state.speed === 2 ? 1 : 2;
        return state.speed;
      },

      selectPlace(towerType) {
        if (state.status !== 'playing') return false;
        if (unlocked.indexOf(towerType) < 0 && state.unlockedTowers.indexOf(towerType) < 0) return false;
        // Toggle off only when re-selecting the active place tool (explicit cancel)
        if (state.placingType === towerType) {
          state.placingType = null;
          return false;
        }
        state.placingType = towerType;
        state.selectedTowerId = null;
        return true;
      },

      /** Force enter place mode without toggle-off (for tutorials / after successful place). */
      forcePlace(towerType) {
        if (state.status !== 'playing') return false;
        if (state.unlockedTowers.indexOf(towerType) < 0) return false;
        state.placingType = towerType;
        state.selectedTowerId = null;
        return true;
      },

      cancelPlace() {
        state.placingType = null;
      },

      /**
       * Check placement validity at world coords.
       */
      canPlaceAt(x, y) {
        return FTDD.canPlaceTower(path, x, y, state.towers, {
          width: state.width,
          height: state.height,
        });
      },

      placeTower(towerType, x, y) {
        if (state.status !== 'playing') return { ok: false, reason: 'status' };
        const def = FTDD.TOWERS[towerType];
        if (!def) return { ok: false, reason: 'unknown' };
        if (state.unlockedTowers.indexOf(towerType) < 0) return { ok: false, reason: 'locked' };
        const place = FTDD.canPlaceTower(path, x, y, state.towers, {
          width: state.width,
          height: state.height,
        });
        if (!place.ok) return place;
        const perm = permanentLevels[towerType] || 0;
        const stats = FTDD.buildTowerStats(towerType, perm, 0);
        if (state.gold < stats.cost) return { ok: false, reason: 'gold' };

        state.gold -= stats.cost;
        const tower = {
          ...stats,
          id: nextId(), // after spread so type-id from stats does not overwrite instance id
          type: towerType,
          x,
          y,
          cooldown: 0,
          _beamTargetId: null,
          _beamFocus: 0,
          _dragonCd: 0,
          _summonCd: 0,
          _units: [],
          _auraBonus: 0,
        };
        // re-merge special after spread
        tower.special = stats.special;
        state.towers.push(tower);
        state.placingType = null;
        return { ok: true, tower };
      },

      selectTower(id) {
        state.selectedTowerId = id;
        state.placingType = null;
      },

      getSelectedTower() {
        if (state.selectedTowerId == null) return null;
        return state.towers.find((t) => t.id === state.selectedTowerId) || null;
      },

      upgradeSelected() {
        const t = api.getSelectedTower();
        if (!t || !t.nextUpgrade) return { ok: false, reason: 'none' };
        const cost = t.nextUpgrade.cost;
        if (state.gold < cost) return { ok: false, reason: 'gold' };
        state.gold -= cost;
        const perm = permanentLevels[t.type] || 0;
        const nextTier = t.upgradeTier + 1;
        const stats = FTDD.buildTowerStats(t.type, perm, nextTier);
        // preserve position and runtime fields
        Object.assign(t, {
          damage: stats.damage,
          range: stats.range,
          fireRate: stats.fireRate,
          special: stats.special,
          upgradeTier: stats.upgradeTier,
          maxTier: stats.maxTier,
          sellValue: stats.sellValue,
          invested: stats.invested,
          nextUpgrade: stats.nextUpgrade,
        });
        return { ok: true, tower: t };
      },

      sellSelected() {
        const t = api.getSelectedTower();
        if (!t) return { ok: false };
        addGold(t.sellValue);
        state.towers = state.towers.filter((x) => x.id !== t.id);
        state.selectedTowerId = null;
        return { ok: true, gold: t.sellValue };
      },

      /**
       * Start next wave if idle and queue empty.
       */
      startWave() {
        if (state.status !== 'playing') return { ok: false };
        if (state.waveActive || state.spawnQueue.length > 0) return { ok: false, reason: 'active' };
        if (state.enemies.some((e) => e.hp > 0 && !e.reached)) return { ok: false, reason: 'enemies' };

        if (state.endless) {
          if (state.waveIndex >= state.waves.length) {
            // generate
            enqueueWave(nextEndlessWave());
          } else {
            enqueueWave(state.waves[state.waveIndex]);
          }
          return { ok: true, wave: state.waveIndex };
        }

        if (state.waveIndex >= state.waves.length) {
          return { ok: false, reason: 'done' };
        }
        enqueueWave(state.waves[state.waveIndex]);
        return { ok: true, wave: state.waveIndex };
      },

      /**
       * Auto-start first wave helper for tests.
       */
      forceStartAllWavesMode() {
        // not used in UI; tests call startWave repeatedly
      },

      /**
       * Advance simulation by dt seconds (before speed multiply).
       */
      step(dt) {
        if (state.paused || state.status !== 'playing') return state;
        const t = dt * state.speed;
        state.time += t;

        // spawn
        if (state.spawnQueue.length > 0) {
          state.spawnTimer -= t;
          const wave = state.waves[Math.min(state.waveIndex, state.waves.length - 1)];
          const delay = (wave && wave.delay) || 0.5;
          while (state.spawnTimer <= 0 && state.spawnQueue.length > 0) {
            spawnOne(state.spawnQueue.shift());
            state.spawnTimer += delay;
          }
        }

        // move enemies
        for (let i = 0; i < state.enemies.length; i++) {
          const e = state.enemies[i];
          if (e.hp <= 0 || e.reached) continue;
          const dot = FTDD.tickStatuses(e, t);
          if (dot > 0) {
            const r = FTDD.applyDamage(e, dot);
            if (r.killed) {
              state.kills++;
              addGold(e.reward);
              state.effects.push({ type: 'death', x: e.x, y: e.y, life: 0.4, color: e.color });
            }
          }
          if (e.hp <= 0) continue;
          const mult = FTDD.moveMultiplier(e);
          e.pathDist += e.speed * mult * t;
          const pos = FTDD.positionOnPath(path, e.pathDist);
          e.x = pos.x;
          e.y = pos.y;
          e.angle = pos.angle;
          if (pos.done) {
            e.reached = true;
            e.hp = 0;
            state.lives -= 1;
            if (state.lives <= 0) {
              state.lives = 0;
              state.status = 'lost';
            }
          }
        }

        // cleanup dead
        state.enemies = state.enemies.filter((e) => e.hp > 0 && !e.reached);

        // auras
        FTDD.updateAuras(state.towers);

        // towers attack
        for (let i = 0; i < state.towers.length; i++) {
          const tower = state.towers[i];
          if (tower._dragonCd > 0) tower._dragonCd -= t;

          // barracks summon
          if (tower.special && tower.special.type === 'summon') {
            tower._summonCd = (tower._summonCd || 0) - t;
            // count living units from this tower
            const mine = state.units.filter((u) => u.ownerId === tower.id && u.hp > 0);
            if (tower._summonCd <= 0 && mine.length < (tower.special.maxUnits || 3)) {
              // spawn near path closest point
              let best = nearestPathDist(tower.x, tower.y);
              const p = FTDD.positionOnPath(path, best);
              const u = {
                id: nextId(),
                ownerId: tower.id,
                x: p.x + (rng() - 0.5) * 10,
                y: p.y + (rng() - 0.5) * 10,
                hp: tower.special.unitHp || 80,
                maxHp: tower.special.unitHp || 80,
                dps: tower.special.unitDps || 12,
                source: 'barracks',
                targetId: null,
                pathDist: best,
                radius: 9,
              };
              state.units.push(u);
              tower._summonCd = tower.special.spawnInterval || 5;
            }
            continue;
          }

          const interval = 1 / Math.max(0.05, tower.fireRate);
          tower.cooldown -= t;
          if (tower.cooldown <= 0) {
            const res = FTDD.towerAttack(tower, state.enemies, ctx());
            if (res.hits.length || (tower.special && (tower.special.type === 'dragon' || tower.special.type === 'summon'))) {
              tower.cooldown = interval;
              res.hits.forEach((h) => {
                state.effects.push({
                  type: 'hit',
                  x: h.enemy.x,
                  y: h.enemy.y,
                  life: 0.2,
                  color: tower.color,
                  crit: h.crit,
                });
              });
              res.kills.forEach((e) => {
                state.kills++;
                addGold(e.reward);
                state.effects.push({ type: 'death', x: e.x, y: e.y, life: 0.4, color: e.color });
              });
              // remove killed from enemies list
              if (res.kills.length) {
                const dead = {};
                res.kills.forEach((e) => {
                  dead[e.id] = true;
                });
                state.enemies = state.enemies.filter((e) => !dead[e.id] && e.hp > 0);
              }
            } else if (tower.special && tower.special.type === 'beamRamp') {
              tower.cooldown = interval;
            }
          }
        }

        // units fight
        for (let i = 0; i < state.units.length; i++) {
          const u = state.units[i];
          if (u.hp <= 0) continue;
          // find nearby enemy on path
          let target = state.enemies.find((e) => e.id === u.targetId && e.hp > 0);
          if (!target) {
            target = null;
            let best = 50 * 50;
            for (let j = 0; j < state.enemies.length; j++) {
              const e = state.enemies[j];
              const d2 = FTDD.dist2(u.x, u.y, e.x, e.y);
              if (d2 < best) {
                best = d2;
                target = e;
              }
            }
            u.targetId = target ? target.id : null;
          }
          if (target) {
            // move toward / fight
            const d = FTDD.dist(u.x, u.y, target.x, target.y);
            if (d > 16) {
              const sp = 70 * t;
              u.x += ((target.x - u.x) / d) * sp;
              u.y += ((target.y - u.y) / d) * sp;
            } else {
              const dmg = u.dps * t;
              const r = FTDD.applyDamage(target, dmg);
              // enemy hits back lightly
              u.hp -= 6 * t;
              if (r.killed) {
                state.kills++;
                addGold(target.reward);
                state.enemies = state.enemies.filter((e) => e.id !== target.id);
                u.targetId = null;
              }
            }
          } else {
            // idle on path — drift along a bit
            u.pathDist += 15 * t;
            const p = FTDD.positionOnPath(path, Math.min(u.pathDist, path.totalLength - 5));
            u.x = FTDD.lerp(u.x, p.x, 0.05);
            u.y = FTDD.lerp(u.y, p.y, 0.05);
          }
        }
        state.units = state.units.filter((u) => u.hp > 0);

        // dragons
        for (let i = 0; i < state.dragons.length; i++) {
          const d = state.dragons[i];
          d.life -= t;
          d.attackCd -= t;
          // chase furthest enemy in range of spawn-ish area or any
          const targets = FTDD.enemiesInRange(state.enemies, d.x, d.y, d.range + 200);
          if (targets.length) {
            const tgt = targets[0];
            const dist = FTDD.dist(d.x, d.y, tgt.x, tgt.y);
            if (dist > 5) {
              d.x += ((tgt.x - d.x) / dist) * 120 * t;
              d.y += ((tgt.y - d.y) / dist) * 120 * t;
            }
            if (d.attackCd <= 0 && dist < d.range) {
              const r = FTDD.applyDamage(tgt, d.dps * 0.5);
              d.attackCd = 0.4;
              if (r.killed) {
                state.kills++;
                addGold(tgt.reward);
                state.enemies = state.enemies.filter((e) => e.id !== tgt.id);
              }
            }
          }
        }
        state.dragons = state.dragons.filter((d) => d.life > 0);

        // effects
        state.effects.forEach((e) => {
          e.life -= t;
        });
        state.effects = state.effects.filter((e) => e.life > 0);

        // wave clear detection
        if (state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0) {
          state.waveActive = false;
          state.wavesCleared++;
          state.waveIndex++;
          // end-of-wave gold bonus
          addGold(15 + state.wavesCleared * 3);

          if (!state.endless && state.waveIndex >= state.waves.length) {
            state.status = 'won';
          }
        }

        return state;
      },

      /**
       * Run until won/lost or maxSteps (for tests).
       */
      runUntilDone(dt, maxSteps, autoWave) {
        dt = dt || 0.1;
        maxSteps = maxSteps || 100000;
        if (autoWave !== false) {
          api.startWave();
        }
        for (let i = 0; i < maxSteps; i++) {
          if (state.status !== 'playing') break;
          // auto start next waves
          if (autoWave !== false && !state.waveActive && state.spawnQueue.length === 0 && state.enemies.length === 0) {
            if (state.endless || state.waveIndex < state.waves.length) {
              api.startWave();
            }
          }
          api.step(dt);
        }
        return state;
      },

      getResultStats() {
        return {
          kills: state.kills,
          goldEarned: state.goldEarned,
          wavesCleared: state.wavesCleared,
          highestWave: state.waveIndex + (state.waveActive ? 1 : 0),
          livesLeft: state.lives,
          perfect: state.lives >= state.maxLives && state.status === 'won',
          status: state.status,
        };
      },
    };

    return api;
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FTDD;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
