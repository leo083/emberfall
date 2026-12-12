// render.js — every screen of EMBERFALL as HTML strings.
// main.js owns state and input; this file only draws. Enemy portraits
// are inline SVG silhouettes drawn from the shape names in enemies.js.

import { CARD_DEFS, RARITY, cardDef, cardName, needsTarget } from './cards.js';
import { intentIcon, intentText } from './enemies.js';
import { ROOM_KINDS, FLOORS, reachableRooms } from './map.js';
import { RELIC_DEFS } from './relics.js';
import { runScore, bestScore } from './state.js';

export function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

export function cardHtml(card, opts) {
  const o = opts || {};
  const def = cardDef(card);
  const rarity = RARITY[def.rarity];
  const classes = ['card', 'type-' + def.type, 'rarity-' + def.rarity];
  if (o.playable === false) classes.push('unplayable');
  if (o.selected) classes.push('selected');
  if (o.small) classes.push('card-small');
  const style = o.style ? ' style="' + o.style + '"' : '';
  const data = o.action
    ? ' data-action="' + o.action + '" data-uid="' + card.uid + '"'
    : '';
  const price = o.price !== undefined
    ? '<div class="card-price">◆ ' + o.price + '</div>' : '';
  return '<div class="' + classes.join(' ') + '"' + style + data +
    ' title="' + esc(def.name) + ' — ' + esc(def.text) + '">' +
    '<div class="card-cost">' + def.cost + '</div>' +
    '<div class="card-name">' + esc(cardName(card)) + '</div>' +
    '<div class="card-art art-' + def.type + '"><span class="card-glyph">' +
    def.glyph + '</span></div>' +
    '<div class="card-type" style="color:' + rarity.color + '">' +
    rarity.label + ' ' + def.type + '</div>' +
    '<div class="card-text">' + esc(def.text) + '</div>' +
    price + '</div>';
}

function statusChips(list) {
  const chips = list.filter((s) => s.amount > 0).map((s) =>
    '<span class="chip chip-' + s.kind + '" title="' + s.title + '">' +
    s.icon + ' ' + s.amount + '</span>');
  return chips.length ? '<div class="chips">' + chips.join('') + '</div>' : '';
}

export function enemyArt(enemy) {
  const h = enemy.hue;
  const dark = '#171019';
  const shapes = {
    imp: '<path d="M50 18 L62 38 L84 30 L74 52 L86 78 L64 72 L58 92 L46 76 L30 90 L32 68 L12 76 L24 50 L14 30 L36 38 Z"/>',
    hound: '<path d="M8 62 L30 40 L58 34 L78 18 L92 26 L80 40 L88 66 L72 66 L66 88 L54 88 L50 68 L30 70 L24 88 L12 88 L16 68 Z"/>',
    acolyte: '<path d="M50 8 L64 30 L70 92 L30 92 L36 30 Z"/><circle cx="50" cy="26" r="10"/>',
    brute: '<path d="M28 92 L24 44 L34 20 L66 20 L76 44 L72 92 L58 92 L56 62 L44 62 L42 92 Z"/><circle cx="50" cy="34" r="11"/>',
    wasp: '<ellipse cx="50" cy="58" rx="16" ry="26"/><path d="M38 44 L6 22 L22 52 Z"/><path d="M62 44 L94 22 L78 52 Z"/><circle cx="50" cy="28" r="9"/>',
    saint: '<path d="M50 6 L66 26 L62 92 L38 92 L34 26 Z"/><ellipse cx="50" cy="30" rx="12" ry="16"/>',
    wraith: '<path d="M50 10 L70 34 L66 84 L56 72 L48 88 L40 72 L32 84 L30 34 Z"/><circle cx="50" cy="32" r="12"/>',
    knight: '<path d="M32 92 L30 40 L42 16 L58 16 L70 40 L68 92 L56 92 L54 60 L46 60 L44 92 Z"/><path d="M70 30 L90 8 L94 14 L76 44 Z"/>',
    mother: '<path d="M50 6 L72 30 L84 92 L64 78 L50 92 L36 78 L16 92 L28 30 Z"/><circle cx="50" cy="28" r="12"/>',
    regent: '<path d="M26 92 L30 38 L20 14 L40 26 L50 8 L60 26 L80 14 L70 38 L74 92 L58 92 L54 58 L46 58 L42 92 Z"/><circle cx="50" cy="40" r="12"/>',
  };
  const body = shapes[enemy.shape] || shapes.imp;
  return '<svg class="enemy-svg" viewBox="0 0 100 100" aria-hidden="true">' +
    '<defs><radialGradient id="g' + enemy.uid + '" cx="50%" cy="38%">' +
    '<stop offset="0%" stop-color="' + h + '"/>' +
    '<stop offset="100%" stop-color="' + dark + '"/></radialGradient></defs>' +
    '<g fill="url(#g' + enemy.uid + ')" stroke="' + h + '" stroke-width="1.6">' +
    body + '</g>' +
    '<circle cx="43" cy="36" r="2.6" fill="#ffe9b0"/>' +
    '<circle cx="57" cy="36" r="2.6" fill="#ffe9b0"/></svg>';
}

