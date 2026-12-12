// main.js — boot, screen routing and input for EMBERFALL.
// Holds the current run, translates clicks/keys into engine calls,
// and plays back combat events as animation and sound.

import { newRun, healPlayer, gainCinders, hasRelic, saveBestScore, runScore } from './state.js';
import { rollRewardCards, cardPrice, needsTarget as cardNeedsTarget } from './cards.js';
import { RELIC_DEFS, EVENTS, rollRelic } from './relics.js';
import { roomById, reachableRooms } from './map.js';
import {
  startFight, playCard, endTurn, fightRewardCinders, livingEnemies,
} from './combat.js';
import {
  titleScreen, mapScreen, combatScreen, rewardScreen, restScreen,
  shopScreen, eventScreen, treasureScreen, endScreen, helpOverlay,
  deckOverlay,
} from './render.js';
import { startEmberField, resizeEmberField, floatText, shakeScreen, flashElement, burst } from './fx.js';
import { sfx, startDrone, setMuted, isMuted } from './audio.js';
import { dailySeed, randomSeed } from './rng.js';

let run = newRun(randomSeed());
const ui = { selectedUid: null, overlay: null, restMode: null, shopMode: null, busy: false };

const app = () => document.getElementById('app');

function render() {
  let html = '';
  if (run.screen === 'title') html = titleScreen(run);
  else if (run.screen === 'map') html = mapScreen(run, false);
  else if (run.screen === 'combat') html = combatScreen(run, ui);
  else if (run.screen === 'reward') html = rewardScreen(run);
  else if (run.screen === 'rest') html = restScreen(run, ui);
  else if (run.screen === 'shop') html = shopScreen(run, ui);
  else if (run.screen === 'event') html = eventScreen(run);
  else if (run.screen === 'treasure') html = treasureScreen(run);
  else if (run.screen === 'end') html = endScreen(run);
  if (ui.overlay === 'help') html += helpOverlay();
  if (ui.overlay === 'deck') html += deckOverlay(run);
  if (ui.overlay === 'map') html += '<div class="overlay map-overlay">' +
    mapScreen(run, true) + '</div>';
  app().innerHTML = html;
  const muteBtn = document.getElementById('mute-btn');
  if (muteBtn) muteBtn.textContent = 'Sound: ' + (isMuted() ? 'off' : 'on');
}

function toast(text) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 350); }, 2400);
}

function enemyEl(uid) {
  return document.querySelector('[data-enemy="' + uid + '"]');
}

// Play back engine events: numbers, flashes, shakes, sounds.
function presentEvents(events) {
  for (const ev of events) {
    if (ev.type === 'hit') {
      const el = enemyEl(ev.target);
      if (ev.amount > 0) floatText(el, '-' + ev.amount, ev.amount >= 14 ? 'float-big' : 'float-dmg');
      if (ev.blocked > 0) floatText(el, '🛡' + ev.blocked, 'float-block');
      flashElement(el, 'hit-flash');
      if (el) {
        const r = el.getBoundingClientRect();
        burst(r.left + r.width / 2, r.top + r.height / 2, '#ffb254', ev.killed ? 26 : 10);
      }
      if (ev.amount >= 14) { shakeScreen(7); sfx.bigHit(); } else sfx.hit();
      if (ev.killed) sfx.death();
    } else if (ev.type === 'playerHit') {
      const el = document.getElementById('keeper');
      if (ev.amount > 0) {
        floatText(el, '-' + ev.amount, 'float-player');
        flashElement(el, 'hit-flash');
        if (ev.amount >= 12) shakeScreen(8);
        sfx.hit();
      } else if (ev.blocked > 0) {
        floatText(el, '🛡 blocked', 'float-block');
        sfx.block();
      }
    } else if (ev.type === 'burnTick') {
      const el = ev.who === 'player' ? document.getElementById('keeper') : enemyEl(ev.who);
      floatText(el, '🔥 -' + ev.amount, 'float-burn');
      sfx.burn();
      if (ev.killed) sfx.death();
    } else if (ev.type === 'ward') {
      floatText(document.getElementById('keeper'), '🛡 +' + ev.amount, 'float-ward');
      sfx.ward();
    } else if (ev.type === 'heal') {
      floatText(document.getElementById('keeper'), '♥ +' + ev.amount, 'float-heal');
      sfx.heal();
    } else if (ev.type === 'cinders') {
      toast('+' + ev.amount + ' ◆ cinders');
      sfx.coin();
    } else if (ev.type === 'status') {
      floatText(enemyEl(ev.target), ev.status + ' ' + ev.amount, 'float-status');
    } else if (ev.type === 'enemyAct') {
      flashElement(enemyEl(ev.target), 'lunge');
    } else if (ev.type === 'enrage') {
      toast(ev.text);
      shakeScreen(9);
      sfx.bigHit();
    } else if (ev.type === 'note') {
      toast(ev.text);
    } else if (ev.type === 'power') {
      toast('Power: ' + ev.name);
      sfx.ward();
    } else if (ev.type === 'summon') {
      toast(ev.name + ' rises from the ash!');
    }
  }
}

