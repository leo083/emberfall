// enemies.js — the ash-born of the spire and how they telegraph intent.
// Each enemy type carries a move table; combat.js asks chooseIntent()
// for the next move so the player always sees what is coming.

export const ENEMY_DEFS = {
  soot_imp: {
    name: 'Soot Imp', hp: [24, 30], shape: 'imp', hue: '#e2703a',
    blurb: 'A giggling knot of cinders.',
    moves: [
      { kind: 'attack', dmg: 6, weight: 3, label: 'Scratch' },
      { kind: 'attack', dmg: 3, hits: 2, weight: 2, label: 'Double Scratch' },
      { kind: 'debuff', dim: 1, weight: 1, label: 'Smoke Puff' },
    ],
  },
  ash_hound: {
    name: 'Ash Hound', hp: [30, 38], shape: 'hound', hue: '#c94f30',
    blurb: 'It hunts by the smell of warm light.',
    moves: [
      { kind: 'attack', dmg: 8, weight: 3, label: 'Lunge' },
      { kind: 'buff', kindle: 2, weight: 1, label: 'Stoke' },
      { kind: 'attack', dmg: 5, hits: 2, weight: 2, label: 'Snap Snap' },
    ],
  },
  drowned_acolyte: {
    name: 'Drowned Acolyte', hp: [34, 42], shape: 'acolyte', hue: '#4f8f9e',
    blurb: 'Still chanting the tide liturgy.',
    moves: [
      { kind: 'attack', dmg: 7, weight: 2, label: 'Brine Lash' },
      { kind: 'debuff', exposed: 2, weight: 2, label: 'Salt Curse' },
      { kind: 'defend', block: 10, weight: 1, label: 'Tide Veil' },
      { kind: 'buffAll', kindle: 1, weight: 1, label: 'Choir of Ash' },
    ],
  },
  kiln_brute: {
    name: 'Kiln Brute', hp: [46, 56], shape: 'brute', hue: '#a03d2a',
    blurb: 'A walking furnace with opinions.',
    moves: [
      { kind: 'attack', dmg: 14, weight: 3, label: 'Kiln Slam' },
      { kind: 'defend', block: 12, weight: 1, label: 'Firebrick' },
      { kind: 'attack', dmg: 9, burn: 2, weight: 2, label: 'Spew Coals' },
    ],
  },
  glass_wasp: {
    name: 'Glass Wasp', hp: [20, 26], shape: 'wasp', hue: '#d9a441',
    blurb: 'Wings like broken windows.',
    moves: [
      { kind: 'attack', dmg: 4, hits: 3, weight: 3, label: 'Shard Stings' },
      { kind: 'debuff', dim: 2, weight: 1, label: 'Dazzle' },
    ],
  },
  mirror_saint: {
    name: 'Mirror Saint', hp: [44, 54], shape: 'saint', hue: '#8fb7c9',
    blurb: 'Your reflection, older and angrier.',
    moves: [
      { kind: 'defend', block: 14, weight: 2, label: 'Silver Veil' },
      { kind: 'attack', dmg: 11, weight: 3, label: 'Reflected Blow' },
      { kind: 'debuff', exposed: 1, dim: 1, weight: 1, label: 'Cracked Gaze' },
    ],
  },
  cinder_twins: {
    name: 'Cinder Twin', hp: [26, 32], shape: 'imp', hue: '#e2703a',
    blurb: 'One is never without the other.',
    moves: [
      { kind: 'attack', dmg: 6, weight: 3, label: 'Twin Jab' },
      { kind: 'buffAll', kindle: 1, weight: 1, label: 'Fan the Flames' },
    ],
  },
  bell_wraith: {
    name: 'Bell Wraith', hp: [40, 48], shape: 'wraith', hue: '#7d6fb8',
    blurb: 'It rings for keepers who failed.',
    moves: [
      { kind: 'attack', dmg: 9, weight: 2, label: 'Toll' },
      { kind: 'debuff', dim: 2, weight: 2, label: 'Muffled Peal' },
      { kind: 'attack', dmg: 6, hits: 2, weight: 2, label: 'Double Toll' },
    ],
  },
  // Elites
  furnace_knight: {
    name: 'Furnace Knight', hp: [84, 96], shape: 'knight', hue: '#ff7a33',
    elite: true, blurb: 'Sworn to keep the beacon dark.',
    moves: [
      { kind: 'attack', dmg: 16, weight: 3, label: 'Brandish' },
      { kind: 'defend', block: 18, kindle: 1, weight: 1, label: 'Temper' },
      { kind: 'attack', dmg: 8, hits: 3, weight: 2, label: 'Ember Flurry' },
    ],
  },
  tide_mother: {
    name: 'Tide Mother', hp: [78, 90], shape: 'mother', hue: '#3f7d8c',
    elite: true, blurb: 'The flood learned to wear a crown.',
    moves: [
      { kind: 'attack', dmg: 12, exposed: 1, weight: 2, label: 'Undertow' },
      { kind: 'summon', summon: 'soot_imp', weight: 1, label: 'Call the Drowned' },
      { kind: 'defend', block: 16, heal: 8, weight: 1, label: 'Deep Breath' },
      { kind: 'attack', dmg: 18, weight: 2, label: 'Crushing Wave' },
    ],
  },
  // Boss
  ash_regent: {
    name: 'The Ash Regent', hp: [152, 152], shape: 'regent', hue: '#ffb84d',
    boss: true, blurb: 'It sits the cold throne and counts dead lanterns.',
    moves: [
      { kind: 'attack', dmg: 15, weight: 3, label: 'Decree of Ash' },
      { kind: 'debuff', dim: 2, exposed: 1, weight: 1, label: 'Snuff' },
      { kind: 'defend', block: 20, kindle: 2, weight: 1, label: 'Crown of Coals' },
      { kind: 'attack', dmg: 9, hits: 3, weight: 2, label: 'Three Verdicts' },
    ],
    enragedMoves: [
      { kind: 'attack', dmg: 19, weight: 3, label: 'Final Decree' },
      { kind: 'attack', dmg: 11, hits: 3, weight: 2, label: 'Ashen Verdicts' },
      { kind: 'buff', kindle: 3, weight: 1, label: 'Throne Ignites' },
    ],
  },
};

