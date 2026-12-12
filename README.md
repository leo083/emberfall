# EMBERFALL — Keeper of the Last Lantern

![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/leo083/emberfall/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/leo083/emberfall/reward.svg)

An original roguelike deckbuilder built for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

The beacon atop a drowned, ash-choked spire has gone dark. You are its last
lantern-keeper: climb 15 floors of branching rooms, draft your deck card by
card, read every enemy's telegraphed intent, gather Keepsakes, and defeat
the Ash Regent before your flame goes out.

## How to play

Open `game/index.html` in a desktop browser — no build step, no network.
Or serve the folder: `node serve.ts`, then visit the printed local address.

- **Map:** pick a path upward each floor — battles, elites, rest sites,
  shops, treasure and unknown rooms, with the boss alone at the top.
- **Combat:** 3 Flame per turn, draw 5 cards, click a card to play it
  (attacks then ask for a target). Ward blocks damage for a turn.
  The icon above each enemy is its intent: exactly what it will do next.
- **Statuses:** Burn ticks and decays, Kindle adds attack damage,
  Exposed takes +50%, Dim deals 25% less. Cards combine: stack Burn,
  double it with Stoke the Coals, cash it in with Toll the Bell.
- **Deckbuilding:** draft 1 of 3 cards after fights (or skip), remove
  weak cards at shops, upgrade key cards at rest sites. ~30 cards,
  10 Keepsakes, 8 enemy kinds, 2 elites, 1 boss with an ignited phase.
- **Keys:** 1–9 play cards, E / Space ends the turn, M shows the map.
- Runs are seeded — share a seed, or play the daily seed.

## Source layout

- `game/src/cards.js` — the card pool as data
- `game/src/enemies.js` — enemy kinds, intent tables, encounters
- `game/src/map.js` — branching spire generation
- `game/src/combat.js` — the turn engine (pure rules, event output)
- `game/src/state.js` — run state and scoring
- `game/src/relics.js` — Keepsakes and text events
- `game/src/render.js` — every screen, enemy SVG portraits
- `game/src/fx.js` — ember particles, floating numbers, shake
- `game/src/audio.js` — WebAudio synth sound, no audio files
- `game/src/rng.js` — seeded randomness
- `game/src/main.js` — boot, routing, input
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`

MIT licensed. All names, art and sounds are original to this entry.