function beginRun(seed) {
  run = newRun(seed);
  ui.selectedUid = null;
  ui.overlay = null;
  ui.restMode = null;
  ui.shopMode = null;
  run.screen = 'map';
  startDrone();
  render();
  toast('Seed ' + seed + ' — choose your first room.');
}

function enterRoom(roomId) {
  const reachable = reachableRooms(run.floors, run.currentRoomId);
  const room = reachable.find((r) => r.id === roomId);
  if (!room) return;
  run.currentRoomId = room.id;
  room.visited = true;
  run.pathTaken.push(room.id);
  run.stats.floorsClimbed = Math.max(run.stats.floorsClimbed, room.floor);
  run.message = '';
  sfx.click();

  if (room.kind === 'battle' || room.kind === 'elite' || room.kind === 'boss') {
    const events = startFight(run, room.kind, room.floor);
    run.screen = 'combat';
    render();
    presentEvents(events);
    if (room.kind === 'boss') toast('The Ash Regent rises from the cold throne.');
    if (room.kind === 'elite') toast('An elite guards this floor!');
  } else if (room.kind === 'rest') {
    ui.restMode = null;
    run.screen = 'rest';
    render();
  } else if (room.kind === 'shop') {
    ui.shopMode = null;
    const luck = hasRelic(run, 'moth_charm') ? 0.08 : 0;
    const cards = rollRewardCards(run.rng, 5, luck).map((card) => ({
      card, price: cardPrice(card), sold: false,
    }));
    const relicId = rollRelic(run.rng, run.relics);
    run.shop = {
      cards,
      relic: relicId ? { id: relicId, price: RELIC_DEFS[relicId].price, sold: false } : null,
      removePrice: 75,
      removed: false,
    };
    run.screen = 'shop';
    render();
  } else if (room.kind === 'event') {
    run.event = run.rng.pick(EVENTS);
    run.screen = 'event';
    render();
  } else if (room.kind === 'treasure') {
    const relicId = rollRelic(run.rng, run.relics);
    const cinders = run.rng.range(30, 55);
    if (relicId) run.relics.push(relicId);
    gainCinders(run, cinders);
    run.reward = { cards: [], cinders, relic: relicId };
    run.screen = 'treasure';
    render();
    sfx.coin();
  }
}

function afterRoom() {
  ui.restMode = null;
  ui.shopMode = null;
  run.screen = 'map';
  render();
}