function topBar(run, extra) {
  const p = run.player;
  const relics = run.relics.map((id) => {
    const r = RELIC_DEFS[id];
    return '<span class="relic" title="' + esc(r.name + ' — ' + r.text) + '">' +
      r.glyph + '</span>';
  }).join('');
  return '<div class="topbar">' +
    '<div class="tb-brand">🏮 EMBERFALL</div>' +
    '<div class="tb-stat" title="Health">♥ <b>' + p.hp + '</b>/' + p.maxHp + '</div>' +
    '<div class="tb-stat" title="Cinders (gold)">◆ <b>' + p.cinders + '</b></div>' +
    '<div class="tb-stat" title="Deck size">🎴 <b>' + run.deck.length + '</b></div>' +
    '<div class="tb-relics">' + relics + '</div>' +
    '<div class="tb-spacer"></div>' + (extra || '') +
    '<button class="tb-btn" data-action="deck">Deck</button>' +
    '<button class="tb-btn" data-action="map-view">Map (M)</button>' +
    '<button class="tb-btn" data-action="help">How to play</button>' +
    '<button class="tb-btn" data-action="mute" id="mute-btn">Sound: on</button>' +
    '</div>';
}

export function titleScreen(run) {
  const best = bestScore();
  return '<div class="screen title-screen">' +
    '<div class="spire-art"><div class="spire"></div><div class="beacon"></div></div>' +
    '<h1 class="game-title">EMBERFALL</h1>' +
    '<p class="game-subtitle">Keeper of the Last Lantern</p>' +
    '<p class="title-lore">The beacon atop the drowned spire has gone dark, and the ' +
    'Ash Regent counts the lanterns of keepers who failed. Climb 15 floors of ' +
    'branching rooms, build your deck card by card, read every enemy\'s intent, ' +
    'and relight the flame — before yours goes out.</p>' +
    '<div class="title-actions">' +
    '<button class="btn btn-big" data-action="new-run">Begin the climb</button>' +
    '<button class="btn" data-action="daily-run">Daily seed</button>' +
    '<button class="btn" data-action="help">How to play</button>' +
    '</div>' +
    '<div class="seed-row"><label>Seed <input id="seed-input" type="number" ' +
    'placeholder="random"></label>' +
    (best ? '<span class="best-score">Best score: ' + best + '</span>' : '') +
    '</div>' +
    '<p class="title-keys">Mouse or keys 1–9 to play cards · E / Space ends turn · M shows the map</p>' +
    '</div>';
}

