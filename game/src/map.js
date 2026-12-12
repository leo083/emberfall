// map.js — generates the branching climb up the drowned spire.
// 15 floors of rooms; each room links upward to 1–3 rooms on the next
// floor. The boss waits alone at the top. The player picks a path.

export const ROOM_KINDS = {
  battle: { label: 'Battle', glyph: '⚔', color: '#e2703a' },
  elite: { label: 'Elite', glyph: '♛', color: '#ff5d47' },
  rest: { label: 'Rest Site', glyph: '🔥', color: '#57c7a3' },
  shop: { label: 'Cinder Shop', glyph: '⚖', color: '#ffb84d' },
  event: { label: 'Unknown', glyph: '?', color: '#8fb7c9' },
  treasure: { label: 'Treasure', glyph: '✦', color: '#ffd97a' },
  boss: { label: 'The Ash Regent', glyph: '☠', color: '#ff3b30' },
  start: { label: 'Spire Foot', glyph: '🏮', color: '#f5e6c8' },
};

export const FLOORS = 15;

function rollKind(rng, floor) {
  if (floor === 1) return 'battle';
  if (floor === FLOORS - 1) return rng.chance(0.6) ? 'rest' : 'shop';
  const entries = [
    { item: 'battle', weight: 46 },
    { item: 'event', weight: 16 },
    { item: 'elite', weight: floor >= 5 ? 10 : 0 },
    { item: 'rest', weight: 12 },
    { item: 'shop', weight: 8 },
    { item: 'treasure', weight: 5 },
  ].filter((e) => e.weight > 0);
  return rng.weighted(entries);
}

// Returns { floors: [[room,...],...], boss } where room =
// { id, floor, col, kind, next: [roomIds], visited }
export function generateMap(rng) {
  const floors = [];
  let id = 0;
  for (let floor = 1; floor <= FLOORS; floor++) {
    const width = floor === FLOORS ? 1 : rng.range(3, 4);
    const cols = rng.shuffle([0, 1, 2, 3, 4]).slice(0, width).sort((a, b) => a - b);
    const row = cols.map((col) => ({
      id: id++,
      floor,
      col,
      kind: floor === FLOORS ? 'boss' : rollKind(rng, floor),
      next: [],
      visited: false,
    }));
    floors.push(row);
  }
  // Link each room upward to nearby columns on the next floor, then
  // guarantee every room above has at least one path in.
  for (let f = 0; f < floors.length - 1; f++) {
    const lower = floors[f];
    const upper = floors[f + 1];
    for (const room of lower) {
      const sorted = upper.slice().sort(
        (a, b) => Math.abs(a.col - room.col) - Math.abs(b.col - room.col));
      const links = rng.range(1, Math.min(3, upper.length));
      for (let i = 0; i < links; i++) {
        if (Math.abs(sorted[i].col - room.col) <= 2 || i === 0) {
          if (!room.next.includes(sorted[i].id)) room.next.push(sorted[i].id);
        }
      }
      if (!room.next.length) room.next.push(sorted[0].id);
    }
    for (const up of upper) {
      const hasIn = lower.some((r) => r.next.includes(up.id));
      if (!hasIn) {
        const nearest = lower.slice().sort(
          (a, b) => Math.abs(a.col - up.col) - Math.abs(b.col - up.col))[0];
        nearest.next.push(up.id);
      }
    }
  }
  // Guarantee at least one rest and one shop in the middle stretch.
  const middle = floors.slice(4, 11).flat();
  if (!middle.some((r) => r.kind === 'rest')) rng.pick(middle).kind = 'rest';
  if (!middle.some((r) => r.kind === 'shop')) rng.pick(middle).kind = 'shop';
  return floors;
}

export function roomById(floors, id) {
  for (const row of floors) {
    for (const room of row) if (room.id === id) return room;
  }
  return null;
}

// Rooms the player may move to right now.
export function reachableRooms(floors, currentId) {
  if (currentId === null || currentId === undefined) return floors[0].slice();
  const current = roomById(floors, currentId);
  if (!current) return [];
  return current.next.map((id) => roomById(floors, id)).filter(Boolean);
}
