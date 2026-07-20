/**
 * localStorage persistence for Fantasy Tower Defense for Dummies.
 */
(function (root) {
  'use strict';
  const FTDD = root.FTDD || (root.FTDD = {});

  FTDD.defaultSave = function () {
    return {
      version: 1,
      essence: 0,
      unlockedTowers: ['archer', 'spear'],
      towerLevels: {},
      unlockedLevels: ['l01'],
      completedLevels: [],
      currentLevel: 'l01',
      storyFlags: {},
      chaptersCompleted: [],
      achievements: [],
      stats: {
        totalKills: 0,
        totalGoldEarned: 0,
        highestWave: 0,
        levelsWon: 0,
        levelsLost: 0,
        perfectWins: 0,
        towersBuilt: 0,
      },
      settings: {
        sound: true,
        quality: 'medium',
      },
      hasSave: false,
    };
  };

  FTDD.createSaveManager = function (storage) {
    // storage: localStorage-like { getItem, setItem, removeItem }
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    let memory = null;

    function read() {
      if (!store) return memory ? FTDD.deepClone(memory) : null;
      try {
        const raw = store.getItem(FTDD.SAVE_KEY);
        if (!raw) return null;
        return JSON.parse(raw);
      } catch (e) {
        return null;
      }
    }

    function write(data) {
      data.hasSave = true;
      if (!store) {
        memory = FTDD.deepClone(data);
        return true;
      }
      try {
        store.setItem(FTDD.SAVE_KEY, JSON.stringify(data));
        return true;
      } catch (e) {
        return false;
      }
    }

    return {
      load() {
        const data = read();
        if (!data) return FTDD.defaultSave();
        const base = FTDD.defaultSave();
        // merge shallow + nested stats/settings
        const merged = Object.assign({}, base, data);
        merged.stats = Object.assign({}, base.stats, data.stats || {});
        merged.settings = Object.assign({}, base.settings, data.settings || {});
        merged.towerLevels = Object.assign({}, data.towerLevels || {});
        merged.storyFlags = Object.assign({}, data.storyFlags || {});
        if (!Array.isArray(merged.unlockedTowers)) merged.unlockedTowers = base.unlockedTowers;
        if (!Array.isArray(merged.unlockedLevels)) merged.unlockedLevels = base.unlockedLevels;
        if (!Array.isArray(merged.completedLevels)) merged.completedLevels = [];
        if (!Array.isArray(merged.achievements)) merged.achievements = [];
        if (!Array.isArray(merged.chaptersCompleted)) merged.chaptersCompleted = [];
        return merged;
      },

      save(data) {
        return write(data);
      },

      reset() {
        const fresh = FTDD.defaultSave();
        if (store) {
          try {
            store.removeItem(FTDD.SAVE_KEY);
          } catch (e) { /* */ }
        }
        memory = null;
        write(fresh);
        // after reset, hasSave can stay false for "Continue" disabled UX
        fresh.hasSave = false;
        if (store) {
          try {
            store.setItem(FTDD.SAVE_KEY, JSON.stringify(fresh));
          } catch (e) { /* */ }
        } else {
          memory = FTDD.deepClone(fresh);
        }
        return FTDD.deepClone(fresh);
      },

      hasExisting() {
        const d = this.load();
        return !!(d && d.hasSave && (d.completedLevels.length > 0 || d.stats.totalKills > 0 || d.essence > 0));
      },

      /**
       * Apply victory rewards and unlocks.
       */
      applyVictory(save, level, matchStats) {
        if (!save.completedLevels.includes(level.id)) {
          save.completedLevels.push(level.id);
        }
        // unlock next nodes
        (level.unlocks || []).forEach((id) => {
          if (!save.unlockedLevels.includes(id)) save.unlockedLevels.push(id);
        });
        // tower unlocks
        (level.towerUnlocks || []).forEach((tid) => {
          if (!save.unlockedTowers.includes(tid)) save.unlockedTowers.push(tid);
        });
        // essence
        let essenceGain = level.essenceReward || 10;
        if (level.endless) {
          essenceGain = Math.floor((level.essenceReward || 10) * (matchStats.wavesCleared || 1));
        }
        if (matchStats.perfect) {
          essenceGain = Math.floor(essenceGain * 1.25);
          save.stats.perfectWins = (save.stats.perfectWins || 0) + 1;
        }
        save.essence = (save.essence || 0) + essenceGain;
        save.stats.levelsWon = (save.stats.levelsWon || 0) + 1;
        save.stats.totalKills = (save.stats.totalKills || 0) + (matchStats.kills || 0);
        save.stats.totalGoldEarned = (save.stats.totalGoldEarned || 0) + (matchStats.goldEarned || 0);
        if ((matchStats.highestWave || 0) > (save.stats.highestWave || 0)) {
          save.stats.highestWave = matchStats.highestWave;
        }
        save.currentLevel = level.id;
        save.hasSave = true;

        // story flag
        if (level.storyAfter) save.storyFlags[level.storyAfter] = true;
        if (level.storyBefore) save.storyFlags[level.storyBefore] = true;
        if (level.chapter && !save.chaptersCompleted.includes(level.chapter)) {
          // mark chapter complete when all story levels of chapter done — simplified: on story after
          if (level.storyAfter) save.chaptersCompleted.push(level.chapter);
        }

        const ach = FTDD.checkAchievements ? FTDD.checkAchievements(save) : { newly: [], essence: 0 };
        this.save(save);
        return { essenceGain: essenceGain + ach.essence, newAchievements: ach.newly, newTowers: level.towerUnlocks || [] };
      },

      applyDefeat(save, matchStats) {
        save.stats.levelsLost = (save.stats.levelsLost || 0) + 1;
        save.stats.totalKills = (save.stats.totalKills || 0) + (matchStats.kills || 0);
        save.stats.totalGoldEarned = (save.stats.totalGoldEarned || 0) + (matchStats.goldEarned || 0);
        if ((matchStats.highestWave || 0) > (save.stats.highestWave || 0)) {
          save.stats.highestWave = matchStats.highestWave;
        }
        save.hasSave = true;
        FTDD.checkAchievements && FTDD.checkAchievements(save);
        this.save(save);
      },

      /**
       * Spend essence on permanent tower level.
       */
      upgradeTowerPermanent(save, towerId) {
        if (!save.unlockedTowers.includes(towerId)) return { ok: false, reason: 'locked' };
        const cur = save.towerLevels[towerId] || 0;
        if (cur >= 20) return { ok: false, reason: 'max' };
        const cost = FTDD.permanentUpgradeCost(cur);
        if ((save.essence || 0) < cost) return { ok: false, reason: 'essence', cost };
        save.essence -= cost;
        save.towerLevels[towerId] = cur + 1;
        save.hasSave = true;
        FTDD.checkAchievements && FTDD.checkAchievements(save);
        this.save(save);
        return { ok: true, level: cur + 1, cost };
      },
    };
  };

  // Default singleton for browser
  FTDD.Save = FTDD.createSaveManager();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FTDD;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
