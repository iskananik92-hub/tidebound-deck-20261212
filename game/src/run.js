// run.js — state of one climb: deck, relics, gold, potions, map position.
import { CONFIG } from './config.js';
import { createRng } from './random.js';
import { createStarterDeck, makeCard, rollCardRewards, RELIC_DEFS, POTION_DEFS } from './cards.js';
import { generateMap, reachableNodes } from './map.js';
import { rollEncounter } from './enemies.js';

export function createRun(seed) {
  const rng = createRng(seed);
  return {
    seed, rng,
    hp: CONFIG.playerMaxHp, maxHp: CONFIG.playerMaxHp,
    gold: CONFIG.startGold,
    deck: createStarterDeck(),
    relics: [], potions: ['tonic'],
    map: generateMap(rng),
    currentNodeId: null, floor: 0,
    battlesWon: 0, elitesWon: 0, cardsPlayed: 0, damageDealt: 0,
    visitedPath: [], finished: false, won: false,
  };
}

export function enterNode(run, nodeId) {
  const node = run.map.byId[nodeId];
  if (!node) return null;
  node.visited = true;
  run.currentNodeId = nodeId;
  run.floor = node.floor;
  run.visitedPath.push(nodeId);
  if (['battle', 'elite', 'boss'].includes(node.type)) {
    return { kind: 'combat', node, enemyIds: rollEncounter(run.rng, node.floor, node.type) };
  }
  return { kind: node.type, node };
}

export function nextReachable(run) {
  return reachableNodes(run.map, run.currentNodeId);
}

export function gainRelic(run, relicId) {
  if (run.relics.includes(relicId)) return false;
  run.relics.push(relicId);
  if (relicId === 'keeper-key') {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
  return true;
}

export function rollRelic(run) {
  const owned = new Set(run.relics);
  const pool = RELIC_DEFS.filter((r) => !owned.has(r.id));
  return pool.length ? run.rng.pick(pool).id : null;
}

export function rollPotion(run) {
  return run.rng.pick(POTION_DEFS).id;
}

export function battleRewards(run, nodeType) {
  const elite = nodeType === 'elite';
  const range = elite ? CONFIG.eliteGold : CONFIG.battleGold;
  let gold = run.rng.int(range[0], range[1]);
  if (run.relics.includes('tide-pearl')) gold = Math.round(gold * 1.4);
  return {
    gold,
    cardChoices: rollCardRewards(run.rng, CONFIG.cardRewardChoices, elite),
    relicId: elite ? rollRelic(run) : null,
    potionId: run.potions.length < CONFIG.potionSlots && run.rng.chance(elite ? 0.7 : 0.3)
      ? rollPotion(run) : null,
  };
}

export function applyBattleRewards(run, rewards, chosenCardId) {
  run.gold += rewards.gold;
  if (chosenCardId) run.deck.push(makeCard(chosenCardId));
  if (rewards.relicId) gainRelic(run, rewards.relicId);
  if (rewards.potionId && run.potions.length < CONFIG.potionSlots) run.potions.push(rewards.potionId);
  if (run.relics.includes('salt-charm')) run.hp = Math.min(run.maxHp, run.hp + 3);
}

export function restHeal(run) {
  const amount = Math.round(run.maxHp * CONFIG.restHealFraction);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  return amount;
}

export function upgradeCardInDeck(run, uid) {
  const card = run.deck.find((c) => c.uid === uid);
  if (!card || card.upgraded) return false;
  const upgraded = makeCard(card.id, true);
  upgraded.uid = card.uid;
  run.deck[run.deck.indexOf(card)] = upgraded;
  return true;
}

export const EVENTS = [
  {
    id: 'drowned-shrine', title: 'The Drowned Shrine',
    text: 'A shrine to a god of low tide. Its bowl still holds dry salt — and something glitters beneath.',
    choices: [
      { label: 'Take the offering', detail: '+45 gold, lose 6 HP', apply(run) { run.gold += 45; run.hp -= 6; return 'The salt stings. The gold is real.'; } },
      { label: 'Leave an offering', detail: 'Pay 30 gold, gain a relic', apply(run) {
        if (run.gold < 30) return 'Your pockets are too light; the tide shrugs.';
        run.gold -= 30; const r = rollRelic(run); if (r) gainRelic(run, r);
        return 'The water goes very still, then kind.';
      } },
      { label: 'Walk away', detail: 'Nothing happens', apply() { return 'Some doors stay shut for a reason.'; } },
    ],
  },
  {
    id: 'stranded-keeper', title: 'The Stranded Keeper',
    text: 'An old keeper, half tide himself, offers to teach you a trick of the lamp — for a memory.',
    choices: [
      { label: 'Learn the trick', detail: 'Gain a random rare card, lose 8 Max HP', apply(run) {
        run.maxHp -= 8; run.hp = Math.min(run.hp, run.maxHp);
        const rare = rollCardRewards(run.rng, 6).find((id) => id) ?? 'stormcaller';
        run.deck.push(makeCard(rare)); return 'You remember the trick. You forget a birthday.';
      } },
      { label: 'Share your tonic', detail: 'Heal 14 HP', apply(run) { run.hp = Math.min(run.maxHp, run.hp + 14); return 'He hums an old harbour song. It helps.'; } },
    ],
  },
  {
    id: 'tide-pool', title: 'The Singing Tide Pool',
    text: 'The pool sings in your own voice, a half-second early. It offers a trade.',
    choices: [
      { label: 'Drink deep', detail: 'Upgrade a random card, gain a potion', apply(run) {
        const plain = run.deck.filter((c) => !c.upgraded);
        if (plain.length) upgradeCardInDeck(run, run.rng.pick(plain).uid);
        if (run.potions.length < CONFIG.potionSlots) run.potions.push(rollPotion(run));
        return 'The song resolves. Your hands know more than they did.';
      } },
      { label: 'Bottle the song', detail: '+35 gold', apply(run) { run.gold += 35; return 'A smuggler will pay well for this.'; } },
    ],
  },
];

export function rollEvent(run) {
  return run.rng.pick(EVENTS);
}

export function shopStock(run) {
  const cards = rollCardRewards(run.rng, 4).map((id) => ({ id, price: 0 }));
  return { cards, relicId: rollRelic(run), potionId: rollPotion(run) };
}

export function runScore(run) {
  return run.floor * 100 + run.battlesWon * 60 + run.elitesWon * 150
    + run.gold + run.deck.length * 10 + (run.won ? 1000 + run.hp * 5 : 0);
}
