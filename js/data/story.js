/**
 * Story dialogues, codex chapters, portraits.
 */
(function (root) {
  'use strict';
  const FTDD = root.FTDD || (root.FTDD = {});

  FTDD.PORTRAITS = {
    warden: 'assets/portraits/warden.png',
    mentor: 'assets/portraits/mentor.png',
    queen: 'assets/portraits/queen.png',
    scout: 'assets/portraits/scout.png',
    shadow: 'assets/portraits/shadow.png',
    narrator: 'assets/portraits/narrator.png',
  };

  /** Dialogue sequences: array of { speaker, portrait, text } */
  FTDD.STORY = {
    ch1_start: [
      { speaker: 'Mentor Elowen', portrait: 'mentor', text: 'Congratulations, Tower Warden! You\'re in charge of defending the last free kingdoms. No pressure.' },
      { speaker: 'You', portrait: 'warden', text: 'I barely know which end of a ballista is the pointy one.' },
      { speaker: 'Mentor Elowen', portrait: 'mentor', text: 'That\'s why we start at Greenvale. Place towers near the path, not on it. Kill goblins, earn gold, don\'t lose the castle. Easy…ish.' },
    ],
    ch1_after1: [
      { speaker: 'Scout Pip', portrait: 'scout', text: 'Nice work! The mill bridge is next. They\'re sending armored grunts — try a Ballista if you unlock it.' },
    ],
    ch1_forest: [
      { speaker: 'Mentor Elowen', portrait: 'mentor', text: 'Whisperwood is restless. Magic is stirring — perfect time to meet our Mage and Catapult crews.' },
    ],
    ch1_end: [
      { speaker: 'Queen Lyra', portrait: 'queen', text: 'The Shadow Host tests our borders. You\'ve held, Warden. Chapter one complete — barely panicked. I\'m proud.' },
    ],
    ch2_start: [
      { speaker: 'Scout Pip', portrait: 'scout', text: 'Frostmere ahead. Cold enough to freeze a troll\'s toes. Ice magic should help… you know, slow them down while we invent better plans.' },
    ],
    ch2_end: [
      { speaker: 'Mentor Elowen', portrait: 'mentor', text: 'Stormpeak held. Lightning and poison towers are yours now. The Host is getting serious — so are we.' },
    ],
    ch3_start: [
      { speaker: 'Queen Lyra', portrait: 'queen', text: 'Sanctum Road is holy ground. Undead and demons will regret every step. Build a Holy Shrine; your castle will thank you.' },
    ],
    ch3_end: [
      { speaker: 'Scout Pip', portrait: 'scout', text: 'Dwarves and barracks online! Soldiers on the path buy time. Cannons buy explosions. Both good.' },
    ],
    ch4_start: [
      { speaker: 'Mentor Elowen', portrait: 'mentor', text: 'Nature itself joins the fight. Root them, storm them, and if you must dabble in necrotic arts… we won\'t tell the Queen. Much.' },
    ],
    ch4_end: [
      { speaker: 'Shadow Herald', portrait: 'shadow', text: 'Clever towers, little Warden. The Host grows. Your walls will not.' },
      { speaker: 'You', portrait: 'warden', text: 'Bold words from someone who just lost a fen to a poison bush.' },
    ],
    ch5_start: [
      { speaker: 'Queen Lyra', portrait: 'queen', text: 'Dragons. Small ones. Still dragons. Use them wisely — and don\'t name them until after the war.' },
    ],
    ch5_mid: [
      { speaker: 'Mentor Elowen', portrait: 'mentor', text: 'Paladin Bastions fortify our lines. The Crystal Gates await. The Citadel\'s power is almost within reach.' },
    ],
    ch6_start: [
      { speaker: 'Narrator', portrait: 'narrator', text: 'The Crystal Citadel hums with ancient magic. One tower to rule the multi-target meta.' },
    ],
    ch6_keep: [
      { speaker: 'Scout Pip', portrait: 'scout', text: 'Broken Crown Keep is ours… mostly rubble. The Shadow Throne is next. Pack snacks. And essence. And bravery.' },
    ],
    ch6_throne: [
      { speaker: 'Shadow Herald', portrait: 'shadow', text: 'You face the heart of the Host. Fall, and the kingdoms dim forever.' },
      { speaker: 'You', portrait: 'warden', text: 'I face a job description that said "light tower maintenance." Let\'s end this.' },
      { speaker: 'Queen Lyra', portrait: 'queen', text: 'For every free hearth, Warden. Build well.' },
    ],
    ch6_victory: [
      { speaker: 'Narrator', portrait: 'narrator', text: 'The Shadow Host breaks. Towers stand. The Warden — once a beginner — is legend enough for the codex.' },
      { speaker: 'Mentor Elowen', portrait: 'mentor', text: 'You did it. Now go upgrade something in the Workshop. Permanently. You\'ve earned the min-max.' },
      { speaker: 'Queen Lyra', portrait: 'queen', text: 'The kingdoms endure. Thank you, Tower Warden. "For Dummies" no longer applies — but the title stays. Marketing.' },
    ],
    epilogue: [
      { speaker: 'Scout Pip', portrait: 'scout', text: 'Stragglers cleaned up. Peace patrol complete. Same time next invasion?' },
      { speaker: 'You', portrait: 'warden', text: 'Only if there\'s coffee in the barracks.' },
    ],
  };

  FTDD.CODEX = [
    {
      id: 'codex_ch1',
      title: 'Chapter 1: A Warden is Born',
      unlockAfter: 'l03',
      body: 'Appointed with little warning and less training, the new Tower Warden holds Greenvale, Millbrook, and Whisperwood against the first probes of the Shadow Host. Goblins, armor, and a troll later — the job description still says "light maintenance."',
    },
    {
      id: 'codex_ch2',
      title: 'Chapter 2: Frost and Fire',
      unlockAfter: 'l06',
      body: 'From Frostmere to Stormpeak, elemental towers join the arsenal. Ice slows, fire burns, lightning chains, poison weakens. The Host answers with skeletons and demons. The Warden answers with spreadsheets of upgrade costs.',
    },
    {
      id: 'codex_ch3',
      title: 'Chapter 3: Light and Steel',
      unlockAfter: 'l09',
      body: 'Holy Shrines bless the road; Elven longbows and Dwarven cannons trade notes. Barracks send living blockers onto the path. The free kingdoms remember how to hope.',
    },
    {
      id: 'codex_ch4',
      title: 'Chapter 4: Nature and Shadow',
      unlockAfter: 'l12',
      body: 'Vines root the enemy. Storms stun them. Necrotic obelisks… convert damage into gold. Morality is complicated; survival is not. The Shadow Herald takes notice.',
    },
    {
      id: 'codex_ch5',
      title: 'Chapter 5: Wings and Prisms',
      unlockAfter: 'l15',
      body: 'Dragon Roosts, Arcane Prisms, and Paladin Bastions mark the late war. Focus beams ramp up. Auras steel nearby towers. The Crystal Gates loom.',
    },
    {
      id: 'codex_ch6',
      title: 'Chapter 6: The Shadow Throne',
      unlockAfter: 'l19',
      body: 'The Crystal Citadel, the Host Vanguard, Broken Crown Keep, and the Shadow Throne. The Warden faces captains of darkness and wins — proving that good placement, gold management, and a sense of humor can save kingdoms.',
    },
    {
      id: 'codex_host',
      title: 'Lore: The Shadow Host',
      unlockAfter: 'l01',
      body: 'A rising dark force of goblins, undead, demons, and worse. Not big on diplomacy. Very big on walking along winding paths toward castles. Convenient, that.',
    },
    {
      id: 'codex_warden',
      title: 'Lore: Office of the Tower Warden',
      unlockAfter: 'l01',
      body: 'Once a ceremonial post involving ribbon-cuttings at new watchtowers. Recently upgraded to "please stop the apocalypse" with optional coffee stipend.',
    },
  ];

  FTDD.getStory = function (id) {
    return FTDD.STORY[id] || null;
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = FTDD;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
