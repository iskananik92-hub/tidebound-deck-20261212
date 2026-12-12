// map.js — seeded branching map of flooded rooms, ending at the boss.
import { CONFIG } from './config.js';

export function generateMap(rng) {
  const floors = [];
  for (let f = 0; f < CONFIG.floors; f++) {
    const count = f === 0 ? 3 : rng.int(3, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: `f${f}n${i}`, floor: f, index: i,
        x: (i + 0.5) / count + rng.next() * 0.06 - 0.03,
        type: 'battle', next: [], visited: false,
      });
    }
    floors.push(row);
  }
  floors.push([{ id: 'boss', floor: CONFIG.floors, index: 0, x: 0.5, type: 'boss', next: [], visited: false }]);

  // Connect each node to the 1-2 nearest nodes on the floor above.
  for (let f = 0; f < floors.length - 1; f++) {
    for (const node of floors[f]) {
      const above = [...floors[f + 1]].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(above[0].id);
      if (above[1] && rng.chance(0.55)) node.next.push(above[1].id);
    }
    // Guarantee every node above is reachable from somewhere.
    for (const target of floors[f + 1]) {
      if (!floors[f].some((n) => n.next.includes(target.id))) {
        const nearest = [...floors[f]].sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }

  assignNodeTypes(rng, floors);
  const nodes = floors.flat();
  return { floors, nodes, byId: Object.fromEntries(nodes.map((n) => [n.id, n])) };
}

function assignNodeTypes(rng, floors) {
  for (let f = 1; f < CONFIG.floors; f++) {
    for (const node of floors[f]) {
      node.type = rng.weighted([
        { item: 'battle', weight: 52 },
        { item: 'event', weight: 14 },
        { item: 'rest', weight: 12 },
        { item: 'shop', weight: 9 },
        { item: 'treasure', weight: 7 },
        { item: 'elite', weight: f >= 3 ? 10 : 0 },
      ]);
    }
  }
  // The floor before the boss always offers a lamp room to recover in.
  const preBoss = floors[CONFIG.floors - 1];
  preBoss[0].type = 'rest';
  if (preBoss[1]) preBoss[1].type = rng.pick(['elite', 'shop', 'battle']);
  // Guarantee at least one shop and one treasure somewhere mid-climb.
  const mid = floors.slice(2, 6).flat();
  if (!mid.some((n) => n.type === 'shop')) rng.pick(mid).type = 'shop';
  if (!mid.some((n) => n.type === 'treasure')) rng.pick(mid).type = 'treasure';
}

export function reachableNodes(map, currentId) {
  if (!currentId) return map.floors[0].map((n) => n.id);
  const current = map.byId[currentId];
  return current ? [...current.next] : [];
}

export function hasPathToBoss(map) {
  const seen = new Set();
  const queue = map.floors[0].map((n) => n.id);
  while (queue.length) {
    const id = queue.pop();
    if (id === 'boss') return true;
    if (seen.has(id)) continue;
    seen.add(id);
    queue.push(...(map.byId[id]?.next ?? []));
  }
  return false;
}