function finishFightIfOver() {
  const fight = run.fight;
  if (!fight || !fight.over) return false;
  if (!fight.victory) {
    run.over = true;
    run.won = false;
    saveBestScore(runScore(run));
    sfx.defeat();
    setTimeout(() => { run.screen = 'end'; render(); }, 900);
    return true;
  }
  run.stats.fightsWon += 1;
  if (fight.kind === 'elite') run.stats.elitesWon += 1;
  // The lantern's warmth knits small wounds after every won fight.
  healPlayer(run, 5);
  if (hasRelic(run, 'keeper_boots')) healPlayer(run, 4);
  if (fight.kind === 'boss') {
    run.over = true;
    run.won = true;
    saveBestScore(runScore(run));
    sfx.victory();
    setTimeout(() => { run.screen = 'end'; render(); }, 1000);
    return true;
  }
  let cinders = fightRewardCinders(run, fight);
  if (hasRelic(run, 'ember_pouch')) cinders += 25;
  gainCinders(run, cinders);
  const luck = hasRelic(run, 'moth_charm') ? 0.08 : 0;
  let relicId = null;
  if (fight.kind === 'elite') {
    relicId = rollRelic(run.rng, run.relics);
    if (relicId) run.relics.push(relicId);
  }
  run.reward = { cards: rollRewardCards(run.rng, 3, luck), cinders, relic: relicId };
  sfx.victory();
  setTimeout(() => { run.screen = 'reward'; render(); }, 850);
  return true;
}

function tryPlayCard(cardUid, targetUid) {
  const fight = run.fight;
  if (!fight || ui.busy) return;
  const card = fight.hand.find((c) => c.uid === cardUid);
  if (!card) return;
  sfx.playCard();
  const events = playCard(run, fight, cardUid, targetUid);
  ui.selectedUid = null;
  render();
  presentEvents(events);
  finishFightIfOver();
}

function onCardClicked(cardUid) {
  const fight = run.fight;
  if (!fight || ui.busy) return;
  const card = fight.hand.find((c) => c.uid === cardUid);
  if (!card) return;
  // Imported lazily through a static re-export below to keep the
  // click logic in one place.
  if (cardNeedsTarget(card) && livingEnemies(fight).length > 1) {
    ui.selectedUid = ui.selectedUid === cardUid ? null : cardUid;
    sfx.click();
    render();
    return;
  }
  const target = livingEnemies(fight)[0];
  tryPlayCard(cardUid, target ? target.uid : null);
}

function doEndTurn() {
  const fight = run.fight;
  if (!fight || fight.over || ui.busy) return;
  ui.selectedUid = null;
  ui.busy = true;
  sfx.turn();
  const events = endTurn(run, fight);
  render();
  presentEvents(events);
  ui.busy = false;
  if (!finishFightIfOver()) render();
}

