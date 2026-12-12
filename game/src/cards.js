// cards.js — the EMBERFALL card pool.
// Every card is plain data; combat.js interprets the effect fields:
//   dmg / hits   attack damage per hit and how many hits (targeted)
//   aoe          damage to every enemy instead of one target
//   block        Ward gained        draw     cards drawn
//   flame        Flame gained       burn     Burn stacks applied
//   exposed      Exposed stacks     dim      Dim stacks applied
//   kindle       Kindle (+damage)   heal     HP restored
//   cinders      gold gained        selfBurn Burn applied to yourself
//   power        persistent effect id, resolved in combat.js
//   exhaust      card leaves the fight after use
//   retain       card stays in hand at end of turn
// The `up` field holds the upgraded (+) numbers used at rest sites.

export const RARITY = {
  starter: { label: 'Starter', color: '#9a8f7d' },
  common: { label: 'Common', color: '#b8c4c9' },
  uncommon: { label: 'Uncommon', color: '#57c7a3' },
  rare: { label: 'Rare', color: '#ffb84d' },
};

export const CARD_DEFS = {
  spark_jab: {
    name: 'Spark Jab', cost: 1, type: 'attack', rarity: 'starter', glyph: '✦',
    text: 'Deal 6 damage.', dmg: 6, up: { dmg: 9, text: 'Deal 9 damage.' },
  },
  ashen_guard: {
    name: 'Ashen Guard', cost: 1, type: 'skill', rarity: 'starter', glyph: '🛡',
    text: 'Gain 5 Ward.', block: 5, up: { block: 8, text: 'Gain 8 Ward.' },
  },
  ember_toss: {
    name: 'Ember Toss', cost: 0, type: 'attack', rarity: 'common', glyph: '•',
    text: 'Deal 3 damage. Apply 1 Burn.', dmg: 3, burn: 1,
    up: { dmg: 5, burn: 2, text: 'Deal 5 damage. Apply 2 Burn.' },
  },
  cinder_slash: {
    name: 'Cinder Slash', cost: 1, type: 'attack', rarity: 'common', glyph: '⚔',
    text: 'Deal 8 damage.', dmg: 8, up: { dmg: 11, text: 'Deal 11 damage.' },
  },
  twin_flares: {
    name: 'Twin Flares', cost: 1, type: 'attack', rarity: 'common', glyph: '✧',
    text: 'Deal 4 damage twice.', dmg: 4, hits: 2,
    up: { dmg: 6, text: 'Deal 6 damage twice.' },
  },
  soot_screen: {
    name: 'Soot Screen', cost: 1, type: 'skill', rarity: 'common', glyph: '☁',
    text: 'Gain 7 Ward. Apply 1 Dim.', block: 7, dim: 1,
    up: { block: 10, dim: 2, text: 'Gain 10 Ward. Apply 2 Dim.' },
  },
  kindle_heart: {
    name: 'Kindle Heart', cost: 1, type: 'skill', rarity: 'common', glyph: '♥',
    text: 'Gain 1 Kindle. Draw 1 card.', kindle: 1, draw: 1,
    up: { kindle: 2, text: 'Gain 2 Kindle. Draw 1 card.' },
  },
  lantern_swing: {
    name: 'Lantern Swing', cost: 2, type: 'attack', rarity: 'common', glyph: '✺',
    text: 'Deal 13 damage.', dmg: 13, up: { dmg: 18, text: 'Deal 18 damage.' },
  },
  oil_slick: {
    name: 'Oil Slick', cost: 1, type: 'skill', rarity: 'common', glyph: '◍',
    text: 'Apply 2 Exposed.', exposed: 2,
    up: { exposed: 3, text: 'Apply 3 Exposed.' },
  },
  quick_breath: {
    name: 'Quick Breath', cost: 0, type: 'skill', rarity: 'common', glyph: '≋',
    text: 'Draw 2 cards. Exhaust.', draw: 2, exhaust: true,
    up: { draw: 3, text: 'Draw 3 cards. Exhaust.' },
  },
  wick_trim: {
    name: 'Wick Trim', cost: 0, type: 'skill', rarity: 'common', glyph: '✂',
    text: 'Gain 1 Flame. Exhaust.', flame: 1, exhaust: true,
    up: { flame: 2, text: 'Gain 2 Flame. Exhaust.' },
  },
  ashfall: {
    name: 'Ashfall', cost: 1, type: 'attack', rarity: 'uncommon', glyph: '❄',
    text: 'Deal 6 damage to ALL enemies.', aoe: 6,
    up: { aoe: 9, text: 'Deal 9 damage to ALL enemies.' },
  },
  flare_burst: {
    name: 'Flare Burst', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '✹',
    text: 'Deal 10 damage to ALL enemies. Apply 1 Burn to all.',
    aoe: 10, aoeBurn: 1,
    up: { aoe: 14, aoeBurn: 2, text: 'Deal 14 damage to ALL enemies. Apply 2 Burn to all.' },
  },
  pyre_mark: {
    name: 'Pyre Mark', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '🔥',
    text: 'Apply 4 Burn.', burn: 4, up: { burn: 6, text: 'Apply 6 Burn.' },
  },
  stoke: {
    name: 'Stoke the Coals', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '♟',
    text: 'Double the Burn on an enemy.', doubleBurn: true,
    up: { cost: 0, text: 'Double the Burn on an enemy.' },
  },
  iron_lantern: {
    name: 'Iron Lantern', cost: 2, type: 'skill', rarity: 'uncommon', glyph: '⬢',
    text: 'Gain 14 Ward.', block: 14, up: { block: 19, text: 'Gain 19 Ward.' },
  },
  mirror_ward: {
    name: 'Mirror Ward', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '◇',
    text: 'Gain Ward equal to damage the target intends to deal.',
    mirrorWard: true, up: { cost: 0, text: 'Gain Ward equal to damage the target intends to deal.' },
  },
  searing_arc: {
    name: 'Searing Arc', cost: 1, type: 'attack', rarity: 'uncommon', glyph: '⌒',
    text: 'Deal 5 damage 3 times.', dmg: 5, hits: 3,
    up: { dmg: 7, text: 'Deal 7 damage 3 times.' },
  },
  blood_oil: {
    name: 'Blood Oil', cost: 0, type: 'skill', rarity: 'uncommon', glyph: '♦',
    text: 'Lose 3 HP. Gain 2 Flame. Draw 1. Exhaust.',
    selfHarm: 3, flame: 2, draw: 1, exhaust: true,
    up: { selfHarm: 2, draw: 2, text: 'Lose 2 HP. Gain 2 Flame. Draw 2. Exhaust.' },
  },
  patient_flame: {
    name: 'Patient Flame', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '☾',
    text: 'Gain 6 Ward. Retain.', block: 6, retain: true,
    up: { block: 10, text: 'Gain 10 Ward. Retain.' },
  },
  gale_bellows: {
    name: 'Gale Bellows', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '≫',
    text: 'Apply 2 Dim to ALL enemies. Draw 1.', aoeDim: 2, draw: 1,
    up: { aoeDim: 3, draw: 2, text: 'Apply 3 Dim to ALL enemies. Draw 2.' },
  },
  second_wind: {
    name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '✿',
    text: 'Heal 6 HP. Exhaust.', heal: 6, exhaust: true,
    up: { heal: 10, text: 'Heal 10 HP. Exhaust.' },
  },
  beacon_heart: {
    name: 'Beacon Heart', cost: 2, type: 'power', rarity: 'rare', glyph: '☀',
    text: 'Power: at the start of your turn, gain 1 Flame every other turn.',
    power: 'beacon_heart',
    up: { cost: 1, text: 'Power: at the start of your turn, gain 1 Flame every other turn.' },
  },
  everburn: {
    name: 'Everburn', cost: 1, type: 'power', rarity: 'rare', glyph: '∞',
    text: 'Power: whenever you apply Burn, apply 1 extra.',
    power: 'everburn',
    up: { cost: 0, text: 'Power: whenever you apply Burn, apply 1 extra.' },
  },
  keeper_oath: {
    name: "Keeper's Oath", cost: 2, type: 'power', rarity: 'rare', glyph: '⚜',
    text: 'Power: at the start of your turn, gain 4 Ward.',
    power: 'keeper_oath',
    up: { block: 6, text: 'Power: at the start of your turn, gain 6 Ward.' },
  },
  sunfall: {
    name: 'Sunfall', cost: 3, type: 'attack', rarity: 'rare', glyph: '☄',
    text: 'Deal 26 damage. Apply 3 Burn.', dmg: 26, burn: 3,
    up: { dmg: 34, burn: 4, text: 'Deal 34 damage. Apply 4 Burn.' },
  },
  glassstorm: {
    name: 'Glassstorm', cost: 2, type: 'attack', rarity: 'rare', glyph: '✵',
    text: 'Deal 7 damage to ALL enemies twice.', aoe: 7, hits: 2,
    up: { aoe: 10, text: 'Deal 10 damage to ALL enemies twice.' },
  },
  phoenix_draft: {
    name: 'Phoenix Draft', cost: 1, type: 'skill', rarity: 'rare', glyph: '🕊',
    text: 'Draw 3 cards. Gain 1 Flame. Exhaust.',
    draw: 3, flame: 1, exhaust: true,
    up: { draw: 4, text: 'Draw 4 cards. Gain 1 Flame. Exhaust.' },
  },
  toll_the_bell: {
    name: 'Toll the Bell', cost: 1, type: 'attack', rarity: 'rare', glyph: '♪',
    text: 'Deal damage equal to twice the Burn on the target.',
    dmgPerBurn: 2, up: { dmgPerBurn: 3, text: 'Deal damage equal to 3× the Burn on the target.' },
  },
  gilded_ash: {
    name: 'Gilded Ash', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '✚',
    text: 'Gain 30 Cinders. Gain 5 Ward. Exhaust.',
    cinders: 30, block: 5, exhaust: true,
    up: { cinders: 50, block: 8, text: 'Gain 50 Cinders. Gain 8 Ward. Exhaust.' },
  },
  warden_stance: {
    name: 'Warden Stance', cost: 1, type: 'skill', rarity: 'common', glyph: '♞',
    text: 'Gain 4 Ward and 1 Kindle.', block: 4, kindle: 1,
    up: { block: 7, text: 'Gain 7 Ward and 1 Kindle.' },
  },
  reckless_blaze: {
    name: 'Reckless Blaze', cost: 1, type: 'attack', rarity: 'uncommon', glyph: '⚡',
    text: 'Deal 16 damage. Take 2 Burn yourself.', dmg: 16, selfBurn: 2,
    up: { dmg: 22, text: 'Deal 22 damage. Take 2 Burn yourself.' },
  },
};

