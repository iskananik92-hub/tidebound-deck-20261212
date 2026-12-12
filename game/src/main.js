// main.js — boot, screen flow, input. Logic lives in combat/run; drawing in render.
import { CONFIG } from './config.js';
import { cardById, cardView, makeCard, relicById, potionById } from './cards.js';
import { createRun, enterNode, battleRewards, applyBattleRewards, restHeal,
  upgradeCardInDeck, rollEvent, rollRelic, rollPotion, gainRelic, runScore } from './run.js';
import { startCombat, playCard, endPlayerTurn, usePotion } from './combat.js';
import { drawCombat, drawMap, drawReward, overlayPanel, cardHtml, esc, hudHtml } from './render.js';
import { buildShotState } from './shots.js';
import { sfx, toggleMute } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
let state = { screen: 'title', run: null, combat: null, selectedIndex: -1, floaters: [], shake: false };
let panel = null; // {kind, ...} for rest/event/shop/treasure overlays over the map
let currentNodeType = 'battle';

function render() {
  const { run, combat } = state;
  if (state.screen === 'title') { app.innerHTML = titleHtml(); return; }
  if (state.screen === 'map') {
    app.innerHTML = drawMap(run, state.message ?? '') + (panel ? panelHtml() : '');
    return;
  }
  if (state.screen === 'combat' || state.screen === 'reward') {
    app.innerHTML = drawCombat(state) + (state.screen === 'reward' ? drawReward(run, state.rewards) : '');
    return;
  }
  if (state.screen === 'victory' || state.screen === 'defeat') {
    app.innerHTML = drawMap(run) + endHtml(state.screen === 'victory');
  }
}

function titleHtml() {
  const best = Number(localStorage.getItem('tidebound-best') ?? 0);
  const seed = params.get('seed') ?? Math.floor(Math.random() * 90000 + 10000);
  return `<main class="title-screen">
    <div class="title-lamp">🗼</div>
    <h1>TIDEBOUND<br>DECK</h1>
    <p class="title-sub">You are the last lighthouse keeper of a drowned coast.<br>
    The tide brings things that hate the light. Climb the flooded rooms,<br>
    build your deck, and relight the great lamp before the storm takes it.</p>
    <div class="title-how">
      <span>🗺 <b>Choose rooms</b> on the branching map</span>
      <span>🂠 <b>Play cards</b> — 3 Energy a turn, hand of 5</span>
      <span>⚔ <b>Read intents</b> above enemies and plan</span>
      <span>✦ <b>Win relics</b> from elites, rest, trade, upgrade</span>
      <span>♛ <b>Face THE DROWNING STORM</b> on floor 9</span>
    </div>
    <label class="seed-label">Seed <input id="seed-input" value="${esc(seed)}" size="8"></label>
    <button class="big-btn start-btn" data-action="start">🔦 LIGHT THE LAMP — START RUN</button>
    <p class="title-keys">Mouse or keys 1–5 select a card · click enemy to target · Enter ends turn · M mutes
    ${best ? `· Best score: <b>${best}</b>` : ''}</p>
  </main>`;
}

function endHtml(won) {
  const run = state.run;
  const score = runScore(run);
  const best = Math.max(score, Number(localStorage.getItem('tidebound-best') ?? 0));
  localStorage.setItem('tidebound-best', String(best));
  return overlayPanel(won ? '🗼 THE LAMP BURNS AGAIN' : '🌊 THE TIDE TAKES THE LIGHT',
    `<p class="panel-sub">${won
      ? 'Dawn breaks over a calm harbour. Ships turn toward your light, and the drowned things sink back to sleep.'
      : `The water closes over floor ${run.floor + 1}. Somewhere above, the great lamp goes dark — this time.`}</p>
     <div class="end-stats">
       <span>Score <b>${score}</b></span><span>Best <b>${best}</b></span>
       <span>Battles won <b>${run.battlesWon}</b></span><span>Elites <b>${run.elitesWon}</b></span>
       <span>Deck <b>${run.deck.length} cards</b></span><span>Relics <b>${run.relics.length}</b></span>
       <span>Seed <b>${esc(run.seed)}</b></span>
     </div>
     <button class="big-btn" data-action="restart">↻ NEW RUN</button>`, 'end-panel');
}