export function mapScreen(run, viewOnly) {
  const reachable = viewOnly ? [] : reachableRooms(run.floors, run.currentRoomId);
  const reachIds = new Set(reachable.map((r) => r.id));
  const W = 760;
  const H = 598;
  const pos = (room) => ({
    x: 90 + room.col * ((W - 180) / 4),
    y: H - 44 - (room.floor - 1) * ((H - 96) / (FLOORS - 1)),
  });
  let lines = '';
  for (const row of run.floors) {
    for (const room of row) {
      const a = pos(room);
      for (const nextId of room.next) {
        const target = run.floors.flat().find((r) => r.id === nextId);
        if (!target) continue;
        const b = pos(target);
        const taken = run.pathTaken.includes(room.id) && run.pathTaken.includes(nextId);
        const open = room.id === run.currentRoomId && reachIds.has(nextId);
        lines += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y +
          '" class="map-line' + (taken ? ' taken' : '') + (open ? ' open' : '') + '"/>';
      }
    }
  }
  let nodes = '';
  for (const row of run.floors) {
    for (const room of row) {
      const p = pos(room);
      const kind = ROOM_KINDS[room.kind];
      const isCurrent = room.id === run.currentRoomId;
      const isReach = reachIds.has(room.id);
      const cls = ['map-node', 'kind-' + room.kind];
      if (isCurrent) cls.push('current');
      if (isReach) cls.push('reachable');
      if (room.visited) cls.push('visited');
      const action = isReach ? ' data-action="enter-room" data-room="' + room.id + '"' : '';
      nodes += '<g class="' + cls.join(' ') + '"' + action + '>' +
        '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (room.kind === 'boss' ? 23 : 16) + '"/>' +
        '<text x="' + p.x + '" y="' + (p.y + 6) + '">' + kind.glyph + '</text>' +
        '<title>Floor ' + room.floor + ' — ' + kind.label + '</title></g>';
    }
  }
  const legend = Object.keys(ROOM_KINDS).filter((k) => k !== 'start').map((k) =>
    '<span class="legend-item"><span class="legend-glyph kind-' + k + '">' +
    ROOM_KINDS[k].glyph + '</span>' + ROOM_KINDS[k].label + '</span>').join('');
  const floorNow = run.currentRoomId === null ? 0
    : run.floors.flat().find((r) => r.id === run.currentRoomId).floor;
  return '<div class="screen map-screen">' + topBar(run) +
    '<h2 class="screen-title">' + (viewOnly ? 'The Spire' : 'Choose your path') +
    ' <span class="screen-sub">floor ' + floorNow + ' of ' + FLOORS +
    ' · seed ' + run.seed + '</span></h2>' +
    '<div class="map-wrap"><svg class="map-svg" viewBox="0 0 ' + W + ' ' + H + '">' +
    lines + nodes + '</svg>' +
    '<div class="map-legend">' + legend + '</div></div>' +
    (viewOnly ? '<button class="btn" data-action="close-overlay">Back</button>' : '') +
    '</div>';
}

function enemyHtml(run, enemy, selectedCard) {
  const fight = run.fight;
  const dead = enemy.hp <= 0;
  const targetable = selectedCard && needsTarget(selectedCard) && !dead;
  const intent = dead ? '' :
    '<div class="intent intent-' + enemy.intent.kind + '" title="' +
    esc(enemy.intent.label) + '">' +
    '<span class="intent-icon">' + intentIcon(enemy) + '</span>' +
    '<span class="intent-num">' + intentText(enemy) + '</span>' +
    '<span class="intent-label">' + esc(enemy.intent.label) + '</span></div>';
  const hpPct = Math.max(0, (enemy.hp / enemy.maxHp) * 100);
  const chips = statusChips([
    { kind: 'ward', icon: '🛡', amount: enemy.block, title: 'Ward blocks damage' },
    { kind: 'burn', icon: '🔥', amount: enemy.burn, title: 'Burn: takes this damage each turn, then decays' },
    { kind: 'exposed', icon: '◍', amount: enemy.exposed, title: 'Exposed: takes +50% attack damage' },
    { kind: 'dim', icon: '☁', amount: enemy.dim, title: 'Dim: deals 25% less attack damage' },
    { kind: 'kindle', icon: '▲', amount: enemy.kindle, title: 'Kindle: +damage on attacks' },
  ]);
  return '<div class="enemy' + (dead ? ' dead' : '') + (targetable ? ' targetable' : '') +
    (enemy.boss ? ' boss' : '') + (enemy.elite ? ' elite' : '') +
    '" data-enemy="' + enemy.uid + '"' +
    (targetable ? ' data-action="target-enemy"' : '') + '>' +
    intent +
    '<div class="enemy-art">' + enemyArt(enemy) + '</div>' +
    '<div class="enemy-name">' + esc(enemy.name) +
    (enemy.enraged ? ' <span class="enraged">IGNITED</span>' : '') + '</div>' +
    '<div class="hpbar"><div class="hpfill" style="width:' + hpPct + '%"></div>' +
    '<span class="hptext">' + Math.max(0, enemy.hp) + ' / ' + enemy.maxHp + '</span></div>' +
    chips + '</div>';
}

