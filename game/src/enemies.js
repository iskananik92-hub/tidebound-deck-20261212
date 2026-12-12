// enemies.js — the things the tide brings. Each has a readable intent cycle.
// intent: {kind:'attack'|'multi'|'defend'|'buff'|'poison'|'summon'|'debuff', n, hits, label}
const E = (id, name, art, hp, hue, cycle, extra = {}) => ({ id, name, art, hp, hue, cycle, ...extra });

export const ENEMY_DEFS = [
  E('crab', 'Drowned Crab', 'crab', [30, 38], 14, [
    { kind: 'attack', n: 7 }, { kind: 'defend', n: 8 }, { kind: 'attack', n: 9 },
  ]),
  E('eel', 'Lantern Eel', 'eel', [26, 34], 48, [
    { kind: 'attack', n: 6 }, { kind: 'multi', n: 3, hits: 2 }, { kind: 'buff', n: 2 },
  ]),
  E('jelly', 'Grave Jelly', 'jelly', [24, 32], 275, [
    { kind: 'poison', n: 3 }, { kind: 'attack', n: 5 }, { kind: 'poison', n: 2 }, { kind: 'attack', n: 8 },
  ]),
  E('gull', 'Carrion Gull', 'gull', [22, 30], 200, [
    { kind: 'multi', n: 2, hits: 3 }, { kind: 'attack', n: 8 }, { kind: 'multi', n: 3, hits: 2 },
  ]),
  E('brute', 'Barnacle Brute', 'brute', [48, 60], 150, [
    { kind: 'defend', n: 12 }, { kind: 'attack', n: 13 }, { kind: 'attack', n: 10 }, { kind: 'buff', n: 2 },
  ]),
  E('wraith', 'Fog Wraith', 'wraith', [34, 44], 190, [
    { kind: 'debuff', n: 2 }, { kind: 'attack', n: 10 }, { kind: 'attack', n: 7 }, { kind: 'defend', n: 10 },
  ]),
  E('mother', 'Brood Mother', 'mother', [52, 64], 320, [
    { kind: 'summon', n: 1 }, { kind: 'attack', n: 9 }, { kind: 'defend', n: 10 }, { kind: 'attack', n: 12 },
  ], { elite: true }),
  E('kraken', 'Harbour Kraken', 'kraken', [78, 92], 262, [
    { kind: 'multi', n: 4, hits: 3 }, { kind: 'attack', n: 15 }, { kind: 'buff', n: 3 }, { kind: 'multi', n: 5, hits: 2 },
  ], { elite: true }),
  E('storm', 'THE DROWNING STORM', 'storm', [138, 138], 228, [
    { kind: 'attack', n: 14 }, { kind: 'multi', n: 5, hits: 3 }, { kind: 'buff', n: 3 },
    { kind: 'attack', n: 18 }, { kind: 'poison', n: 4 }, { kind: 'multi', n: 6, hits: 3 },
  ], { boss: true }),
];
export const enemyById = Object.fromEntries(ENEMY_DEFS.map((e) => [e.id, e]));

let enemyUid = 1;
export function spawnEnemy(id, rng, floor = 0) {
  const def = enemyById[id];
  const scale = def.boss ? 1 : 1 + floor * 0.07;
  const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * scale);
  return {
    uid: enemyUid++, id, name: def.name, art: def.art, hue: def.hue,
    hp, maxHp: hp, block: 0, strength: 0, burn: 0, soak: 0, expose: 0,
    turn: 0, intent: null, elite: !!def.elite, boss: !!def.boss, enraged: false,
    dmgBonus: def.boss ? 0 : Math.floor(floor / 3),
  };
}

export function chooseIntent(enemy, rng) {
  const def = enemyById[enemy.id];
  // Boss enrages below half HP: cycle speeds to its heaviest hits.
  if (def.boss && enemy.hp <= enemy.maxHp / 2 && !enemy.enraged) {
    enemy.enraged = true;
    enemy.strength += 3;
  }
  const base = def.cycle[enemy.turn % def.cycle.length];
  const intent = { ...base };
  if (intent.kind === 'attack' || intent.kind === 'multi') {
    intent.n += enemy.dmgBonus + enemy.strength;
    if (enemy.soak > 0) intent.n = Math.max(1, Math.floor(intent.n * 0.75));
  }
  intent.label = intentLabel(intent);
  intent.totalDamage = intent.kind === 'attack' ? intent.n
    : intent.kind === 'multi' ? intent.n * intent.hits : 0;
  enemy.intent = intent;
  return intent;
}

export function intentLabel(intent) {
  switch (intent.kind) {
    case 'attack': return `⚔ Attack ${intent.n}`;
    case 'multi': return `⚔ Multi-hit ${intent.n}×${intent.hits}`;
    case 'defend': return `🛡 Defend ${intent.n}`;
    case 'buff': return `💪 Strength +${intent.n}`;
    case 'poison': return `☠ Poison ${intent.n}`;
    case 'summon': return '🐚 Summon help';
    case 'debuff': return `💧 Soak you ${intent.n}`;
    default: return intent.kind;
  }
}

export function rollEncounter(rng, floor, kind) {
  if (kind === 'boss') return ['storm'];
  if (kind === 'elite') return [rng.pick(['mother', 'kraken'])];
  const early = ['crab', 'eel', 'jelly', 'gull'];
  const late = ['crab', 'eel', 'jelly', 'gull', 'brute', 'wraith'];
  const pool = floor < 3 ? early : late;
  const count = floor === 0 ? 1 : rng.weighted([
    { item: 1, weight: 45 }, { item: 2, weight: 45 }, { item: 3, weight: floor >= 4 ? 10 : 0 },
  ]);
  return Array.from({ length: count }, () => rng.pick(pool));
}