function resolveEventChoice(index) {
  const choice = run.event.choices[index];
  const effect = choice.effect;
  let message = '';
  const randomDeckIndex = () => Math.floor(run.rng.next() * run.deck.length);
  if (effect === 'leave') {
    afterRoom();
    return;
  } else if (effect === 'heal12') {
    message = 'Warmth returns. Healed ' + healPlayer(run, 12) + ' HP.';
  } else if (effect === 'heal8') {
    message = 'Your hands stop shaking. Healed ' + healPlayer(run, 8) + ' HP.';
  } else if (effect === 'hpForRelic') {
    run.player.hp = Math.max(1, run.player.hp - 8);
    const relicId = rollRelic(run.rng, run.relics);
    if (relicId) {
      run.relics.push(relicId);
      message = 'The bowl drinks deep. You gain ' + RELIC_DEFS[relicId].name + '.';
    } else message = 'The bowl drinks, but gives only cinders. +60 ◆';
    if (!relicId) gainCinders(run, 60);
  } else if (effect === 'gamble50' || effect === 'gamble100') {
    const stake = effect === 'gamble50' ? 50 : 100;
    if (run.player.cinders < stake) {
      message = 'The gambler laughs at your empty purse.';
    } else if (run.rng.chance(0.5)) {
      gainCinders(run, stake);
      message = 'Black glass smiles on you. +' + stake + ' ◆';
      sfx.coin();
    } else {
      run.player.cinders -= stake;
      message = 'The dice come up ash. -' + stake + ' ◆';
    }
  } else if (effect === 'upgradeRandom') {
    const upgradable = run.deck.filter((c) => !c.upgraded);
    if (upgradable.length) {
      const card = run.rng.pick(upgradable);
      card.upgraded = true;
      message = 'The forge sings. A card is reforged (+).';
    } else message = 'Every card already gleams.';
  } else if (effect === 'removeRandom') {
    if (run.deck.length > 5) {
      run.deck.splice(randomDeckIndex(), 1);
      message = 'A card melts into the water. Your deck is leaner.';
    } else message = 'Your deck is too lean to melt.';
  } else if (effect === 'feedMoth') {
    if (run.deck.length > 5) {
      run.deck.splice(randomDeckIndex(), 1);
      gainCinders(run, 60);
      message = 'The moth eats well and dusts you with gold. +60 ◆';
      sfx.coin();
    } else message = 'The moth finds nothing it wants.';
  } else if (effect === 'followMoth') {
    run.player.hp = Math.max(1, run.player.hp - 6);
    const relicId = rollRelic(run.rng, run.relics);
    if (relicId) {
      run.relics.push(relicId);
      message = 'It leads you through broken glass to ' + RELIC_DEFS[relicId].name + '.';
    } else {
      gainCinders(run, 70);
      message = 'It leads you to a cache of cinders. +70 ◆';
    }
  }
  run.message = message;
  run.event = Object.assign({}, run.event, {
    choices: [{ label: 'Climb on', effect: 'leave' }],
  });
  render();
}

const actions = {
  'new-run': () => {
    const input = document.getElementById('seed-input');
    const seed = input && input.value ? Number(input.value) : randomSeed();
    beginRun(seed);
  },
  'daily-run': () => beginRun(dailySeed()),
  'same-seed': () => beginRun(run.seed),
  'help': () => { ui.overlay = 'help'; render(); },
  'deck': () => { ui.overlay = 'deck'; render(); },
  'map-view': () => {
    if (run.screen !== 'title') { ui.overlay = 'map'; render(); }
  },
  'close-overlay': () => { ui.overlay = null; render(); },
  'mute': () => { setMuted(!isMuted()); render(); },
  'enter-room': (el) => enterRoom(Number(el.dataset.room)),
  'play-card': (el) => onCardClicked(Number(el.dataset.uid)),
  'target-enemy': (el) => {
    if (ui.selectedUid !== null) tryPlayCard(ui.selectedUid, Number(el.dataset.enemy));
  },
  'end-turn': () => doEndTurn(),
  'take-card': (el) => {
    const card = run.reward.cards.find((c) => c.uid === Number(el.dataset.uid));
    if (card) {
      run.deck.push(card);
      toast('Added to your deck.');
      sfx.click();
    }
    afterRoom();
  },
  'skip-card': () => afterRoom(),
  'leave-room': () => afterRoom(),
  'rest-heal': () => {
    const healed = healPlayer(run, Math.floor(run.player.maxHp * 0.3));
    toast('You rest. Healed ' + healed + ' HP.');
    sfx.heal();
    afterRoom();
  },
  'rest-upgrade': () => { ui.restMode = 'upgrade'; render(); },
  'rest-back': () => { ui.restMode = null; render(); },
  'upgrade-card': (el) => {
    const card = run.deck.find((c) => c.uid === Number(el.dataset.uid));
    if (card) {
      card.upgraded = true;
      toast('Reforged!');
      sfx.ward();
    }
    afterRoom();
  },
  'buy-card': (el) => {
    const item = run.shop.cards.find((i) => i.card.uid === Number(el.dataset.uid));
    if (!item || item.sold) return;
    if (run.player.cinders < item.price) { toast('Not enough cinders.'); return; }
    run.player.cinders -= item.price;
    item.sold = true;
    run.deck.push(item.card);
    sfx.coin();
    render();
  },
  'buy-relic': () => {
    const item = run.shop.relic;
    if (!item || item.sold) return;
    if (run.player.cinders < item.price) { toast('Not enough cinders.'); return; }
    run.player.cinders -= item.price;
    item.sold = true;
    run.relics.push(item.id);
    toast('Keepsake: ' + RELIC_DEFS[item.id].name);
    sfx.coin();
    render();
  },
  'shop-remove': () => { ui.shopMode = 'remove'; render(); },
  'shop-back': () => { ui.shopMode = null; render(); },
  'remove-card': (el) => {
    if (run.player.cinders < run.shop.removePrice) { toast('Not enough cinders.'); return; }
    const index = run.deck.findIndex((c) => c.uid === Number(el.dataset.uid));
    if (index < 0) return;
    run.player.cinders -= run.shop.removePrice;
    run.deck.splice(index, 1);
    run.shop.removed = true;
    ui.shopMode = null;
    toast('Card removed from your deck.');
    render();
  },
  'event-choice': (el) => resolveEventChoice(Number(el.dataset.index)),
};

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const handler = actions[el.dataset.action];
  if (handler) handler(el, event);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    ui.selectedUid = null;
    ui.overlay = null;
    render();
    return;
  }
  if (ui.overlay) return;
  if (run.screen === 'combat') {
    if (event.key >= '1' && event.key <= '9') {
      const card = run.fight.hand[Number(event.key) - 1];
      if (card) onCardClicked(card.uid);
    } else if (event.key === 'e' || event.key === 'E' || event.key === ' ') {
      event.preventDefault();
      doEndTurn();
    }
  }
  if (event.key === 'm' || event.key === 'M') {
    if (run.screen !== 'title' && run.screen !== 'map') {
      ui.overlay = 'map';
      render();
    }
  }
});

