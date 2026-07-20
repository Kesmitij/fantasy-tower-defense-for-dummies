/**
 * All 20 towers — data-driven definitions with special mechanics.
 * permanentStatScale applied by workshop levels in match construction.
 */
(function (root) {
  'use strict';
  const FTDD = root.FTDD || (root.FTDD = {});

  /**
   * Base stats are for permanent level 0, in-match upgrade tier 0.
   * damage, range (px), fireRate (attacks/sec), cost, special fields per type.
   * upgradePath: array of tier upgrades (cost + stat deltas).
   */
  FTDD.TOWERS = {
    archer: {
      id: 'archer',
      name: 'Archer Tower',
      role: 'Basic single-target physical',
      desc: 'Reliable bowmen. Your first line of "please go away."',
      unlockLevel: 0,
      cost: 50,
      damage: 12,
      range: 140,
      fireRate: 1.1,
      damageType: 'physical',
      special: { type: 'none' },
      color: '#8b5a2b',
      asset: 'assets/towers/archer.png',
      upgrades: [
        { cost: 40, damage: 8, range: 10, fireRate: 0.1, label: 'Sharper Arrows' },
        { cost: 70, damage: 14, range: 15, fireRate: 0.15, label: 'Veteran Archers' },
        { cost: 110, damage: 20, range: 20, fireRate: 0.2, label: 'Eagle Eye' },
      ],
    },
    spear: {
      id: 'spear',
      name: 'Spear Wall',
      role: 'Cheap, short range, high attack speed',
      desc: 'Poke. Poke. Poke. Surprisingly effective.',
      unlockLevel: 0,
      cost: 35,
      damage: 6,
      range: 85,
      fireRate: 2.4,
      damageType: 'physical',
      special: { type: 'none' },
      color: '#6b8e23',
      asset: 'assets/towers/spear.png',
      upgrades: [
        { cost: 30, damage: 4, fireRate: 0.3, label: 'More Spears' },
        { cost: 55, damage: 7, range: 10, fireRate: 0.4, label: 'Phalanx' },
      ],
    },
    ballista: {
      id: 'ballista',
      name: 'Ballista',
      role: 'Slow, high damage, armored bonus',
      desc: 'Giant bolt. Armored foes hate this one trick.',
      unlockLevel: 1,
      cost: 90,
      damage: 45,
      range: 170,
      fireRate: 0.45,
      damageType: 'physical',
      special: { type: 'armorBonus', mult: 1.75 },
      color: '#5c4033',
      asset: 'assets/towers/ballista.png',
      upgrades: [
        { cost: 70, damage: 25, range: 15, label: 'Reinforced Arms' },
        { cost: 120, damage: 40, fireRate: 0.1, special: { mult: 2.0 }, label: 'Piercing Bolts' },
        { cost: 180, damage: 55, range: 20, label: 'Siege Master' },
      ],
    },
    catapult: {
      id: 'catapult',
      name: 'Catapult',
      role: 'Area damage, slow, long range',
      desc: 'Throws rocks. Rocks are free. Enemies are not.',
      unlockLevel: 2,
      cost: 120,
      damage: 35,
      range: 200,
      fireRate: 0.35,
      damageType: 'physical',
      special: { type: 'splash', radius: 55 },
      color: '#8b7355',
      asset: 'assets/towers/catapult.png',
      upgrades: [
        { cost: 90, damage: 20, special: { radius: 10 }, label: 'Bigger Rocks' },
        { cost: 150, damage: 30, range: 25, fireRate: 0.08, label: 'Crew Training' },
        { cost: 220, damage: 40, special: { radius: 15 }, label: 'Boulder Barrage' },
      ],
    },
    mage: {
      id: 'mage',
      name: 'Mage Tower',
      role: 'Magic damage, moderate speed',
      desc: 'Sparkly bolts. Magical problems, magical solutions.',
      unlockLevel: 2,
      cost: 85,
      damage: 18,
      range: 150,
      fireRate: 0.9,
      damageType: 'magic',
      special: { type: 'none' },
      color: '#6a5acd',
      asset: 'assets/towers/mage.png',
      upgrades: [
        { cost: 65, damage: 12, range: 12, label: 'Arcane Focus' },
        { cost: 110, damage: 20, fireRate: 0.2, label: 'Apprentice Circle' },
        { cost: 170, damage: 30, range: 20, label: 'Archmage' },
      ],
    },
    ice: {
      id: 'ice',
      name: 'Ice Spire',
      role: 'Slows enemies',
      desc: 'Chills the Shadow Host. And your coffee.',
      unlockLevel: 3,
      cost: 95,
      damage: 8,
      range: 130,
      fireRate: 1.0,
      damageType: 'magic',
      special: { type: 'slow', factor: 0.55, duration: 2.0 },
      color: '#7ec8e3',
      asset: 'assets/towers/ice.png',
      upgrades: [
        { cost: 70, damage: 6, special: { factor: -0.05, duration: 0.4 }, label: 'Deep Freeze' },
        { cost: 120, damage: 10, range: 15, special: { factor: -0.08, duration: 0.5 }, label: 'Blizzard' },
        { cost: 180, damage: 12, special: { factor: -0.07, duration: 0.6 }, label: 'Absolute Zero' },
      ],
    },
    fire: {
      id: 'fire',
      name: 'Fire Brazier',
      role: 'Damage over time / burn',
      desc: 'Sets things on fire. Classic strategy.',
      unlockLevel: 4,
      cost: 100,
      damage: 10,
      range: 120,
      fireRate: 0.85,
      damageType: 'magic',
      special: { type: 'burn', dps: 8, duration: 3.0 },
      color: '#e25822',
      asset: 'assets/towers/fire.png',
      upgrades: [
        { cost: 75, damage: 6, special: { dps: 5, duration: 0.5 }, label: 'Hotter Coals' },
        { cost: 130, damage: 10, range: 15, special: { dps: 8 }, label: 'Inferno' },
        { cost: 190, special: { dps: 12, duration: 1.0 }, label: 'Wildfire' },
      ],
    },
    lightning: {
      id: 'lightning',
      name: 'Lightning Rod',
      role: 'Chain lightning',
      desc: 'Zap. Zap. Zap. Science is just angry magic.',
      unlockLevel: 5,
      cost: 130,
      damage: 22,
      range: 145,
      fireRate: 0.7,
      damageType: 'magic',
      special: { type: 'chain', jumps: 3, falloff: 0.7 },
      color: '#f4d03f',
      asset: 'assets/towers/lightning.png',
      upgrades: [
        { cost: 100, damage: 12, special: { jumps: 1 }, label: 'Extra Arc' },
        { cost: 160, damage: 18, range: 15, special: { falloff: 0.1 }, label: 'Storm Coil' },
        { cost: 240, damage: 25, special: { jumps: 1 }, label: 'Thunder God' },
      ],
    },
    poison: {
      id: 'poison',
      name: 'Poison Grove',
      role: 'Poison DoT + weakens',
      desc: 'Nature\'s passive-aggressive side.',
      unlockLevel: 5,
      cost: 110,
      damage: 6,
      range: 125,
      fireRate: 0.8,
      damageType: 'magic',
      special: { type: 'poison', dps: 6, duration: 4.0, weaken: 0.15 },
      color: '#3d8b37',
      asset: 'assets/towers/poison.png',
      upgrades: [
        { cost: 80, special: { dps: 4, duration: 0.5, weaken: 0.05 }, label: 'Toxic Sap' },
        { cost: 140, damage: 6, range: 15, special: { dps: 5, weaken: 0.05 }, label: 'Venom Bloom' },
        { cost: 200, special: { dps: 8, duration: 1.0, weaken: 0.05 }, label: 'Deathbloom' },
      ],
    },
    holy: {
      id: 'holy',
      name: 'Holy Shrine',
      role: 'Bonus vs undead/demons + castle heal',
      desc: 'Blessed light. Also a tiny castle medic.',
      unlockLevel: 6,
      cost: 140,
      damage: 16,
      range: 140,
      fireRate: 0.85,
      damageType: 'holy',
      special: { type: 'holy', undeadMult: 2.0, healChance: 0.12, healAmount: 1 },
      color: '#f5e6a3',
      asset: 'assets/towers/holy.png',
      upgrades: [
        { cost: 100, damage: 10, special: { undeadMult: 0.25, healChance: 0.03 }, label: 'Sacred Rites' },
        { cost: 160, damage: 14, range: 15, special: { healAmount: 1 }, label: 'Divine Favor' },
        { cost: 240, damage: 20, special: { undeadMult: 0.5, healChance: 0.05 }, label: 'Sanctum' },
      ],
    },
    elven: {
      id: 'elven',
      name: 'Elven Longbow',
      role: 'High range, high crit',
      desc: 'Elves don\'t miss. They just crit fashionably late.',
      unlockLevel: 7,
      cost: 150,
      damage: 20,
      range: 220,
      fireRate: 0.75,
      damageType: 'physical',
      special: { type: 'crit', chance: 0.25, mult: 2.5 },
      color: '#2e8b57',
      asset: 'assets/towers/elven.png',
      upgrades: [
        { cost: 110, damage: 12, range: 20, special: { chance: 0.05 }, label: 'Moonwood' },
        { cost: 180, damage: 18, special: { chance: 0.08, mult: 0.3 }, label: 'Starshot' },
        { cost: 260, damage: 25, range: 25, special: { chance: 0.07 }, label: 'Legend of the Grove' },
      ],
    },
    cannon: {
      id: 'cannon',
      name: 'Dwarven Cannon',
      role: 'Armor pen + splash',
      desc: 'Dwarves invent gunpowder so you don\'t have to.',
      unlockLevel: 8,
      cost: 175,
      damage: 40,
      range: 160,
      fireRate: 0.4,
      damageType: 'physical',
      special: { type: 'armorPenSplash', pen: 0.6, radius: 45 },
      color: '#708090',
      asset: 'assets/towers/cannon.png',
      upgrades: [
        { cost: 130, damage: 22, special: { pen: 0.1, radius: 8 }, label: 'Black Powder' },
        { cost: 200, damage: 30, range: 15, special: { pen: 0.1 }, label: 'Rifled Barrel' },
        { cost: 300, damage: 40, special: { radius: 15, pen: 0.1 }, label: 'Siege Battery' },
      ],
    },
    barracks: {
      id: 'barracks',
      name: 'Barracks',
      role: 'Spawns melee soldiers on the path',
      desc: 'Sends brave (expendable) heroes to block the path.',
      unlockLevel: 8,
      cost: 160,
      damage: 0,
      range: 100,
      fireRate: 0.2,
      damageType: 'physical',
      special: { type: 'summon', unitHp: 80, unitDps: 12, maxUnits: 3, spawnInterval: 5 },
      color: '#b8860b',
      asset: 'assets/towers/barracks.png',
      upgrades: [
        { cost: 120, special: { unitHp: 30, unitDps: 5 }, label: 'Training Yard' },
        { cost: 190, special: { maxUnits: 1, unitHp: 20 }, label: 'Captain\'s Quarters' },
        { cost: 280, special: { unitDps: 10, unitHp: 40, spawnInterval: -0.8 }, label: 'Royal Guard' },
      ],
    },
    nature: {
      id: 'nature',
      name: 'Nature Totem',
      role: 'Roots / vines that stop enemies',
      desc: 'Hold still, please. For scientific (violent) reasons.',
      unlockLevel: 9,
      cost: 125,
      damage: 5,
      range: 135,
      fireRate: 0.6,
      damageType: 'magic',
      special: { type: 'root', duration: 1.2, chance: 0.45 },
      color: '#228b22',
      asset: 'assets/towers/nature.png',
      upgrades: [
        { cost: 95, special: { duration: 0.3, chance: 0.1 }, label: 'Grasping Vines' },
        { cost: 150, damage: 6, range: 15, special: { duration: 0.3 }, label: 'Ancient Grove' },
        { cost: 220, special: { duration: 0.4, chance: 0.15 }, label: 'World Tree Whisper' },
      ],
    },
    storm: {
      id: 'storm',
      name: 'Storm Tower',
      role: 'AoE lightning + stun chance',
      desc: 'Weather forecast: painful with a chance of stun.',
      unlockLevel: 10,
      cost: 180,
      damage: 28,
      range: 150,
      fireRate: 0.55,
      damageType: 'magic',
      special: { type: 'aoeStun', radius: 60, stunChance: 0.2, stunDuration: 0.8 },
      color: '#4169e1',
      asset: 'assets/towers/storm.png',
      upgrades: [
        { cost: 140, damage: 15, special: { radius: 10, stunChance: 0.05 }, label: 'Tempest' },
        { cost: 210, damage: 22, range: 15, special: { stunDuration: 0.2 }, label: 'Hurricane Eye' },
        { cost: 320, damage: 30, special: { radius: 15, stunChance: 0.1 }, label: 'Skyfall' },
      ],
    },
    necrotic: {
      id: 'necrotic',
      name: 'Necrotic Obelisk',
      role: 'Converts damage to gold; spawns minions',
      desc: 'Morally grey. Financially excellent.',
      unlockLevel: 11,
      cost: 190,
      damage: 14,
      range: 140,
      fireRate: 0.9,
      damageType: 'magic',
      special: { type: 'necrotic', goldRatio: 0.15, minionChance: 0.08, minionHp: 40, minionDps: 8 },
      color: '#4b0082',
      asset: 'assets/towers/necrotic.png',
      upgrades: [
        { cost: 150, damage: 10, special: { goldRatio: 0.05 }, label: 'Soul Tax' },
        { cost: 230, damage: 14, special: { minionChance: 0.05, minionHp: 15 }, label: 'Grim Harvest' },
        { cost: 340, special: { goldRatio: 0.08, minionChance: 0.07, minionDps: 5 }, label: 'Lich Pact' },
      ],
    },
    dragon: {
      id: 'dragon',
      name: 'Dragon Roost',
      role: 'Summons a flying dragon ally',
      desc: 'A tiny dragon. Tiny is relative when it breathes fire.',
      unlockLevel: 12,
      cost: 220,
      damage: 0,
      range: 180,
      fireRate: 0.12,
      damageType: 'magic',
      special: { type: 'dragon', duration: 8, dps: 25, dragonRange: 120, cooldown: 14 },
      color: '#c0392b',
      asset: 'assets/towers/dragon.png',
      upgrades: [
        { cost: 170, special: { duration: 2, dps: 8 }, label: 'Hatchling Treats' },
        { cost: 260, special: { dps: 12, dragonRange: 20, cooldown: -2 }, label: 'Wyrm Bond' },
        { cost: 380, special: { duration: 3, dps: 18, cooldown: -2 }, label: 'Elder Roost' },
      ],
    },
    prism: {
      id: 'prism',
      name: 'Arcane Prism',
      role: 'Beam ramps up on same target',
      desc: 'Holds a grudge. Damage scales with focus time.',
      unlockLevel: 13,
      cost: 200,
      damage: 10,
      range: 160,
      fireRate: 4.0,
      damageType: 'magic',
      special: { type: 'beamRamp', rampPerSec: 0.35, maxMult: 4.0 },
      color: '#9b59b6',
      asset: 'assets/towers/prism.png',
      upgrades: [
        { cost: 160, damage: 5, special: { rampPerSec: 0.1, maxMult: 0.5 }, label: 'Focus Crystal' },
        { cost: 250, damage: 8, range: 20, special: { rampPerSec: 0.1 }, label: 'Prism Array' },
        { cost: 360, special: { maxMult: 1.0, rampPerSec: 0.15 }, label: 'Singularity Lens' },
      ],
    },
    paladin: {
      id: 'paladin',
      name: 'Paladin Bastion',
      role: 'Strong single-target + tower armor aura',
      desc: 'Hits hard. Nearby towers feel braver.',
      unlockLevel: 14,
      cost: 210,
      damage: 35,
      range: 145,
      fireRate: 0.7,
      damageType: 'holy',
      special: { type: 'aura', damageBonus: 0.15, auraRange: 120 },
      color: '#daa520',
      asset: 'assets/towers/paladin.png',
      upgrades: [
        { cost: 160, damage: 18, special: { damageBonus: 0.05 }, label: 'Oath of Steel' },
        { cost: 250, damage: 25, range: 15, special: { auraRange: 20 }, label: 'Bastion Wall' },
        { cost: 370, damage: 35, special: { damageBonus: 0.1 }, label: 'Champion of Light' },
      ],
    },
    crystal: {
      id: 'crystal',
      name: 'Crystal Citadel',
      role: 'Late-game multi-target magic ultimate',
      desc: 'The final argument. Sparkles of doom.',
      unlockLevel: 16,
      cost: 350,
      damage: 30,
      range: 190,
      fireRate: 0.8,
      damageType: 'magic',
      special: { type: 'multi', targets: 4, ultimate: false },
      color: '#00ced1',
      asset: 'assets/towers/crystal.png',
      upgrades: [
        { cost: 250, damage: 20, special: { targets: 1 }, label: 'Facet Amplify' },
        { cost: 380, damage: 30, range: 20, special: { targets: 1 }, label: 'Resonance' },
        { cost: 550, damage: 40, special: { targets: 2, ultimate: true }, label: 'Citadel Ultimate' },
      ],
    },
  };

  FTDD.TOWER_ORDER = [
    'archer', 'spear', 'ballista', 'catapult', 'mage',
    'ice', 'fire', 'lightning', 'poison', 'holy',
    'elven', 'cannon', 'barracks', 'nature', 'storm',
    'necrotic', 'dragon', 'prism', 'paladin', 'crystal',
  ];

  /** Permanent workshop level cost for next level (1-based next level) */
  FTDD.permanentUpgradeCost = function (currentLevel) {
    return Math.floor(25 * Math.pow(1.45, currentLevel));
  };

  /**
   * Build in-match tower stats from base + permanent level + in-match tier.
   * @param {string} towerId
   * @param {number} permanentLevel
   * @param {number} upgradeTier 0..upgrades.length
   */
  FTDD.buildTowerStats = function (towerId, permanentLevel, upgradeTier) {
    const base = FTDD.TOWERS[towerId];
    if (!base) throw new Error('Unknown tower: ' + towerId);
    permanentLevel = permanentLevel || 0;
    upgradeTier = upgradeTier || 0;

    const permMult = 1 + permanentLevel * 0.08;
    const stats = {
      id: base.id,
      name: base.name,
      cost: base.cost,
      damage: base.damage * permMult,
      range: base.range * (1 + permanentLevel * 0.03),
      fireRate: base.fireRate * (1 + permanentLevel * 0.04),
      damageType: base.damageType,
      special: FTDD.deepClone(base.special),
      color: base.color,
      asset: base.asset,
      upgradeTier: 0,
      maxTier: base.upgrades.length,
      sellValue: Math.floor(base.cost * 0.6),
      invested: base.cost,
    };

    // Scale some special numeric fields with permanent level
    const sp = stats.special;
    if (sp.dps) sp.dps *= permMult;
    if (sp.unitDps) sp.unitDps *= permMult;
    if (sp.unitHp) sp.unitHp *= 1 + permanentLevel * 0.06;
    if (sp.dragon && sp.dps) sp.dps *= permMult;

    for (let t = 0; t < upgradeTier && t < base.upgrades.length; t++) {
      const u = base.upgrades[t];
      if (u.damage) stats.damage += u.damage * permMult;
      if (u.range) stats.range += u.range;
      if (u.fireRate) stats.fireRate += u.fireRate;
      if (u.special) {
        Object.keys(u.special).forEach((k) => {
          if (typeof u.special[k] === 'number' && typeof sp[k] === 'number') {
            sp[k] += u.special[k];
          } else {
            sp[k] = u.special[k];
          }
        });
      }
      stats.invested += u.cost;
      stats.upgradeTier = t + 1;
    }
    stats.sellValue = Math.floor(stats.invested * 0.6);
    stats.nextUpgrade = base.upgrades[stats.upgradeTier] || null;
    return stats;
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FTDD;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
