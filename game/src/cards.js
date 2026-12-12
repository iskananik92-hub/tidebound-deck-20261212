// cards.js — the card pool. Effects are data; combat.js interprets them.
// kinds: damage(hits,all) block draw energy burn soak expose strength heal
import { RARITY } from './config.js';

const C = (id, name, cost, type, rarity, glyph, hue, effects, extra = {}) =>
  ({ id, name, cost, type, rarity, glyph, hue, effects, target: 'enemy', ...extra });

export const CARD_DEFS = [
  // starter
  C('harpoon', 'Harpoon Jab', 1, 'attack', 'common', '🪝', 190, [{ k: 'damage', n: 7 }]),
  C('oilskin', 'Oilskin Guard', 1, 'skill', 'common', '🧥', 160, [{ k: 'block', n: 6 }], { target: 'self' }),
  C('kindle', 'Kindle the Wick', 0, 'skill', 'common', '🕯', 38, [{ k: 'draw', n: 1 }, { k: 'energy', n: 1 }], { target: 'self', exhaust: true }),
  // common attacks / skills
  C('gaff', 'Gaff Hook', 1, 'attack', 'common', '⚓', 200, [{ k: 'damage', n: 5 }, { k: 'expose', n: 1 }]),
  C('ember', 'Ember Toss', 1, 'attack', 'common', '🔥', 24, [{ k: 'damage', n: 4 }, { k: 'burn', n: 3 }]),
  C('splash', 'Bilge Splash', 1, 'skill', 'common', '💦', 205, [{ k: 'soak', n: 2 }, { k: 'block', n: 4 }]),
  C('brace', 'Brace the Door', 1, 'skill', 'common', '🚪', 150, [{ k: 'block', n: 8 }], { target: 'self' }),
  C('twinhooks', 'Twin Hooks', 1, 'attack', 'common', '🎣', 185, [{ k: 'damage', n: 4, hits: 2 }]),
  C('lanternswing', 'Lantern Swing', 2, 'attack', 'common', '🏮', 42, [{ k: 'damage', n: 13 }]),
  C('seachart', 'Sea Chart', 1, 'skill', 'common', '🗺', 130, [{ k: 'draw', n: 2 }], { target: 'self' }),
  C('saltbite', 'Salt Bite', 0, 'attack', 'common', '🧂', 170, [{ k: 'damage', n: 4 }]),
  C('ropework', 'Ropework', 1, 'skill', 'common', '🪢', 95, [{ k: 'block', n: 5 }, { k: 'draw', n: 1 }], { target: 'self' }),
  // uncommon
  C('flare', 'Signal Flare', 1, 'attack', 'uncommon', '🎆', 18, [{ k: 'damage', n: 6, all: true }, { k: 'burn', n: 2, all: true }], { target: 'all' }),
  C('undertow', 'Undertow', 2, 'attack', 'uncommon', '🌀', 215, [{ k: 'damage', n: 9, all: true }, { k: 'soak', n: 1, all: true }], { target: 'all' }),
  C('fresnel', 'Fresnel Focus', 1, 'power', 'uncommon', '🔆', 46, [{ k: 'strength', n: 2 }], { target: 'self' }),
  C('stormoil', 'Storm Oil', 1, 'skill', 'uncommon', '🛢', 30, [{ k: 'energy', n: 2 }], { target: 'self', exhaust: true }),
  C('ironshutter', 'Iron Shutters', 2, 'skill', 'uncommon', '🛡', 155, [{ k: 'block', n: 15 }, { k: 'draw', n: 1 }], { target: 'self' }),
  C('gulldive', 'Gull Dive', 1, 'attack', 'uncommon', '🕊', 195, [{ k: 'damage', n: 9 }], { retain: true }),
  C('brinecurse', 'Brine Curse', 1, 'skill', 'uncommon', '🧪', 265, [{ k: 'expose', n: 3 }, { k: 'soak', n: 1 }]),
  C('pyre', 'Pyre of Driftwood', 2, 'attack', 'uncommon', '🪵', 14, [{ k: 'damage', n: 6 }, { k: 'burn', n: 6 }]),
  C('secondwind', 'Second Wind', 1, 'skill', 'uncommon', '🌬', 140, [{ k: 'heal', n: 5 }, { k: 'block', n: 5 }], { target: 'self', exhaust: true }),
  C('harpoonvolley', 'Harpoon Volley', 2, 'attack', 'uncommon', '🏹', 188, [{ k: 'damage', n: 5, hits: 3 }]),
  C('tideglass', 'Tideglass Lens', 0, 'skill', 'uncommon', '🔭', 210, [{ k: 'draw', n: 2 }], { target: 'self', exhaust: true }),
  C('anchorfall', 'Anchorfall', 2, 'attack', 'uncommon', '⚓', 225, [{ k: 'damage', n: 16 }, { k: 'soak', n: 2 }]),
  // rare
  C('greatlamp', 'Relight the Great Lamp', 3, 'power', 'rare', '🗼', 44, [{ k: 'strength', n: 3 }, { k: 'block', n: 10 }], { target: 'self' }),
  C('inferno', 'Lamp Inferno', 2, 'attack', 'rare', '🌋', 8, [{ k: 'damage', n: 12, all: true }, { k: 'burn', n: 4, all: true }], { target: 'all' }),
  C('maelstrom', 'Maelstrom', 3, 'attack', 'rare', '🌊', 232, [{ k: 'damage', n: 7, hits: 2, all: true }], { target: 'all' }),
  C('keepersoath', "Keeper's Oath", 1, 'power', 'rare', '✋', 52, [{ k: 'strength', n: 1 }, { k: 'draw', n: 2 }], { target: 'self' }),
  C('aegis', 'Aegis of Foam', 2, 'skill', 'rare', '🫧', 178, [{ k: 'block', n: 20 }, { k: 'energy', n: 1 }], { target: 'self' }),
  C('executioner', 'Drowning Bell', 2, 'attack', 'rare', '🔔', 255, [{ k: 'damage', n: 22 }]),
  C('phoenixoil', 'Phoenix Oil', 1, 'skill', 'rare', '🦅', 28, [{ k: 'heal', n: 12 }, { k: 'energy', n: 1 }], { target: 'self', exhaust: true }),
  C('stormcaller', 'Stormcaller', 1, 'attack', 'rare', '⚡', 240, [{ k: 'damage', n: 8 }, { k: 'draw', n: 1 }, { k: 'energy', n: 1 }]),
];

