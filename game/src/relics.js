// relics.js — Keepsakes: passive treasures that bend a run's rules,
// plus the text events found in quiet rooms of the spire.

export const RELIC_DEFS = {
  brass_wick: {
    name: 'Brass Wick', glyph: '🕯', price: 140,
    text: 'Start each fight with 1 extra Flame on turn 1.',
  },
  ember_pouch: {
    name: 'Ember Pouch', glyph: '👝', price: 120,
    text: 'Gain 25 Cinders after every fight.',
  },
  cracked_bell: {
    name: 'Cracked Bell', glyph: '🔔', price: 150,
    text: 'Enemies start each fight with 2 Burn.',
  },
  tide_glass: {
    name: 'Tide Glass', glyph: '🔮', price: 130,
    text: 'Draw 1 extra card on turn 1 of each fight.',
  },
  keeper_boots: {
    name: "Keeper's Boots", glyph: '🥾', price: 110,
    text: 'Heal 4 HP after every fight.',
  },
  oil_flask: {
    name: 'Oil Flask', glyph: '🧴', price: 160,
    text: 'Your Burn deals 1 extra damage each tick.',
  },
  iron_ring: {
    name: 'Iron Ring', glyph: '💍', price: 170,
    text: 'Start each fight with 8 Ward.',
  },
  moth_charm: {
    name: 'Moth Charm', glyph: '🦋', price: 145,
    text: 'Card rewards are luckier (more Uncommon and Rare).',
  },
  hollow_crown: {
    name: 'Hollow Crown', glyph: '👑', price: 220,
    text: 'Gain 1 max Flame. Take 5 damage at the start of each fight.',
  },
  second_lantern: {
    name: 'Second Lantern', glyph: '🏮', price: 200,
    text: 'Once per run, survive lethal damage at 1 HP.',
  },
};

export function rollRelic(rng, ownedIds) {
  const pool = Object.keys(RELIC_DEFS).filter((id) => !ownedIds.includes(id));
  if (!pool.length) return null;
  return rng.pick(pool);
}

export const EVENTS = [
  {
    id: 'shrine',
    title: 'The Cold Shrine',
    glyph: '⛩',
    body: 'A shrine of fused glass. A keeper before you left a note: ' +
      '"It takes warmth. It gives back more." The bowl is empty and waiting.',
    choices: [
      { label: 'Offer 8 HP — gain a random Keepsake', effect: 'hpForRelic' },
      { label: 'Pray quietly — heal 12 HP', effect: 'heal12' },
      { label: 'Leave it cold', effect: 'leave' },
    ],
  },
  {
    id: 'gambler',
    title: 'The Cinder Gambler',
    glyph: '🎲',
    body: 'A soot-faced figure rolls two dice of black glass. ' +
      '"Double or nothing, keeper. The spire loves a wager."',
    choices: [
      { label: 'Wager 50 Cinders', effect: 'gamble50' },
      { label: 'Wager 100 Cinders', effect: 'gamble100' },
      { label: 'Keep your cinders', effect: 'leave' },
    ],
  },
  {
    id: 'forge',
    title: 'The Drowned Forge',
    glyph: '⚒',
    body: 'The forge still breathes under a skin of water. One good ' +
      'strike could reforge a card — or you could melt a card down for good.',
    choices: [
      { label: 'Reforge — upgrade a random card', effect: 'upgradeRandom' },
      { label: 'Melt down — remove a random card', effect: 'removeRandom' },
      { label: 'Warm your hands — heal 8 HP', effect: 'heal8' },
    ],
  },
  {
    id: 'moth',
    title: 'The Lantern Moth',
    glyph: '🦋',
    body: 'A moth the size of a cat circles your lantern, dusting gold ' +
      'from its wings. It seems to be asking for a card to eat.',
    choices: [
      { label: 'Feed it a card — remove a random card, gain 60 Cinders', effect: 'feedMoth' },
      { label: 'Follow it — gain a random Keepsake, take 6 damage', effect: 'followMoth' },
      { label: 'Shoo it gently', effect: 'leave' },
    ],
  },
];
