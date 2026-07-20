/**
 * Enemy type definitions for Fantasy Tower Defense for Dummies.
 */
(function (root) {
  'use strict';
  const FTDD = root.FTDD || (root.FTDD = {});

  FTDD.ENEMIES = {
    goblin: {
      id: 'goblin',
      name: 'Goblin Raider',
      hp: 40,
      speed: 55,
      armor: 0,
      magicResist: 0,
      reward: 8,
      tags: ['living'],
      color: '#3d8b37',
      radius: 10,
      asset: 'assets/enemies/goblin.png',
    },
    wolf: {
      id: 'wolf',
      name: 'Shadow Wolf',
      hp: 55,
      speed: 85,
      armor: 0,
      magicResist: 0,
      reward: 10,
      tags: ['living', 'beast'],
      color: '#555',
      radius: 11,
      asset: 'assets/enemies/wolf.png',
    },
    armored: {
      id: 'armored',
      name: 'Armored Grunt',
      hp: 120,
      speed: 40,
      armor: 0.45,
      magicResist: 0.1,
      reward: 18,
      tags: ['living', 'armored'],
      color: '#708090',
      radius: 13,
      asset: 'assets/enemies/armored.png',
    },
    skeleton: {
      id: 'skeleton',
      name: 'Skeleton Warrior',
      hp: 70,
      speed: 50,
      armor: 0.1,
      magicResist: 0.05,
      reward: 12,
      tags: ['undead'],
      color: '#dcdcdc',
      radius: 11,
      asset: 'assets/enemies/skeleton.png',
    },
    demon: {
      id: 'demon',
      name: 'Lesser Demon',
      hp: 150,
      speed: 48,
      armor: 0.15,
      magicResist: 0.25,
      reward: 28,
      tags: ['demon'],
      color: '#8b0000',
      radius: 14,
      asset: 'assets/enemies/demon.png',
    },
    flyer: {
      id: 'flyer',
      name: 'Bat Swarm',
      hp: 35,
      speed: 75,
      armor: 0,
      magicResist: 0.1,
      reward: 11,
      tags: ['living', 'flying'],
      color: '#4a3728',
      radius: 9,
      asset: 'assets/enemies/flyer.png',
    },
    troll: {
      id: 'troll',
      name: 'Cave Troll',
      hp: 350,
      speed: 28,
      armor: 0.25,
      magicResist: 0.15,
      reward: 45,
      tags: ['living', 'armored', 'boss'],
      color: '#556b2f',
      radius: 18,
      asset: 'assets/enemies/troll.png',
    },
    wraith: {
      id: 'wraith',
      name: 'Wraith',
      hp: 90,
      speed: 60,
      armor: 0,
      magicResist: 0.4,
      reward: 20,
      tags: ['undead', 'ethereal'],
      color: '#8a2be2',
      radius: 12,
      asset: 'assets/enemies/wraith.png',
    },
    boss_shadow: {
      id: 'boss_shadow',
      name: 'Shadow Captain',
      hp: 800,
      speed: 32,
      armor: 0.3,
      magicResist: 0.2,
      reward: 120,
      tags: ['demon', 'boss', 'armored'],
      color: '#1a0a2e',
      radius: 22,
      asset: 'assets/enemies/boss_shadow.png',
    },
    slime: {
      id: 'slime',
      name: 'Swamp Slime',
      hp: 50,
      speed: 35,
      armor: 0.05,
      magicResist: 0.3,
      reward: 9,
      tags: ['living'],
      color: '#32cd32',
      radius: 12,
      asset: 'assets/enemies/slime.png',
    },
  };

  /**
   * Scale enemy stats for wave/level difficulty.
   */
  FTDD.scaleEnemy = function (typeId, waveIndex, levelDifficulty) {
    const base = FTDD.ENEMIES[typeId];
    if (!base) throw new Error('Unknown enemy: ' + typeId);
    const d = levelDifficulty || 1;
    const w = waveIndex || 0;
    const hpScale = 1 + w * 0.18 * d + (d - 1) * 0.25;
    const rewardScale = 1 + w * 0.05;
    return {
      typeId: typeId,
      name: base.name,
      maxHp: Math.floor(base.hp * hpScale),
      hp: Math.floor(base.hp * hpScale),
      speed: base.speed * (1 + Math.min(0.25, w * 0.015)),
      armor: base.armor,
      magicResist: base.magicResist,
      reward: Math.floor(base.reward * rewardScale),
      tags: base.tags.slice(),
      color: base.color,
      radius: base.radius,
      asset: base.asset,
    };
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FTDD;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