export const cardById = Object.fromEntries(CARD_DEFS.map((c) => [c.id, c]));
let uidCounter = 1;

export function makeCard(id, upgraded = false) {
  const def = cardById[id];
  if (!def) throw new Error('unknown card ' + id);
  const card = { uid: uidCounter++, id, upgraded };
  if (upgraded) {
    card.effects = def.effects.map((e) => ({ ...e, n: e.k === 'energy' || e.k === 'draw' ? e.n : e.n + Math.max(2, Math.round(e.n * 0.4)) }));
    if (def.cost > 1 && def.rarity === 'rare') card.cost = def.cost - 1;
  }
  return card;
}

export function cardView(card) {
  const def = cardById[card.id];
  return {
    ...def,
    uid: card.uid,
    upgraded: card.upgraded,
    cost: card.cost ?? def.cost,
    effects: card.effects ?? def.effects,
    displayName: def.name + (card.upgraded ? '+' : ''),
  };
}

export function createStarterDeck() {
  return [
    ...Array.from({ length: 5 }, () => makeCard('harpoon')),
    ...Array.from({ length: 4 }, () => makeCard('oilskin')),
    makeCard('kindle'),
  ];
}

const REWARD_POOL = CARD_DEFS.filter((c) => !['harpoon', 'oilskin', 'kindle'].includes(c.id));

export function rollCardRewards(rng, count = 3, elite = false) {
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const rarity = rng.weighted(Object.entries(RARITY).map(([item, r]) => ({
      item, weight: elite && item !== 'common' ? r.weight * 2.2 : r.weight,
    })));
    const pool = REWARD_POOL.filter((c) => c.rarity === rarity && !chosen.includes(c.id));
    if (pool.length) chosen.push(rng.pick(pool).id);
  }
  return chosen;
}

export function describeEffects(effects) {
  const parts = [];
  for (const e of effects) {
    const all = e.all ? ' to ALL enemies' : '';
    if (e.k === 'damage') parts.push(`Deal <b>${e.n}</b>${e.hits ? ` × ${e.hits}` : ''} damage${all}.`);
    else if (e.k === 'block') parts.push(`Gain <b>${e.n}</b> Block.`);
    else if (e.k === 'draw') parts.push(`Draw <b>${e.n}</b> card${e.n > 1 ? 's' : ''}.`);
    else if (e.k === 'energy') parts.push(`Gain <b>${e.n}</b> Energy.`);
    else if (e.k === 'burn') parts.push(`Apply <b>${e.n}</b> Burn${all}.`);
    else if (e.k === 'soak') parts.push(`Apply <b>${e.n}</b> Soak${all}.`);
    else if (e.k === 'expose') parts.push(`Apply <b>${e.n}</b> Expose${all}.`);
    else if (e.k === 'strength') parts.push(`Gain <b>${e.n}</b> Strength.`);
    else if (e.k === 'heal') parts.push(`Heal <b>${e.n}</b> HP.`);
  }
  return parts.join(' ');
}

export const RELIC_DEFS = [
  { id: 'brass-compass', name: 'Brass Compass', icon: '🧭', text: 'Draw 2 extra cards on turn 1.' },
  { id: 'oil-flask', name: 'Oil Flask', icon: '🍶', text: 'Start each fight with 6 Block.' },
  { id: 'storm-glass', name: 'Storm Glass', icon: '⏳', text: '+1 Energy on turn 1.' },
  { id: 'salt-charm', name: 'Salt Charm', icon: '🧂', text: 'Heal 3 HP after each battle.' },
  { id: 'gull-feather', name: 'Gull Feather', icon: '🪶', text: 'Draw 1 extra card every turn.' },
  { id: 'iron-anchor', name: 'Iron Anchor', icon: '⚓', text: 'Start each fight with 1 Strength.' },
  { id: 'ember-wick', name: 'Ember Wick', icon: '🔥', text: 'Burn you apply is +1.' },
  { id: 'tide-pearl', name: 'Tide Pearl', icon: '🦪', text: '+40% gold from battles.' },
  { id: 'keeper-key', name: "Keeper's Key", icon: '🗝', text: '+12 Max HP and heal 12 when found.' },
  { id: 'fog-bell', name: 'Fog Bell', icon: '🔔', text: 'Enemies start each fight with 1 Soak.' },
];
export const relicById = Object.fromEntries(RELIC_DEFS.map((r) => [r.id, r]));

export const POTION_DEFS = [
  { id: 'tonic', name: 'Keeper Tonic', icon: '🧴', text: 'Heal 16 HP.' },
  { id: 'bomb', name: 'Powder Keg', icon: '🧨', text: 'Deal 18 damage to ALL enemies.' },
  { id: 'surge', name: 'Storm Surge', icon: '⚡', text: 'Gain 2 Energy, draw 2.' },
];
export const potionById = Object.fromEntries(POTION_DEFS.map((p) => [p.id, p]));
