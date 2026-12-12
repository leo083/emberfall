// state.js — one run of EMBERFALL: the keeper, the deck, the climb.
// Screens read this object; combat.js mutates the fight inside it.

import { Rng } from './rng.js';
import { STARTER_DECK, makeCard } from './cards.js';
import { generateMap } from './map.js';

export function newRun(seed) {
  const rng = new Rng(seed);
  return {
    seed,
    rng,
    screen: 'title', // title | map | combat | reward | rest | shop | event | treasure | end
    player: {
      name: 'The Lantern-Keeper',
      maxHp: 80,
      hp: 80,
      cinders: 99,
      maxFlame: 3,
    },
    deck: STARTER_DECK.map((id) => makeCard(id, false)),
    relics: [],
    floors: generateMap(rng),
    currentRoomId: null,
    pathTaken: [],
    fight: null,
    reward: null,
    shop: null,
    event: null,
    message: '',
    stats: {
      fightsWon: 0,
      elitesWon: 0,
      cardsPlayed: 0,
      damageDealt: 0,
      damageTaken: 0,
      cindersEarned: 0,
      floorsClimbed: 0,
    },
    secondLanternUsed: false,
    won: false,
    over: false,
  };
}

export function hasRelic(run, relicId) {
  return run.relics.includes(relicId);
}

export function healPlayer(run, amount) {
  const before = run.player.hp;
  run.player.hp = Math.min(run.player.maxHp, run.player.hp + amount);
  return run.player.hp - before;
}

export function gainCinders(run, amount) {
  run.player.cinders += amount;
  if (amount > 0) run.stats.cindersEarned += amount;
}

// Score shown on the run-summary screen, win or lose.
export function runScore(run) {
  const s = run.stats;
  let score = s.floorsClimbed * 40 + s.fightsWon * 60 + s.elitesWon * 150;
  score += run.deck.length * 5 + run.relics.length * 80;
  score += Math.max(0, run.player.hp) * 2;
  if (run.won) score += 1000;
  return score;
}

export function saveBestScore(score) {
  try {
    const prev = Number(localStorage.getItem('emberfall-best') || 0);
    if (score > prev) localStorage.setItem('emberfall-best', String(score));
    return Math.max(prev, score);
  } catch (err) {
    return score;
  }
}

export function bestScore() {
  try {
    return Number(localStorage.getItem('emberfall-best') || 0);
  } catch (err) {
    return 0;
  }
}