function panelHtml() {
  const run = state.run;
  if (panel.kind === 'rest') {
    const upgradable = run.deck.filter((c) => !c.upgraded);
    return overlayPanel('🕯 Lamp Room',
      `<p class="panel-sub">Dry socks, hot tea, a moment of quiet. Choose one:</p>
       <button class="big-btn" data-action="rest-heal">❤ Rest — heal ${Math.round(run.maxHp * CONFIG.restHealFraction)} HP (now ${run.hp}/${run.maxHp})</button>
       <p class="panel-sub">…or <b>upgrade a card</b> by lamplight:</p>
       <div class="deck-grid">${upgradable.map((c) => cardHtml(c, { action: 'rest-upgrade', small: true })).join('')}</div>`);
  }
  if (panel.kind === 'event') {
    const ev = panel.event;
    if (panel.result) return overlayPanel(`? ${esc(ev.title)}`,
      `<p class="panel-sub">${esc(panel.result)}</p><button class="big-btn" data-action="panel-close">Continue climbing</button>`);
    return overlayPanel(`? ${esc(ev.title)}`,
      `<p class="panel-sub">${esc(ev.text)}</p>` + ev.choices.map((c, i) =>
        `<button class="choice-btn" data-action="event-choice" data-index="${i}"><b>${esc(c.label)}</b><small>${esc(c.detail)}</small></button>`).join(''));
  }
  if (panel.kind === 'treasure') {
    const r = panel.relicId ? relicById[panel.relicId] : null;
    return overlayPanel('✦ Sunken Cache',
      `<p class="panel-sub">A brass-bound chest, miraculously dry inside.<br>
       🪙 +${panel.gold} gold${r ? `<br>${r.icon} <b>${esc(r.name)}</b> — ${esc(r.text)}` : ''}</p>
       <button class="big-btn" data-action="panel-close">Take it and climb</button>`);
  }
  if (panel.kind === 'shop') {
    const price = (id) => CONFIG.shopCardPrice[['common', 'uncommon', 'rare'].indexOf(cardById[id].rarity)];
    const cards = panel.stock.cards.map((c) => c.sold
      ? '<div class="sold-slot">SOLD</div>'
      : `<div class="shop-slot">${cardHtml({ uid: 0, id: c.id, upgraded: false }, { action: 'shop-card' })}
         <span class="price">🪙 ${price(c.id)}</span></div>`).join('');
    const r = panel.stock.relicId ? relicById[panel.stock.relicId] : null;
    return overlayPanel('⚖ The Smuggler',
      `<p class="panel-sub">"Everything fell off a boat, keeper." &nbsp; Your gold: <b>🪙 ${run.gold}</b></p>
       <div class="reward-cards">${cards}</div>
       <div class="shop-row">
         ${r && !panel.stock.relicSold ? `<button class="choice-btn" data-action="shop-relic">${r.icon} <b>${esc(r.name)}</b><small>${esc(r.text)} · 🪙 ${CONFIG.shopRelicPrice}</small></button>` : ''}
         ${panel.stock.potionId && !panel.stock.potionSold ? `<button class="choice-btn" data-action="shop-potion">${potionById[panel.stock.potionId].icon} <b>${esc(potionById[panel.stock.potionId].name)}</b><small>${esc(potionById[panel.stock.potionId].text)} · 🪙 ${CONFIG.shopPotionPrice}</small></button>` : ''}
         ${!panel.stock.removed ? `<button class="choice-btn" data-action="shop-remove">🗑 <b>Scuttle a card</b><small>Remove a card from your deck · 🪙 ${CONFIG.shopRemovePrice}</small></button>` : ''}
       </div>
       ${panel.removing ? `<p class="panel-sub">Click a card to remove it forever:</p>
         <div class="deck-grid">${run.deck.map((c) => cardHtml(c, { action: 'shop-remove-card', small: true })).join('')}</div>` : ''}
       <button class="big-btn ghost" data-action="panel-close">Leave the shop</button>`, 'shop-panel');
  }
  return '';
}

function startRun(seed) {
  state = { screen: 'map', run: createRun(seed), combat: null, selectedIndex: -1,
    floaters: [], shake: false, message: 'The stairwell is flooded. Pick a glowing room to begin the climb.' };
  panel = null;
  sfx.reward();
  render();
}

