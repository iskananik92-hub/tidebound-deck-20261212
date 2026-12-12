// combat.js — pure turn-based combat logic. No DOM: node tests import this.
import { CONFIG } from './config.js';
import { cardView } from './cards.js';
import { spawnEnemy, chooseIntent } from './enemies.js';

export function startCombat({ deck, enemyIds, rng, floor = 0, relics = [], playerHp, playerMaxHp }) {
  const combat = {
    rng, floor, relics: [...relics], turn: 1, over: false, won: false,
    player: {
      hp: playerHp, maxHp: playerMaxHp, block: 0, strength: 0, burn: 0, soak: 0,
      energy: CONFIG.energyPerTurn, maxEnergy: CONFIG.energyPerTurn,
    },
    enemies: enemyIds.map((id) => spawnEnemy(id, rng, floor)),
    drawPile: rng.shuffle(deck), hand: [], discardPile: [], exhaustPile: [],
    powersInPlay: [], log: [],
  };
  if (relics.includes('oil-flask')) combat.player.block += 6;
  if (relics.includes('iron-anchor')) combat.player.strength += 1;
  if (relics.includes('storm-glass')) combat.player.energy += 1;
  if (relics.includes('fog-bell')) combat.enemies.forEach((e) => { e.soak += 1; });
  for (const e of combat.enemies) chooseIntent(e, rng);
  drawCards(combat, CONFIG.handSize + (relics.includes('brass-compass') ? 2 : 0)
    + (relics.includes('gull-feather') ? 1 : 0));
  return combat;
}