window.addEventListener('resize', resizeEmberField);

// Screenshot staging: ?shot=cover|map|reward|boss builds a real,
// seeded mid-run state so captures show the game at its best.
// Normal play never passes this parameter.
function stageShot(name) {
  beginRun(20261213);
  const first = reachableRooms(run.floors, null)[0];
  run.currentRoomId = first.id;
  first.visited = true;
  run.pathTaken.push(first.id);
  run.stats.floorsClimbed = 6;
  run.player.hp = 54;
  run.player.cinders = 187;
  run.relics = ['cracked_bell', 'tide_glass', 'ember_pouch'];
  if (name === 'map') {
    // Mark a believable path up the spire.
    let room = first;
    for (let i = 0; i < 5 && room.next.length; i++) {
      room = roomById(run.floors, room.next[0]);
      room.visited = true;
      run.pathTaken.push(room.id);
      run.currentRoomId = room.id;
    }
    run.screen = 'map';
    render();
    return;
  }
  if (name === 'reward') {
    run.reward = {
      cards: rollRewardCards(run.rng, 3, 0.1),
      cinders: 47,
      relic: 'oil_flask',
    };
    run.relics.push('oil_flask');
    run.screen = 'reward';
    render();
    return;
  }
  const kind = name === 'boss' ? 'boss' : 'battle';
  const events = startFight(run, kind, name === 'boss' ? 15 : 6);
  void events;
  if (name === 'cover') {
    // A lively mid-fight: some Ward, Kindle, Burn on an enemy.
    run.fight.ward = 7;
    run.fight.kindle = 1;
    if (run.fight.enemies[0]) run.fight.enemies[0].burn = 3;
    if (run.fight.enemies[1]) run.fight.enemies[1].exposed = 2;
  }
  if (name === 'boss') {
    run.fight.enemies[0].hp = 132;
    run.fight.ward = 9;
    run.fight.kindle = 2;
  }
  run.screen = 'combat';
  render();
}

function boot() {
  startEmberField(document.getElementById('embers'));
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) stageShot(shot);
  else render();
}

boot();