let enemyUid = 1;

export function makeEnemy(typeId, rng, floorScale) {
  const def = ENEMY_DEFS[typeId];
  const scale = def.boss ? 1 : 1 + (floorScale || 0) * 0.025;
  const hp = Math.round(rng.range(def.hp[0], def.hp[1]) * scale);
  return {
    uid: enemyUid++,
    typeId,
    name: def.name,
    shape: def.shape,
    hue: def.hue,
    blurb: def.blurb,
    elite: !!def.elite,
    boss: !!def.boss,
    maxHp: hp,
    hp,
    block: 0,
    burn: 0,
    exposed: 0,
    dim: 0,
    kindle: 0,
    intent: null,
    enraged: false,
    lastMoveKind: null,
  };
}

// Pick the next telegraphed move. Avoids repeating a pure buff/defend
// twice in a row so fights keep moving.
export function chooseIntent(enemy, rng) {
  const def = ENEMY_DEFS[enemy.typeId];
  const table = enemy.enraged && def.enragedMoves ? def.enragedMoves : def.moves;
  const entries = table.map((move) => {
    let weight = move.weight;
    if (move.kind === enemy.lastMoveKind && move.kind !== 'attack') weight *= 0.25;
    return { item: move, weight };
  });
  const move = rng.weighted(entries);
  enemy.intent = move;
  enemy.lastMoveKind = move.kind;
  return move;
}

export function intentText(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  const bonus = enemy.kindle || 0;
  if (m.kind === 'attack') {
    const per = Math.max(0, m.dmg + bonus);
    return m.hits && m.hits > 1 ? per + '×' + m.hits : String(per);
  }
  if (m.kind === 'defend') return '🛡' + (m.block || 0);
  if (m.kind === 'buff' || m.kind === 'buffAll') return '▲';
  if (m.kind === 'debuff') return '▼';
  if (m.kind === 'summon') return '✚';
  return '?';
}

export function intentIcon(enemy) {
  const m = enemy.intent;
  if (!m) return '…';
  if (m.kind === 'attack') return '⚔';
  if (m.kind === 'defend') return '🛡';
  if (m.kind === 'buff' || m.kind === 'buffAll') return '🔥';
  if (m.kind === 'debuff') return '☁';
  if (m.kind === 'summon') return '✚';
  return '?';
}

// Encounter tables by depth band. Each entry is a list of enemy type ids.
export const ENCOUNTERS = {
  early: [
    ['soot_imp'],
    ['soot_imp', 'soot_imp'],
    ['ash_hound'],
    ['glass_wasp', 'soot_imp'],
    ['drowned_acolyte'],
  ],
  mid: [
    ['ash_hound', 'soot_imp'],
    ['kiln_brute'],
    ['cinder_twins', 'cinder_twins'],
    ['bell_wraith'],
    ['mirror_saint'],
    ['glass_wasp', 'glass_wasp', 'soot_imp'],
    ['drowned_acolyte', 'ash_hound'],
  ],
  late: [
    ['kiln_brute', 'soot_imp'],
    ['mirror_saint', 'bell_wraith'],
    ['ash_hound', 'ash_hound'],
    ['kiln_brute', 'drowned_acolyte'],
    ['bell_wraith', 'glass_wasp', 'glass_wasp'],
  ],
  elite: [['furnace_knight'], ['tide_mother']],
  boss: [['ash_regent']],
};

export function encounterFor(rng, kind, floor) {
  if (kind === 'boss') return ENCOUNTERS.boss[0].slice();
  if (kind === 'elite') return rng.pick(ENCOUNTERS.elite).slice();
  const band = floor <= 4 ? 'early' : floor <= 9 ? 'mid' : 'late';
  return rng.pick(ENCOUNTERS[band]).slice();
}