export function combatScreen(run, ui) {
  const fight = run.fight;
  const p = run.player;
  const selected = fight.hand.find((c) => c.uid === ui.selectedUid) || null;
  const enemies = fight.enemies.map((e) => enemyHtml(run, e, selected)).join('');
  const maxFlame = p.maxFlame + (run.relics.includes('hollow_crown') ? 1 : 0);
  let orbs = '';
  for (let i = 0; i < Math.max(maxFlame, fight.flame); i++) {
    orbs += '<span class="flame-orb' + (i < fight.flame ? ' lit' : '') + '">🔥</span>';
  }
  const hand = fight.hand.map((card, i) => {
    const n = fight.hand.length;
    const offset = i - (n - 1) / 2;
    const style = 'transform: rotate(' + (offset * 3.2) + 'deg) translateY(' +
      (Math.abs(offset) * 7) + 'px); z-index:' + (10 + i);
    return cardHtml(card, {
      action: 'play-card',
      playable: cardDef(card).cost <= fight.flame,
      selected: ui.selectedUid === card.uid,
      style,
    });
  }).join('');
  const playerChips = statusChips([
    { kind: 'ward', icon: '🛡', amount: fight.ward, title: 'Ward blocks damage this turn' },
    { kind: 'kindle', icon: '▲', amount: fight.kindle, title: 'Kindle: your attacks deal +this damage' },
    { kind: 'burn', icon: '🔥', amount: fight.burn, title: 'Burn: you take this damage each turn' },
    { kind: 'exposed', icon: '◍', amount: fight.exposed, title: 'Exposed: you take +50% attack damage' },
    { kind: 'dim', icon: '☁', amount: fight.dim, title: 'Dim: your attacks deal 25% less' },
  ]);
  const powers = fight.powers.map((pw) =>
    '<span class="chip chip-power" title="Active power">☀ ' + esc(pw.name) + '</span>').join('');
  const hint = selected && needsTarget(selected)
    ? '<div class="combat-hint">Choose a target for ' + esc(cardName(selected)) +
      ' — click an enemy (Esc to cancel)</div>'
    : '<div class="combat-hint">Turn ' + fight.turn + ' · click a card to play it · ' +
      'enemies act on the intent above their heads</div>';
  return '<div class="screen combat-screen">' + topBar(run) +
    '<div class="arena">' +
    '<div class="keeper" id="keeper">' +
    '<div class="keeper-art">🏮</div>' +
    '<div class="enemy-name">The Lantern-Keeper</div>' +
    '<div class="hpbar keeper-hp"><div class="hpfill" style="width:' +
    Math.max(0, (p.hp / p.maxHp) * 100) + '%"></div>' +
    '<span class="hptext">' + p.hp + ' / ' + p.maxHp + '</span></div>' +
    playerChips +
    (powers ? '<div class="chips">' + powers + '</div>' : '') +
    '</div>' +
    '<div class="enemies">' + enemies + '</div>' +
    '</div>' + hint +
    '<div class="combat-bottom">' +
    '<div class="pile draw-pile" title="Draw pile"><div class="pile-card">🎴</div>' +
    '<span>' + fight.drawPile.length + '</span><label>Draw</label></div>' +
    '<div class="flame-box"><div class="flame-orbs">' + orbs + '</div>' +
    '<div class="flame-label">Flame ' + fight.flame + '/' + maxFlame + '</div></div>' +
    '<div class="hand">' + hand + '</div>' +
    '<div class="end-box"><button class="btn btn-end" data-action="end-turn">' +
    'End Turn ⏎</button>' +
    '<div class="pile discard-pile" title="Discard pile"><div class="pile-card dim">🎴</div>' +
    '<span>' + fight.discardPile.length + '</span><label>Discard</label></div></div>' +
    '</div></div>';
}

export function rewardScreen(run) {
  const r = run.reward;
  const cards = r.cards.map((card) =>
    cardHtml(card, { action: 'take-card' })).join('');
  const relic = r.relic
    ? '<div class="reward-relic">Keepsake found: <b>' + RELIC_DEFS[r.relic].glyph +
      ' ' + esc(RELIC_DEFS[r.relic].name) + '</b> — ' + esc(RELIC_DEFS[r.relic].text) + '</div>'
    : '';
  return '<div class="screen reward-screen">' + topBar(run) +
    '<h2 class="screen-title">Victory <span class="screen-sub">+' + r.cinders +
    ' ◆ cinders</span></h2>' + relic +
    '<p class="screen-lede">Choose a card for your deck, or leave them all in the ash.</p>' +
    '<div class="reward-cards">' + cards + '</div>' +
    '<button class="btn" data-action="skip-card">Skip — take none</button></div>';
}

