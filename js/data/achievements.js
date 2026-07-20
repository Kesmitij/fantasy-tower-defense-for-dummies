/**
 * Achievements that grant permanent Essence currency.
 */
(function (root) {
  'use strict';
  const FTDD = root.FTDD || (root.FTDD = {});

  FTDD.ACHIEVEMENTS = [
    { id: 'first_blood', name: 'First Blood', desc: 'Kill 1 enemy', check: (s) => s.stats.totalKills >= 1, reward: 5 },
    { id: 'slayer_100', name: 'Slayer', desc: 'Kill 100 enemies', check: (s) => s.stats.totalKills >= 100, reward: 15 },
    { id: 'slayer_1000', name: 'Legend Slayer', desc: 'Kill 1000 enemies', check: (s) => s.stats.totalKills >= 1000, reward: 40 },
    { id: 'gold_hoarder', name: 'Gold Hoarder', desc: 'Earn 5000 lifetime gold', check: (s) => s.stats.totalGoldEarned >= 5000, reward: 20 },
    { id: 'wave_10', name: 'Wave Rider', desc: 'Reach wave 10 in any match', check: (s) => s.stats.highestWave >= 10, reward: 10 },
    { id: 'wave_20', name: 'Endless Spirit', desc: 'Reach wave 20', check: (s) => s.stats.highestWave >= 20, reward: 25 },
    { id: 'first_win', name: 'First Victory', desc: 'Complete any level', check: (s) => s.stats.levelsWon >= 1, reward: 10 },
    { id: 'five_wins', name: 'Campaigner', desc: 'Win 5 levels', check: (s) => s.stats.levelsWon >= 5, reward: 20 },
    { id: 'campaign_half', name: 'Halfway Hero', desc: 'Complete 10 campaign levels', check: (s) => countCampaign(s) >= 10, reward: 35 },
    { id: 'campaign_full', name: 'Kingdom Savior', desc: 'Complete all main campaign levels', check: (s) => countCampaign(s) >= 18, reward: 80 },
    { id: 'tower_fan', name: 'Tower Fan', desc: 'Unlock 10 towers', check: (s) => s.unlockedTowers.length >= 10, reward: 20 },
    { id: 'tower_master', name: 'Tower Master', desc: 'Unlock all 20 towers', check: (s) => s.unlockedTowers.length >= 20, reward: 50 },
    { id: 'workshop_1', name: 'Tinkerer', desc: 'Buy any permanent upgrade', check: (s) => Object.values(s.towerLevels).some((v) => v > 0), reward: 10 },
    { id: 'workshop_10', name: 'Master Smith', desc: 'Reach total 10 permanent levels', check: (s) => Object.values(s.towerLevels).reduce((a, b) => a + b, 0) >= 10, reward: 30 },
    { id: 'challenge_1', name: 'Challenger', desc: 'Complete a challenge node', check: (s) => s.completedLevels.some((id) => { const l = FTDD.getLevel && FTDD.getLevel(id); return l && l.type === 'challenge'; }), reward: 25 },
    { id: 'no_damage', name: 'Perfect Defense', desc: 'Win a level with full lives (tracked via flag)', check: (s) => !!s.stats.perfectWins, reward: 30 },
  ];

  function countCampaign(s) {
    if (!FTDD.LEVELS) return s.completedLevels.length;
    return s.completedLevels.filter((id) => {
      const l = FTDD.LEVELS.find((x) => x.id === id);
      return l && l.type !== 'challenge' && l.type !== 'endless';
    }).length;
  }

  /**
   * Evaluate achievements against save; returns newly unlocked ids and total essence gained.
   */
  FTDD.checkAchievements = function (save) {
    const newly = [];
    let essence = 0;
    if (!save.achievements) save.achievements = [];
    FTDD.ACHIEVEMENTS.forEach((a) => {
      if (save.achievements.indexOf(a.id) >= 0) return;
      try {
        if (a.check(save)) {
          save.achievements.push(a.id);
          save.essence = (save.essence || 0) + a.reward;
          newly.push(a);
          essence += a.reward;
        }
      } catch (e) {
        /* ignore check errors */
      }
    });
    return { newly, essence };
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FTDD;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