function enterRoom(nodeId) {
  const run = state.run;
  const result = enterNode(run, nodeId);
  if (!result) return;
  currentNodeType = result.node.type;
  sfx.click();
  if (result.kind === 'combat') {
    state.combat = startCombat({ deck: run.deck, enemyIds: result.enemyIds, rng: run.rng,
      floor: result.node.floor, relics: run.relics, playerHp: run.hp, playerMaxHp: run.maxHp });
    state.screen = 'combat';
    state.selectedIndex = -1;
    state.message = '';
  } else if (result.kind === 'rest') panel = { kind: 'rest' };
  else if (result.kind === 'event') panel = { kind: 'event', event: rollEvent(run) };
  else if (result.kind === 'treasure') {
    panel = { kind: 'treasure', gold: run.rng.int(30, 55), relicId: rollRelic(run) };
    run.gold += panel.gold;
    if (panel.relicId) gainRelic(run, panel.relicId);
    sfx.reward();
  } else if (result.kind === 'shop') {
    panel = { kind: 'shop', stock: makeShopStock(run) };
  }
  render();
}

function makeShopStock(run) {
  // local import-free stock builder (run.js shopStock shape)
  const cards = [];
  const seen = new Set();
  while (cards.length < 4) {
    const id = run.rng.pick(Object.keys(cardById).filter((k) => !['harpoon', 'oilskin', 'kindle'].includes(k)));
    if (!seen.has(id)) { seen.add(id); cards.push({ id, sold: false }); }
  }
  return { cards, relicId: rollRelic(run), potionId: rollPotion(run) };
}

function floatersFromEvents(events) {
  const floaters = [];
  let shake = false;
  const enemyX = (uid) => {
    const idx = state.combat.enemies.findIndex((e) => e.uid === uid);
    const n = state.combat.enemies.length;
    return 62 + idx * (26 / Math.max(1, n)) + (Math.random() * 4 - 2);
  };
  for (const e of events) {
    if (e.type === 'damage') floaters.push({ x: enemyX(e.target), y: 30 + Math.random() * 8, text: `-${e.amount}`, cls: e.amount >= 12 ? 'big' : '' });
    if (e.type === 'burn-tick') floaters.push({ x: enemyX(e.target), y: 24, text: `🔥-${e.amount}`, cls: 'burn' });
    if (e.type === 'player-damage' && e.amount > 0) { floaters.push({ x: 17, y: 34, text: `-${e.amount}`, cls: 'hurt' }); if (e.amount >= 10) shake = true; }
    if (e.type === 'block') floaters.push({ x: 17, y: 44, text: `🛡+${e.amount}`, cls: 'block' });
    if (e.type === 'heal') floaters.push({ x: 17, y: 40, text: `❤+${e.amount}`, cls: 'heal' });
    if (e.type === 'status') floaters.push({ x: enemyX(e.target), y: 20, text: `${e.status} +${e.amount}`, cls: 'status-f' });
  }
  state.floaters = floaters;
  state.shake = shake;
  if (floaters.length) setTimeout(() => { state.floaters = []; state.shake = false; if (state.screen === 'combat') render(); }, 950);
}

function soundFromEvents(events) {
  if (events.some((e) => e.type === 'victory')) sfx.victory();
  else if (events.some((e) => e.type === 'defeat')) sfx.defeat();
  else if (events.some((e) => e.type === 'player-damage' && e.amount > 0)) sfx.hurt();
  else if (events.some((e) => e.type === 'damage')) sfx.hit(events.some((e) => e.type === 'damage' && e.amount >= 12));
  else if (events.some((e) => e.type === 'block')) sfx.block();
  else if (events.some((e) => e.type === 'heal')) sfx.heal();
  else sfx.card();
}

function afterCombatAction(events) {
  const { run, combat } = state;
  run.hp = combat.player.hp;
  run.maxHp = combat.player.maxHp;
  floatersFromEvents(events);
  soundFromEvents(events);
  state.selectedIndex = -1;
  if (combat.over && !combat.won) {
    run.finished = true;
    setTimeout(() => { state.screen = 'defeat'; render(); }, 700);
  } else if (combat.over && combat.won) {
    run.battlesWon += 1;
    if (currentNodeType === 'elite') run.elitesWon += 1;
    if (currentNodeType === 'boss') {
      run.won = true; run.finished = true;
      setTimeout(() => { state.screen = 'victory'; render(); }, 800);
    } else {
      state.rewards = battleRewards(run, currentNodeType);
      setTimeout(() => { state.screen = 'reward'; render(); }, 650);
    }
  }
  render();
}

function tryPlayCard(index, targetUid) {
  const { combat } = state;
  const card = combat.hand[index];
  if (!card) return;
  const view = cardView(card);
  if (view.cost > combat.player.energy) { sfx.click(); return; }
  if (view.target === 'enemy' && !targetUid) {
    state.selectedIndex = state.selectedIndex === index ? -1 : index;
    sfx.click(); render(); return;
  }
  state.run.cardsPlayed += 1;
  afterCombatAction(playCard(combat, index, targetUid));
}