export function restScreen(run, ui) {
  const healAmount = Math.floor(run.player.maxHp * 0.3);
  let body = '';
  if (ui.restMode === 'upgrade') {
    const upgradable = run.deck.filter((c) => !c.upgraded);
    body = '<p class="screen-lede">Choose a card to reforge into its + form.</p>' +
      '<div class="deck-grid">' + upgradable.map((card) =>
        cardHtml(card, { action: 'upgrade-card', small: true })).join('') + '</div>' +
      '<button class="btn" data-action="rest-back">Back</button>';
  } else {
    body = '<div class="choice-row">' +
      '<button class="choice-card" data-action="rest-heal"><span class="choice-glyph">🔥</span>' +
      '<b>Rest</b><span>Heal ' + healAmount + ' HP (30% of max)</span></button>' +
      '<button class="choice-card" data-action="rest-upgrade"><span class="choice-glyph">⚒</span>' +
      '<b>Reforge</b><span>Upgrade a card in your deck</span></button></div>';
  }
  return '<div class="screen rest-screen">' + topBar(run) +
    '<h2 class="screen-title">Rest Site <span class="screen-sub">the fire is low, but it is yours</span></h2>' +
    body + '</div>';
}

export function shopScreen(run, ui) {
  const shop = run.shop;
  const cards = shop.cards.map((item) =>
    '<div class="shop-item' + (item.sold ? ' sold' : '') + '">' +
    cardHtml(item.card, { action: item.sold ? null : 'buy-card', price: item.price }) +
    '</div>').join('');
  const relic = shop.relic
    ? '<div class="shop-relic' + (shop.relic.sold ? ' sold' : '') + '">' +
      '<div class="shop-relic-glyph">' + RELIC_DEFS[shop.relic.id].glyph + '</div>' +
      '<b>' + esc(RELIC_DEFS[shop.relic.id].name) + '</b>' +
      '<p>' + esc(RELIC_DEFS[shop.relic.id].text) + '</p>' +
      '<button class="btn" data-action="buy-relic"' + (shop.relic.sold ? ' disabled' : '') +
      '>Buy ◆ ' + shop.relic.price + '</button></div>'
    : '';
  let removal = '';
  if (ui.shopMode === 'remove') {
    removal = '<p class="screen-lede">Choose a card to remove forever (◆ ' +
      shop.removePrice + ').</p><div class="deck-grid">' +
      run.deck.map((card) => cardHtml(card, { action: 'remove-card', small: true })).join('') +
      '</div><button class="btn" data-action="shop-back">Back</button>';
  }
  return '<div class="screen shop-screen">' + topBar(run) +
    '<h2 class="screen-title">Cinder Shop <span class="screen-sub">the merchant has no face, only prices</span></h2>' +
    '<div class="shop-cards">' + cards + relic + '</div>' +
    (removal || '<div class="choice-row">' +
      '<button class="btn" data-action="shop-remove"' + (shop.removed ? ' disabled' : '') +
      '>Remove a card — ◆ ' + shop.removePrice + '</button>' +
      '<button class="btn btn-big" data-action="leave-room">Leave shop</button></div>') +
    '</div>';
}

export function eventScreen(run) {
  const ev = run.event;
  const choices = ev.choices.map((choice, i) =>
    '<button class="choice-card wide" data-action="event-choice" data-index="' + i + '">' +
    '<b>' + esc(choice.label) + '</b></button>').join('');
  return '<div class="screen event-screen">' + topBar(run) +
    '<div class="event-card"><div class="event-glyph">' + ev.glyph + '</div>' +
    '<h2 class="screen-title">' + esc(ev.title) + '</h2>' +
    '<p class="event-body">' + esc(ev.body) + '</p>' +
    (run.message ? '<p class="event-result">' + esc(run.message) + '</p>' : '') +
    '<div class="choice-col">' + choices + '</div></div></div>';
}

