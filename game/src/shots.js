// shots.js — ?shot=combat|map|reward|boss builds REAL game states for screenshots.
import { createRun, gainRelic, enterNode, nextReachable } from './run.js';
import { startCombat } from './combat.js';
import { makeCard, cardView } from './cards.js';

function dressedRun() {
  const run = createRun(7);
  run.hp = 58; run.gold = 132; run.floor = 3; run.battlesWon = 3;
  gainRelic(run, 'brass-compass');
  gainRelic(run, 'ember-wick');
  gainRelic(run, 'salt-charm');
  run.potions = ['bomb', 'tonic'];
  run.deck.push(makeCard('flare'), makeCard('fresnel'), makeCard('ironshutter'),
    makeCard('ember'), makeCard('gaff'), makeCard('harpoon', true));
  return run;
}

function stagedCombat(run, enemyIds, handIds) {
  const combat = startCombat({
    deck: run.deck, enemyIds, rng: run.rng, floor: run.floor,
    relics: run.relics, playerHp: run.hp, playerMaxHp: run.maxHp,
  });
  combat.hand = handIds.map((id) => makeCard(id.replace('+', ''), id.endsWith('+')));
  combat.discardPile = [makeCard('harpoon'), makeCard('oilskin'), makeCard('ember'), makeCard('gaff')];
  combat.exhaustPile = [makeCard('kindle')];
  return combat;
}

export function buildShotState(name) {
  if (name === 'map') {
    const run = dressedRun();
    let nodeId = nextReachable(run)[1] ?? nextReachable(run)[0];
    for (let step = 0; step < 4 && nodeId; step++) {
      enterNode(run, nodeId);
      const options = nextReachable(run);
      nodeId = options[Math.min(1, options.length - 1)];
    }
    run.floor = 3;
    return { screen: 'map', run, message: 'Three rooms behind you. The lamp oil is holding — so far.' };
  }
  if (name === 'boss') {
    const run = dressedRun();
    run.hp = 47; run.floor = 8; run.gold = 96; run.battlesWon = 7; run.elitesWon = 1;
    gainRelic(run, 'iron-anchor');
    const combat = stagedCombat(run, ['storm'],
      ['greatlamp', 'inferno', 'aegis', 'harpoon+', 'stormcaller']);
    combat.turn = 6;
    combat.enemies[0].hp = 88;
    combat.enemies[0].enraged = true;
    combat.enemies[0].strength = 3;
    combat.enemies[0].burn = 4;
    combat.enemies[0].expose = 2;
    combat.enemies[0].intent = { kind: 'multi', n: 8, hits: 3, label: '⚔ Multi-hit 8×3', totalDamage: 24 };
    combat.player.block = 12;
    combat.player.strength = 4;
    combat.player.energy = 3;
    combat.powersInPlay = [cardView(makeCard('greatlamp')), cardView(makeCard('fresnel'))];
    return { screen: 'combat', run, combat, selectedIndex: 1 };
  }
  const run = dressedRun();
  const combat = stagedCombat(run, ['brute', 'jelly'],
    ['flare', 'harpoon+', 'ironshutter', 'ember', 'fresnel']);
  combat.turn = 3;
  combat.enemies[0].hp = 34;
  combat.enemies[0].block = 8;
  combat.enemies[0].burn = 3;
  combat.enemies[0].intent = { kind: 'attack', n: 13, label: '⚔ Attack 13', totalDamage: 13 };
  combat.enemies[1].hp = 19;
  combat.enemies[1].expose = 2;
  combat.enemies[1].intent = { kind: 'poison', n: 3, label: '☠ Poison 3', totalDamage: 0 };
  combat.player.block = 9;
  combat.player.strength = 1;
  combat.player.energy = 2;
  if (name === 'reward') {
    return {
      screen: 'reward', run, combat, selectedIndex: -1,
      rewards: { gold: 24, cardChoices: ['inferno', 'harpoonvolley', 'aegis'], relicId: null, potionId: 'surge' },
    };
  }
  return { screen: 'combat', run, combat, selectedIndex: 0 };
}
