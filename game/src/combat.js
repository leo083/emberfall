// combat.js — the turn engine. Pure rules, no DOM: every action returns
// a list of events ({type, ...}) that render.js turns into animation,
// floating numbers and sound. That split keeps the math testable.

import { cardDef, needsTarget } from './cards.js';
import { makeEnemy, chooseIntent, encounterFor } from './enemies.js';
import { hasRelic } from './state.js';

export function startFight(run, roomKind, floor) {
  const typeIds = encounterFor(run.rng, roomKind, floor);
  const enemies = typeIds.map((id) => makeEnemy(id, run.rng, floor));
  const fight = {
    kind: roomKind,
    floor,
    enemies,
    drawPile: run.rng.shuffle(run.deck),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    flame: 0,
    ward: 0,
    kindle: 0,
    burn: 0,
    exposed: 0,
    dim: 0,
    powers: [],
    turn: 0,
    over: false,
    victory: false,
  };
  run.fight = fight;
  const events = [];
  if (hasRelic(run, 'cracked_bell')) {
    for (const e of enemies) e.burn += 2;
    events.push({ type: 'note', text: 'Cracked Bell: enemies catch fire.' });
  }
  if (hasRelic(run, 'iron_ring')) fight.ward += 8;
  if (hasRelic(run, 'hollow_crown')) {
    damagePlayer(run, fight, 5, events, true);
    events.push({ type: 'note', text: 'Hollow Crown bites.' });
  }
  for (const e of enemies) chooseIntent(e, run.rng);
  events.push(...beginPlayerTurn(run, fight));
  return events;
}

export function livingEnemies(fight) {
  return fight.enemies.filter((e) => e.hp > 0);
}

function drawCards(run, fight, count, events) {
  for (let i = 0; i < count; i++) {
    if (!fight.drawPile.length) {
      if (!fight.discardPile.length) return;
      fight.drawPile = run.rng.shuffle(fight.discardPile);
      fight.discardPile = [];
      events.push({ type: 'shuffle' });
    }
    if (fight.hand.length >= 10) return;
    fight.hand.push(fight.drawPile.pop());
  }
}

export function beginPlayerTurn(run, fight) {
  const events = [];
  fight.turn += 1;
  // Burn ticks at the start of the keeper's turn, then decays.
  if (fight.burn > 0) {
    damagePlayer(run, fight, fight.burn, events, true);
    events.push({ type: 'burnTick', who: 'player', amount: fight.burn });
    fight.burn = Math.max(0, fight.burn - 1);
    if (run.player.hp <= 0) return events;
  }
  fight.ward = fight.turn === 1 ? fight.ward : 0;
  fight.flame = run.player.maxFlame + (hasRelic(run, 'hollow_crown') ? 1 : 0);
  if (fight.turn === 1 && hasRelic(run, 'brass_wick')) fight.flame += 1;
  for (const power of fight.powers) {
    if (power.id === 'beacon_heart' && fight.turn % 2 === 0) fight.flame += 1;
    if (power.id === 'keeper_oath') fight.ward += power.amount || 4;
  }
  let draw = 5;
  if (fight.turn === 1 && hasRelic(run, 'tide_glass')) draw += 1;
  drawCards(run, fight, draw, events);
  events.push({ type: 'turnStart', turn: fight.turn });
  return events;
}

function applyBurn(run, fight, enemy, stacks, events) {
  let total = stacks;
  if (fight.powers.some((p) => p.id === 'everburn')) total += 1;
  enemy.burn += total;
  events.push({ type: 'status', target: enemy.uid, status: 'Burn', amount: total });
}

// One hit of attack damage, honouring Kindle / Dim / Exposed / Ward.
function hitEnemy(run, fight, enemy, base, events) {
  let dmg = base + fight.kindle;
  if (fight.dim > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.exposed > 0) dmg = Math.floor(dmg * 1.5);
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const through = dmg - blocked;
  enemy.hp -= through;
  run.stats.damageDealt += through;
  events.push({
    type: 'hit', target: enemy.uid, amount: through, blocked,
    killed: enemy.hp <= 0,
  });
  checkBossEnrage(enemy, events);
  return through;
}