export function drawCards(combat, count) {
  for (let i = 0; i < count; i++) {
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = combat.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

export function applyDamageToEnemy(combat, enemy, raw, events) {
  let amount = raw;
  if (enemy.expose > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  events.push({ type: 'damage', target: enemy.uid, amount: dealt, blocked });
  if (enemy.hp <= 0) events.push({ type: 'enemy-down', target: enemy.uid, name: enemy.name });
  return dealt;
}

export function applyDamageToPlayer(combat, raw, events) {
  const p = combat.player;
  const blocked = Math.min(p.block, raw);
  p.block -= blocked;
  const dealt = raw - blocked;
  p.hp -= dealt;
  events.push({ type: 'player-damage', amount: dealt, blocked });
  return dealt;
}

export function livingEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}

export function incomingDamage(combat) {
  return livingEnemies(combat).reduce((s, e) => s + (e.intent?.totalDamage ?? 0), 0);
}

export function playCard(combat, handIndex, targetUid) {
  const events = [];
  const card = combat.hand[handIndex];
  if (!card || combat.over) return events;
  const view = cardView(card);
  if (view.cost > combat.player.energy) return events;
  const targets = view.target === 'all' ? livingEnemies(combat)
    : view.target === 'enemy'
      ? [combat.enemies.find((e) => e.uid === targetUid && e.hp > 0) ?? livingEnemies(combat)[0]].filter(Boolean)
      : [];
  if (view.target === 'enemy' && !targets.length) return events;

  combat.player.energy -= view.cost;
  combat.hand.splice(handIndex, 1);
  events.push({ type: 'play', name: view.displayName, cardType: view.type });

  for (const effect of view.effects) {
    const affected = effect.all ? livingEnemies(combat) : targets;
    if (effect.k === 'damage') {
      const hits = effect.hits ?? 1;
      for (const enemy of affected) {
        for (let h = 0; h < hits && enemy.hp > 0; h++) {
          let dmg = effect.n + combat.player.strength;
          if (combat.player.soak > 0) dmg = Math.max(1, Math.floor(dmg * 0.75));
          applyDamageToEnemy(combat, enemy, dmg, events);
        }
      }
    } else if (effect.k === 'block') {
      combat.player.block += effect.n;
      events.push({ type: 'block', amount: effect.n });
    } else if (effect.k === 'draw') drawCards(combat, effect.n);
    else if (effect.k === 'energy') combat.player.energy += effect.n;
    else if (effect.k === 'heal') {
      combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + effect.n);
      events.push({ type: 'heal', amount: effect.n });
    } else if (effect.k === 'strength') {
      combat.player.strength += effect.n;
      events.push({ type: 'strength', amount: effect.n });
    } else if (['burn', 'soak', 'expose'].includes(effect.k)) {
      const bonus = effect.k === 'burn' && combat.relics.includes('ember-wick') ? 1 : 0;
      for (const enemy of affected) {
        enemy[effect.k] += effect.n + bonus;
        events.push({ type: 'status', target: enemy.uid, status: effect.k, amount: effect.n + bonus });
      }
    }
  }

  if (view.type === 'power') combat.powersInPlay.push(view);
  else if (view.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);

  checkCombatEnd(combat, events);
  return events;
}

export function usePotion(combat, potionId) {
  const events = [{ type: 'potion', id: potionId }];
  if (potionId === 'tonic') {
    combat.player.hp = Math.min(combat.player.maxHp, combat.player.hp + 16);
    events.push({ type: 'heal', amount: 16 });
  } else if (potionId === 'bomb') {
    for (const e of livingEnemies(combat)) applyDamageToEnemy(combat, e, 18, events);
  } else if (potionId === 'surge') {
    combat.player.energy += 2;
    drawCards(combat, 2);
  }
  checkCombatEnd(combat, events);
  return events;
}

export function tickStatuses(combat, events) {
  for (const enemy of livingEnemies(combat)) {
    if (enemy.burn > 0) {
      enemy.hp -= enemy.burn;
      events.push({ type: 'burn-tick', target: enemy.uid, amount: enemy.burn });
      enemy.burn = Math.max(0, enemy.burn - 1);
      if (enemy.hp <= 0) events.push({ type: 'enemy-down', target: enemy.uid, name: enemy.name });
    }
    if (enemy.soak > 0) enemy.soak -= 1;
    if (enemy.expose > 0) enemy.expose -= 1;
  }
  const p = combat.player;
  if (p.burn > 0) {
    p.hp -= p.burn;
    events.push({ type: 'player-burn', amount: p.burn });
    p.burn = Math.max(0, p.burn - 1);
  }
  if (p.soak > 0) p.soak -= 1;
}

export function endPlayerTurn(combat) {
  const events = [];
  if (combat.over) return events;
  // Discard hand except retained cards.
  combat.hand = combat.hand.filter((card) => {
    if (cardView(card).retain) return true;
    combat.discardPile.push(card);
    return false;
  });
  tickStatuses(combat, events);
  if (checkCombatEnd(combat, events)) return events;

  for (const enemy of livingEnemies(combat)) {
    enemy.block = 0;
    const intent = enemy.intent;
    enemy.turn += 1;
    if (!intent) continue;
    if (intent.kind === 'attack') applyDamageToPlayer(combat, intent.n, events);
    else if (intent.kind === 'multi') {
      for (let h = 0; h < intent.hits; h++) applyDamageToPlayer(combat, intent.n, events);
    } else if (intent.kind === 'defend') {
      enemy.block += intent.n;
      events.push({ type: 'enemy-block', target: enemy.uid, amount: intent.n });
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.n;
      events.push({ type: 'enemy-buff', target: enemy.uid, amount: intent.n });
    } else if (intent.kind === 'poison') {
      combat.player.burn += intent.n;
      events.push({ type: 'player-poison', amount: intent.n });
    } else if (intent.kind === 'debuff') {
      combat.player.soak += intent.n;
      events.push({ type: 'player-soak', amount: intent.n });
    } else if (intent.kind === 'summon' && livingEnemies(combat).length < 3) {
      const child = spawnEnemy(combat.rng.pick(['crab', 'jelly', 'gull']), combat.rng, combat.floor);
      child.soak = combat.relics.includes('fog-bell') ? 1 : 0;
      chooseIntent(child, combat.rng);
      combat.enemies.push(child);
      events.push({ type: 'summon', name: child.name });
    }
    if (combat.player.hp <= 0) break;
  }
  if (checkCombatEnd(combat, events)) return events;

  combat.turn += 1;
  combat.player.block = 0;
  combat.player.energy = combat.player.maxEnergy;
  for (const e of livingEnemies(combat)) chooseIntent(e, combat.rng);
  drawCards(combat, CONFIG.handSize + (combat.relics.includes('gull-feather') ? 1 : 0));
  return events;
}

function checkCombatEnd(combat, events) {
  if (combat.player.hp <= 0) {
    combat.over = true; combat.won = false;
    events.push({ type: 'defeat' });
    return true;
  }
  if (!livingEnemies(combat).length) {
    combat.over = true; combat.won = true;
    events.push({ type: 'victory' });
    return true;
  }
  return false;
}