export const STARTER_DECK = [
  'spark_jab', 'spark_jab', 'spark_jab', 'spark_jab', 'spark_jab',
  'ashen_guard', 'ashen_guard', 'ashen_guard', 'ashen_guard',
  'ember_toss',
];

let uidCounter = 1;

// A card instance in a deck: definition id + upgrade flag + unique id.
export function makeCard(id, upgraded) {
  return { uid: uidCounter++, id, upgraded: !!upgraded };
}

export function cardDef(card) {
  const base = CARD_DEFS[card.id];
  if (!card.upgraded || !base.up) return base;
  return Object.assign({}, base, base.up);
}

export function cardName(card) {
  return CARD_DEFS[card.id].name + (card.upgraded ? '+' : '');
}

export function needsTarget(card) {
  const d = cardDef(card);
  return !!(d.dmg || d.burn || d.exposed || d.dim || d.doubleBurn ||
    d.mirrorWard || d.dmgPerBurn);
}

export function rewardPool() {
  return Object.keys(CARD_DEFS).filter((id) => CARD_DEFS[id].rarity !== 'starter');
}

export function rollRewardCards(rng, count, luckBonus) {
  const pool = rewardPool();
  const out = [];
  const used = new Set();
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const roll = rng.next() + (luckBonus || 0);
    const rarity = roll > 0.94 ? 'rare' : roll > 0.62 ? 'uncommon' : 'common';
    const ofRarity = pool.filter((id) => CARD_DEFS[id].rarity === rarity && !used.has(id));
    if (!ofRarity.length) continue;
    const id = rng.pick(ofRarity);
    used.add(id);
    out.push(makeCard(id, false));
  }
  return out;
}

export function cardPrice(card) {
  const rarity = CARD_DEFS[card.id].rarity;
  if (rarity === 'rare') return 150;
  if (rarity === 'uncommon') return 85;
  return 50;
}