function checkBossEnrage(enemy, events) {
  if (enemy.boss && !enemy.enraged && enemy.hp > 0 && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.kindle += 2;
    events.push({ type: 'enrage', target: enemy.uid, text: 'The Ash Regent ignites!' });
  }
}

export function damagePlayer(run, fight, amount, events, ignoreWard) {
  let dmg = amount;
  if (fight.exposed > 0 && !ignoreWard) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (!ignoreWard) {
    blocked = Math.min(fight.ward, dmg);
    fight.ward -= blocked;
    dmg -= blocked;
  }
  run.player.hp -= dmg;
  run.stats.damageTaken += dmg;
  events.push({ type: 'playerHit', amount: dmg, blocked });
  if (run.player.hp <= 0) {
    if (hasRelic(run, 'second_lantern') && !run.secondLanternUsed) {
      run.secondLanternUsed = true;
      run.player.hp = 1;
      events.push({ type: 'note', text: 'The Second Lantern flares — you endure at 1 HP!' });
    } else {
      run.player.hp = 0;
      fight.over = true;
      fight.victory = false;
      events.push({ type: 'defeat' });
    }
  }
  return dmg;
}

export function canPlay(run, fight, card) {
  return !fight.over && cardDef(card).cost <= fight.flame;
}

// Play a hand card, optionally at a target enemy uid. Returns events.
export function playCard(run, fight, cardUid, targetUid) {
  const events = [];
  const index = fight.hand.findIndex((c) => c.uid === cardUid);
  if (index < 0 || fight.over) return events;
  const card = fight.hand[index];
  const def = cardDef(card);
  if (def.cost > fight.flame) {
    events.push({ type: 'note', text: 'Not enough Flame.' });
    return events;
  }
  let target = null;
  if (needsTarget(card)) {
    target = livingEnemies(fight).find((e) => e.uid === targetUid) ||
      livingEnemies(fight)[0];
    if (!target) return events;
  }
  fight.hand.splice(index, 1);
  fight.flame -= def.cost;
  run.stats.cardsPlayed += 1;
  events.push({ type: 'playCard', cardUid, name: def.name });

  if (def.selfHarm) damagePlayer(run, fight, def.selfHarm, events, true);
  if (def.selfBurn) fight.burn += def.selfBurn;
  if (def.block) {
    fight.ward += def.block;
    events.push({ type: 'ward', amount: def.block });
  }
  if (def.mirrorWard && target && target.intent && target.intent.kind === 'attack') {
    const amount = (target.intent.dmg + target.kindle) * (target.intent.hits || 1);
    fight.ward += amount;
    events.push({ type: 'ward', amount });
  }
  if (def.kindle) fight.kindle += def.kindle;
  if (def.flame) fight.flame += def.flame;
  if (def.heal) {
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + def.heal);
    events.push({ type: 'heal', amount: def.heal });
  }
  if (def.cinders) {
    run.player.cinders += def.cinders;
    run.stats.cindersEarned += def.cinders;
    events.push({ type: 'cinders', amount: def.cinders });
  }
  if (def.power) {
    fight.powers.push({ id: def.power, amount: def.block || 4, name: def.name });
    events.push({ type: 'power', name: def.name });
  }
  if (def.dmg && target) {
    const hits = def.hits || 1;
    for (let i = 0; i < hits && target.hp > 0; i++) {
      hitEnemy(run, fight, target, def.dmg, events);
    }
  }
  if (def.dmgPerBurn && target) {
    hitEnemy(run, fight, target, target.burn * def.dmgPerBurn, events);
  }
  if (def.aoe) {
    const hits = def.hits || 1;
    for (let i = 0; i < hits; i++) {
      for (const enemy of livingEnemies(fight)) {
        hitEnemy(run, fight, enemy, def.aoe, events);
      }
    }
  }
  if (target && target.hp > 0) {
    if (def.burn) applyBurn(run, fight, target, def.burn, events);
    if (def.exposed) {
      target.exposed += def.exposed;
      events.push({ type: 'status', target: target.uid, status: 'Exposed', amount: def.exposed });
    }
    if (def.dim) {
      target.dim += def.dim;
      events.push({ type: 'status', target: target.uid, status: 'Dim', amount: def.dim });
    }
    if (def.doubleBurn && target.burn > 0) {
      target.burn *= 2;
      events.push({ type: 'status', target: target.uid, status: 'Burn', amount: target.burn });
    }
  }
  if (def.aoeBurn) {
    for (const enemy of livingEnemies(fight)) applyBurn(run, fight, enemy, def.aoeBurn, events);
  }
  if (def.aoeDim) {
    for (const enemy of livingEnemies(fight)) enemy.dim += def.aoeDim;
  }
  if (def.draw) drawCards(run, fight, def.draw, events);

  if (def.exhaust || def.power) fight.exhaustPile.push(card);
  else fight.discardPile.push(card);

  if (!livingEnemies(fight).length && !fight.over) {
    fight.over = true;
    fight.victory = true;
    events.push({ type: 'victory' });
  }
  return events;
}