app.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const run = state.run;
  if (action === 'start') startRun(document.getElementById('seed-input')?.value || '1');
  else if (action === 'restart') { state.screen = 'title'; render(); }
  else if (action === 'mute') { el.textContent = toggleMute() ? '🔇' : '🔊'; }
  else if (action === 'node' && state.screen === 'map' && !panel) {
    const reachable = run.currentNodeId
      ? run.map.byId[run.currentNodeId].next : run.map.floors[0].map((n) => n.id);
    if (reachable.includes(el.dataset.id)) enterRoom(el.dataset.id);
  }
  else if (action === 'card' && state.screen === 'combat') tryPlayCard(Number(el.dataset.index));
  else if (action === 'enemy' && state.screen === 'combat' && state.selectedIndex >= 0) {
    tryPlayCard(state.selectedIndex, Number(el.dataset.uid));
  }
  else if (action === 'end-turn' && state.screen === 'combat') {
    sfx.turn();
    afterCombatAction(endPlayerTurn(state.combat));
  }
  else if (action === 'potion' && state.screen === 'combat') {
    const [potionId] = run.potions.splice(Number(el.dataset.index), 1);
    if (potionId) afterCombatAction(usePotion(state.combat, potionId));
  }
  else if (action === 'reward-card' || action === 'reward-skip') {
    applyBattleRewards(run, state.rewards, action === 'reward-card' ? el.dataset.cardId : null);
    state.screen = 'map'; state.combat = null;
    state.message = 'Spoils stowed. The water is rising — climb.';
    sfx.reward(); render();
  }
  else if (action === 'rest-heal') {
    const healed = restHeal(run);
    panel = null; state.message = `You rest by the lamp and recover ${healed} HP.`;
    sfx.heal(); render();
  }
  else if (action === 'rest-upgrade') {
    upgradeCardInDeck(run, Number(el.dataset.uid));
    panel = null; state.message = 'The card gleams with fresh oil and intent.';
    sfx.reward(); render();
  }
  else if (action === 'event-choice') {
    panel.result = panel.event.choices[Number(el.dataset.index)].apply(run);
    if (run.hp <= 0) { run.finished = true; panel = null; state.screen = 'defeat'; }
    sfx.click(); render();
  }
  else if (action === 'panel-close') { panel = null; state.message = ''; render(); }
  else if (action === 'shop-card') {
    const slot = panel.stock.cards.find((c) => c.id === el.dataset.cardId && !c.sold);
    const price = CONFIG.shopCardPrice[['common', 'uncommon', 'rare'].indexOf(cardById[el.dataset.cardId].rarity)];
    if (slot && run.gold >= price) {
      run.gold -= price; slot.sold = true; run.deck.push(makeCard(slot.id)); sfx.reward();
    }
    render();
  }
  else if (action === 'shop-relic' && run.gold >= CONFIG.shopRelicPrice) {
    run.gold -= CONFIG.shopRelicPrice;
    gainRelic(run, panel.stock.relicId);
    panel.stock.relicSold = true; sfx.reward(); render();
  }
  else if (action === 'shop-potion' && run.gold >= CONFIG.shopPotionPrice
    && run.potions.length < CONFIG.potionSlots) {
    run.gold -= CONFIG.shopPotionPrice;
    run.potions.push(panel.stock.potionId);
    panel.stock.potionSold = true; sfx.reward(); render();
  }
  else if (action === 'shop-remove' && run.gold >= CONFIG.shopRemovePrice) {
    panel.removing = true; render();
  }
  else if (action === 'shop-remove-card') {
    run.gold -= CONFIG.shopRemovePrice;
    run.deck = run.deck.filter((c) => c.uid !== Number(el.dataset.uid));
    panel.stock.removed = true; panel.removing = false; sfx.click(); render();
  }
});

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'm' || ev.key === 'M') { toggleMute(); return; }
  if (state.screen !== 'combat') return;
  if (ev.key >= '1' && ev.key <= '9') tryPlayCard(Number(ev.key) - 1);
  else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); afterCombatAction(endPlayerTurn(state.combat)); }
  else if (ev.key === 'Escape') { state.selectedIndex = -1; render(); }
});

// Boot: screenshot state, direct seed, or title.
const shot = params.get('shot');
if (shot) {
  state = { floaters: [], shake: false, ...buildShotState(shot) };
  currentNodeType = shot === 'boss' ? 'boss' : 'battle';
  render();
} else {
  render();
}