export function treasureScreen(run) {
  const r = run.reward;
  const relic = r && r.relic ? RELIC_DEFS[r.relic] : null;
  return '<div class="screen treasure-screen">' + topBar(run) +
    '<h2 class="screen-title">Treasure</h2>' +
    '<div class="treasure-box">✦</div>' +
    (relic
      ? '<p class="screen-lede">Inside: <b>' + relic.glyph + ' ' + esc(relic.name) +
        '</b> — ' + esc(relic.text) + '</p>'
      : '<p class="screen-lede">Inside: a pile of warm cinders.</p>') +
    '<p class="screen-lede">+' + (r ? r.cinders : 0) + ' ◆ cinders</p>' +
    '<button class="btn btn-big" data-action="leave-room">Take it and climb</button></div>';
}

export function endScreen(run) {
  const s = run.stats;
  const score = runScore(run);
  const title = run.won ? 'The beacon burns again' : 'Your lantern goes out';
  const lore = run.won
    ? 'Light spills down the spire for the first time in a hundred years. ' +
      'Below, the drowned streets glitter. You did that, keeper.'
    : 'The ash takes another lantern. Somewhere above, the Regent adds ' +
      'yours to the count — but the next keeper climbs with your map.';
  const rows = [
    ['Floors climbed', s.floorsClimbed + ' / ' + FLOORS],
    ['Fights won', s.fightsWon],
    ['Elites felled', s.elitesWon],
    ['Cards played', s.cardsPlayed],
    ['Damage dealt', s.damageDealt],
    ['Damage taken', s.damageTaken],
    ['Deck size', run.deck.length],
    ['Keepsakes', run.relics.length],
    ['Seed', run.seed],
  ].map((row) => '<div class="stat-row"><span>' + row[0] + '</span><b>' +
    row[1] + '</b></div>').join('');
  return '<div class="screen end-screen">' +
    '<div class="end-glyph">' + (run.won ? '☀' : '☾') + '</div>' +
    '<h2 class="screen-title big">' + title + '</h2>' +
    '<p class="screen-lede">' + lore + '</p>' +
    '<div class="stat-table">' + rows +
    '<div class="stat-row total"><span>Score</span><b>' + score + '</b></div></div>' +
    '<div class="title-actions">' +
    '<button class="btn btn-big" data-action="new-run">Climb again</button>' +
    '<button class="btn" data-action="same-seed">Retry seed ' + run.seed + '</button>' +
    '</div></div>';
}

export function helpOverlay() {
  return '<div class="overlay"><div class="overlay-card">' +
    '<h2>How to play EMBERFALL</h2>' +
    '<p><b>Goal.</b> Climb 15 floors of the spire and defeat the Ash Regent. ' +
    'Pick your path on the branching map: battles grow your deck, elites guard ' +
    'Keepsakes, rest sites heal or upgrade, shops sell cards, and ? rooms are ' +
    'never quite what they seem.</p>' +
    '<p><b>Combat.</b> Each turn you have <b>3 Flame</b> 🔥 and draw 5 cards. ' +
    'Click a card to play it; attacks ask you to click a target. ' +
    '<b>Ward</b> 🛡 blocks damage and fades at your next turn. ' +
    'The icon above each enemy is its <b>intent</b> — exactly what it will do ' +
    'when you end your turn. Plan around it.</p>' +
    '<p><b>Statuses.</b> 🔥 Burn ticks damage every turn then decays. ' +
    '▲ Kindle adds damage to attacks. ◍ Exposed takes +50% attack damage. ' +
    '☁ Dim deals 25% less. Burn + Stoke + Toll the Bell is a plan; ' +
    'so is a wall of Ward and patience.</p>' +
    '<p><b>Deckbuilding.</b> After each fight, draft 1 of 3 cards or skip — ' +
    'a lean deck draws its best cards more often. Remove weak cards at shops, ' +
    'upgrade key cards at rest sites.</p>' +
    '<p><b>Keys.</b> 1–9 play cards, E or Space ends the turn, M shows the map, ' +
    'Esc cancels targeting.</p>' +
    '<button class="btn btn-big" data-action="close-overlay">Back to the climb</button>' +
    '</div></div>';
}

export function deckOverlay(run) {
  const sorted = run.deck.slice().sort((a, b) =>
    CARD_DEFS[a.id].name.localeCompare(CARD_DEFS[b.id].name));
  return '<div class="overlay"><div class="overlay-card wide">' +
    '<h2>Your deck (' + run.deck.length + ' cards)</h2>' +
    '<div class="deck-grid">' + sorted.map((card) =>
      cardHtml(card, { small: true })).join('') + '</div>' +
    '<button class="btn btn-big" data-action="close-overlay">Close</button>' +
    '</div></div>';
}