// End the keeper's turn: discard (except Retain), enemies act on their
// telegraphed intents, Burn ticks on enemies, new intents are chosen.
export function endTurn(run, fight) {
  const events = [];
  if (fight.over) return events;
  const kept = [];
  for (const card of fight.hand) {
    if (cardDef(card).retain) kept.push(card);
    else fight.discardPile.push(card);
  }
  fight.hand = kept;

  for (const enemy of livingEnemies(fight)) {
    const move = enemy.intent;
    if (!move) continue;
    events.push({ type: 'enemyAct', target: enemy.uid, label: move.label });
    if (move.kind === 'attack') {
      const hits = move.hits || 1;
      for (let i = 0; i < hits; i++) {
        let dmg = move.dmg + enemy.kindle;
        if (enemy.dim > 0) dmg = Math.floor(dmg * 0.75);
        damagePlayer(run, fight, Math.max(0, dmg), events, false);
        if (fight.over) return events;
      }
      if (move.burn) fight.burn += move.burn;
      if (move.exposed) fight.exposed += move.exposed;
    } else if (move.kind === 'defend') {
      enemy.block += move.block || 0;
      if (move.kindle) enemy.kindle += move.kindle;
      if (move.heal) enemy.hp = Math.min(enemy.maxHp, enemy.hp + move.heal);
    } else if (move.kind === 'buff') {
      enemy.kindle += move.kindle || 0;
    } else if (move.kind === 'buffAll') {
      for (const ally of livingEnemies(fight)) ally.kindle += move.kindle || 0;
    } else if (move.kind === 'debuff') {
      if (move.dim) fight.dim += move.dim;
      if (move.exposed) fight.exposed += move.exposed;
    } else if (move.kind === 'summon') {
      if (livingEnemies(fight).length < 4) {
        const summoned = makeEnemy(move.summon, run.rng, fight.floor);
        chooseIntent(summoned, run.rng);
        fight.enemies.push(summoned);
        events.push({ type: 'summon', target: summoned.uid, name: summoned.name });
      }
    }
  }

  // Enemy Burn ticks after they act.
  const burnBonus = hasRelic(run, 'oil_flask') ? 1 : 0;
  for (const enemy of livingEnemies(fight)) {
    if (enemy.burn > 0) {
      const amount = enemy.burn + burnBonus;
      enemy.hp -= amount;
      run.stats.damageDealt += amount;
      events.push({ type: 'burnTick', who: enemy.uid, amount, killed: enemy.hp <= 0 });
      enemy.burn = Math.max(0, enemy.burn - 1);
      checkBossEnrage(enemy, events);
    }
    enemy.block = 0;
    if (enemy.exposed > 0) enemy.exposed -= 1;
    if (enemy.dim > 0) enemy.dim -= 1;
  }
  if (fight.exposed > 0) fight.exposed -= 1;
  if (fight.dim > 0) fight.dim -= 1;

  if (!livingEnemies(fight).length) {
    fight.over = true;
    fight.victory = true;
    events.push({ type: 'victory' });
    return events;
  }
  for (const enemy of livingEnemies(fight)) chooseIntent(enemy, run.rng);
  events.push(...beginPlayerTurn(run, fight));
  return events;
}

// Cinders paid out when a fight is won.
export function fightRewardCinders(run, fight) {
  if (fight.kind === 'boss') return 0;
  if (fight.kind === 'elite') return run.rng.range(65, 85);
  return run.rng.range(18, 32);
}
