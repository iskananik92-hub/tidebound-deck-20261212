// render.js — all DOM drawing: cards, enemies (inline SVG), map, HUD.
import { NODE_META, RARITY, STATUS_META } from './config.js';
import { cardView, describeEffects, relicById, potionById } from './cards.js';
import { nextReachable } from './run.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function enemyArt(art, hue) {
  const body = `hsl(${hue} 55% 42%)`, dark = `hsl(${hue} 60% 26%)`, glow = `hsl(${hue} 90% 68%)`;
  const eyes = (x1, x2, y) => `<circle cx="${x1}" cy="${y}" r="5" fill="#ffe9a8"/><circle cx="${x2}" cy="${y}" r="5" fill="#ffe9a8"/><circle cx="${x1}" cy="${y}" r="2.2" fill="#122"/><circle cx="${x2}" cy="${y}" r="2.2" fill="#122"/>`;
  const shapes = {
    crab: `<path d="M30 78 Q60 40 100 78 L92 104 Q60 118 38 104Z" fill="${body}"/><circle cx="18" cy="52" r="17" fill="${dark}"/><circle cx="112" cy="52" r="17" fill="${dark}"/><path d="M8 44 L26 56 M122 44 L104 56" stroke="${glow}" stroke-width="5"/><path d="M34 106 l-16 14 M50 112 l-8 16 M84 112 l8 16 M98 106 l16 14" stroke="${dark}" stroke-width="6" stroke-linecap="round"/>${eyes(52, 78, 72)}`,
    eel: `<path d="M14 104 Q44 40 78 66 Q104 86 116 30" fill="none" stroke="${body}" stroke-width="20" stroke-linecap="round"/><path d="M14 104 Q44 40 78 66 Q104 86 116 30" fill="none" stroke="${glow}" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 14"/><circle cx="116" cy="30" r="13" fill="${dark}"/><circle cx="112" cy="27" r="4" fill="#ffe9a8"/><path d="M122 36 l10 4 l-10 5" fill="#fff"/>`,
    jelly: `<path d="M28 66 Q30 22 65 20 Q100 22 102 66 Q84 56 65 66 Q46 56 28 66Z" fill="${body}" opacity=".92"/><path d="M40 66 q-6 34 4 52 M58 68 q-4 36 3 54 M76 68 q4 34-3 52 M92 66 q7 32-3 48" fill="none" stroke="${glow}" stroke-width="5" stroke-linecap="round"/>${eyes(52, 78, 48)}`,
    gull: `<ellipse cx="64" cy="76" rx="34" ry="26" fill="${body}"/><path d="M36 70 Q4 38 8 18 Q38 30 52 58Z" fill="${dark}"/><path d="M92 70 Q124 38 120 18 Q90 30 76 58Z" fill="${dark}"/><circle cx="64" cy="48" r="16" fill="${glow}"/><path d="M64 52 l22 6 l-22 7Z" fill="#ffb454"/>${eyes(58, 70, 44)}<path d="M54 102 l-4 18 M74 102 l4 18" stroke="#ffb454" stroke-width="4"/>`,
    brute: `<path d="M28 118 L36 52 Q64 30 94 52 L102 118Z" fill="${body}"/><circle cx="44" cy="66" r="10" fill="${dark}"/><circle cx="84" cy="60" r="12" fill="${dark}"/><circle cx="64" cy="88" r="11" fill="${dark}"/><path d="M30 78 L8 104 M100 78 L122 104" stroke="${dark}" stroke-width="13" stroke-linecap="round"/>${eyes(54, 76, 52)}<path d="M52 66 q13 8 26 0" stroke="#ffe9a8" stroke-width="4" fill="none"/>`,
    wraith: `<path d="M38 118 Q30 44 65 24 Q100 44 92 118 L78 104 L65 118 L52 104Z" fill="${body}" opacity=".88"/><ellipse cx="65" cy="56" rx="19" ry="23" fill="${dark}"/>${eyes(57, 73, 52)}<ellipse cx="65" cy="70" rx="6" ry="9" fill="#0b1620"/><path d="M38 84 Q16 92 12 108 M92 84 Q114 92 118 108" stroke="${glow}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    mother: `<ellipse cx="65" cy="76" rx="42" ry="40" fill="${body}"/><circle cx="40" cy="44" r="13" fill="${dark}"/><circle cx="90" cy="44" r="13" fill="${dark}"/><circle cx="65" cy="34" r="15" fill="${glow}"/>${eyes(52, 78, 70)}<path d="M44 92 q21 14 42 0" stroke="#ffe9a8" stroke-width="5" fill="none"/><path d="M28 96 q-16 16-8 30 M102 96 q16 16 8 30" stroke="${dark}" stroke-width="8" fill="none" stroke-linecap="round"/>`,
    kraken: `<path d="M34 74 Q36 26 65 24 Q94 26 96 74 Q80 62 65 74 Q50 62 34 74Z" fill="${body}"/><path d="M38 74 q-18 30-6 48 M54 78 q-8 34 4 48 M76 78 q8 34-4 48 M92 74 q18 30 6 48" fill="none" stroke="${dark}" stroke-width="10" stroke-linecap="round"/>${eyes(52, 78, 52)}<circle cx="65" cy="34" r="7" fill="${glow}"/>`,
    storm: `<path d="M20 92 Q10 40 52 30 Q60 8 84 22 Q118 30 110 84 Q96 70 82 86 Q66 68 50 86 Q34 70 20 92Z" fill="${dark}"/><path d="M30 96 q-8 22 6 34 M56 100 q-4 24 8 32 M84 98 q6 22-4 34 M104 90 q12 20 2 36" fill="none" stroke="${body}" stroke-width="9" stroke-linecap="round"/><circle cx="52" cy="56" r="7" fill="#ffd166"/><circle cx="80" cy="56" r="7" fill="#ffd166"/><path d="M66 66 L58 88 L70 88 L60 112" fill="none" stroke="#ffe27a" stroke-width="6" stroke-linejoin="round"/>`,
  };
  return `<svg viewBox="0 0 130 132" class="enemy-svg" aria-hidden="true">${shapes[art] ?? shapes.crab}</svg>`;
}

export function keeperArt() {
  return `<svg viewBox="0 0 130 150" class="keeper-svg" aria-hidden="true">
    <path d="M40 146 L48 70 Q65 58 82 70 L90 146Z" fill="#274b63"/>
    <path d="M48 70 L65 146 L82 70 L74 64 L65 96 L56 64Z" fill="#f2b04e"/>
    <circle cx="65" cy="44" r="19" fill="#e8b98a"/>
    <path d="M42 40 Q65 16 88 40 L92 32 Q65 6 38 32Z" fill="#17384d"/>
    <rect x="36" y="38" width="58" height="7" rx="3" fill="#ffb454"/>
    <path d="M86 82 L112 66" stroke="#e8b98a" stroke-width="9" stroke-linecap="round"/>
    <circle cx="116" cy="60" r="13" fill="#ffe9a8"/><circle cx="116" cy="60" r="20" fill="#ffcf6e" opacity=".28"/>
    <rect x="108" y="42" width="16" height="7" rx="2" fill="#8a5a24"/>
    <path d="M44 84 L26 108" stroke="#274b63" stroke-width="11" stroke-linecap="round"/>
  </svg>`;
}

export function cardHtml(card, opts = {}) {
  const v = cardView(card);
  const rarity = RARITY[v.rarity];
  const cls = ['card', `type-${v.type}`, opts.selected ? 'selected' : '',
    opts.unaffordable ? 'unaffordable' : '', opts.small ? 'card-small' : ''].join(' ');
  const style = opts.style ?? '';
  const keywords = [v.exhaust ? 'Exhaust.' : '', v.retain ? 'Retain.' : ''].filter(Boolean).join(' ');
  return `<button class="${cls}" style="--hue:${v.hue};--rarity:${rarity.color};${style}"
      data-action="${opts.action ?? 'card'}" data-uid="${v.uid}" data-index="${opts.index ?? ''}" data-card-id="${v.id}"
      title="${esc(v.displayName)} — ${esc(rarity.label)} ${v.type}">
    <span class="card-cost">${v.cost}</span>
    <span class="card-name">${esc(v.displayName)}</span>
    <span class="card-art">${v.glyph}</span>
    <span class="card-type">${v.type.toUpperCase()} · ${rarity.label}</span>
    <span class="card-text">${describeEffects(v.effects)} ${keywords}</span>
  </button>`;
}

function statusBadges(entity, isPlayer = false) {
  const out = [];
  if (entity.block > 0) out.push(`<span class="status st-block" title="${STATUS_META.block.hint}">🛡 ${entity.block}</span>`);
  if (entity.strength > 0) out.push(`<span class="status st-str" title="${STATUS_META.strength.hint}">💪 ${entity.strength}</span>`);
  if (entity.burn > 0) out.push(`<span class="status st-burn" title="${STATUS_META.burn.hint}">${isPlayer ? '☠' : '🔥'} ${entity.burn}</span>`);
  if (entity.soak > 0) out.push(`<span class="status st-soak" title="${STATUS_META.soak.hint}">💧 ${entity.soak}</span>`);
  if (!isPlayer && entity.expose > 0) out.push(`<span class="status st-expose" title="${STATUS_META.expose.hint}">◎ ${entity.expose}</span>`);
  return out.length ? `<div class="statuses">${out.join('')}</div>` : '';
}

export function hudHtml(run, extra = '') {
  const relics = run.relics.map((id) => {
    const r = relicById[id];
    return `<span class="relic" title="${esc(r.name)}: ${esc(r.text)}">${r.icon}</span>`;
  }).join('');
  return `<header class="hud">
    <div class="hud-brand">🗼 TIDEBOUND DECK</div>
    <div class="hud-stat hp" title="Health">❤ ${Math.max(0, run.hp)} / ${run.maxHp}</div>
    <div class="hud-stat gold" title="Gold">🪙 ${run.gold}</div>
    <div class="hud-stat" title="Floor">Floor ${Math.min(run.floor + 1, 9)} / 9</div>
    <div class="hud-stat" title="Cards in deck">🂠 Deck ${run.deck.length}</div>
    <div class="hud-relics">${relics || '<span class="hud-dim">no relics yet</span>'}</div>
    ${extra}
    <button class="hud-btn" data-action="mute" title="Mute (M)">🔊</button>
  </header>`;
}

export function drawCombat({ run, combat, selectedIndex = -1, floaters = [], shake = false }) {
  const p = combat.player;
  const hpPct = Math.max(0, (p.hp / p.maxHp) * 100);
  const enemies = combat.enemies.map((e) => {
    if (e.hp <= 0) return `<div class="enemy dead">${enemyArt(e.art, e.hue)}<div class="enemy-name">${esc(e.name)} — sunk</div></div>`;
    const pct = Math.max(0, (e.hp / e.maxHp) * 100);
    const intentKind = e.intent?.kind ?? 'attack';
    return `<button class="enemy ${e.boss ? 'boss' : ''} ${e.elite ? 'elite' : ''} ${selectedIndex >= 0 ? 'targetable' : ''}"
        data-action="enemy" data-uid="${e.uid}" title="${esc(e.name)} — click to target">
      <span class="intent intent-${intentKind}">${esc(e.intent?.label ?? '')}</span>
      ${enemyArt(e.art, e.hue)}
      <span class="enemy-name">${esc(e.name)}${e.enraged ? ' — ENRAGED' : ''}</span>
      <span class="hpbar"><span class="hpfill" style="width:${pct}%"></span><span class="hptext">${e.hp} / ${e.maxHp}</span></span>
      ${statusBadges(e)}
    </button>`;
  }).join('');

  const mid = (combat.hand.length - 1) / 2;
  const hand = combat.hand.map((card, i) => {
    const v = cardView(card);
    return cardHtml(card, {
      index: i, selected: i === selectedIndex, unaffordable: v.cost > p.energy,
      style: `transform:rotate(${(i - mid) * 4}deg) translateY(${Math.abs(i - mid) * 7}px);z-index:${i + 2}`,
    });
  }).join('');

  const pips = Array.from({ length: Math.max(p.maxEnergy, p.energy) }, (_, i) =>
    `<span class="pip ${i < p.energy ? 'on' : ''}"></span>`).join('');
  const potions = [0, 1].map((i) => {
    const id = run.potions[i];
    if (!id) return '<span class="potion empty" title="Empty potion slot">·</span>';
    const def = potionById[id];
    return `<button class="potion" data-action="potion" data-index="${i}" title="${esc(def.name)}: ${esc(def.text)}">${def.icon}</button>`;
  }).join('');
  const powers = combat.powersInPlay.length
    ? `<div class="powers">${combat.powersInPlay.map((v) => `<span class="power-chip" title="${esc(v.displayName)} in play">✦ ${esc(v.displayName)}</span>`).join('')}</div>` : '';
  const floaterHtml = floaters.map((f) =>
    `<span class="floater ${f.cls ?? ''}" style="left:${f.x}%;top:${f.y}%">${esc(f.text)}</span>`).join('');

  return `${hudHtml(run)}
  <main class="combat ${shake ? 'shake' : ''}">
    <div class="sea"></div><div class="moon"></div><div class="lighthouse-beam"></div>
    ${floaterHtml}
    <section class="player-side">
      ${keeperArt()}
      <div class="player-name">The Keeper</div>
      <div class="hpbar player-hp"><span class="hpfill" style="width:${hpPct}%"></span><span class="hptext">${Math.max(0, p.hp)} / ${p.maxHp}</span></div>
      ${statusBadges(p, true)}
      ${powers}
    </section>
    <section class="enemy-side">${enemies}</section>
    <div class="turn-banner">Turn ${combat.turn}${combat.enemies.some((e) => e.boss) ? ' · THE STORM' : ''}</div>
    <div class="pile pile-draw" title="Draw pile">🂠<b>DECK ${combat.drawPile.length}</b></div>
    <div class="pile pile-discard" title="Discard pile">♻<b>DISCARD ${combat.discardPile.length}</b></div>
    <div class="pile pile-exhaust" title="Exhausted cards">✦<b>EXHAUST ${combat.exhaustPile.length}</b></div>
    <div class="energy" title="Energy"><span class="energy-num">${p.energy}</span><span class="energy-max">/ ${p.maxEnergy}</span><span class="pips">${pips}</span><span class="energy-label">ENERGY</span></div>
    <div class="potions">${potions}</div>
    <button class="end-turn" data-action="end-turn">END TURN ⏎</button>
    <section class="hand">${hand || '<div class="hand-empty">No cards in hand</div>'}</section>
    <div class="combat-hint">${selectedIndex >= 0 ? 'Click an enemy to strike — Esc to cancel' : 'Click a card (or press 1–5), then click a target · Enter ends turn'}</div>
  </main>`;
}

export function drawMap(run, message = '') {
  const reachable = new Set(nextReachable(run));
  const W = 760, H = 560;
  const pos = (node) => ({
    x: 60 + node.x * (W - 120),
    y: H - 42 - (node.floor / 8) * (H - 128),
  });
  let lines = '';
  for (const node of run.map.nodes) {
    const a = pos(node);
    for (const nextId of node.next) {
      const b = pos(run.map.byId[nextId]);
      const taken = node.visited && run.map.byId[nextId].visited;
      const open = run.currentNodeId === node.id && reachable.has(nextId);
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="map-line ${taken ? 'taken' : ''} ${open ? 'open' : ''}"/>`;
    }
  }
  const nodes = run.map.nodes.map((node) => {
    const { x, y } = pos(node);
    const meta = NODE_META[node.type];
    const state = node.id === run.currentNodeId ? 'current'
      : reachable.has(node.id) ? 'reachable' : node.visited ? 'visited' : '';
    const r = node.type === 'boss' ? 30 : node.type === 'elite' ? 22 : 19;
    return `<g class="map-node ${state}" data-action="node" data-id="${node.id}" transform="translate(${x},${y})">
      <circle r="${r}" style="--node:${meta.color}"/><text class="node-icon" y="6">${meta.icon}</text>
      ${node.type === 'boss' ? '<text class="node-label boss-label" y="-40">BOSS</text>' : ''}
      ${state === 'current' ? '<text class="node-label" y="36">YOU</text>' : ''}
      <title>${meta.label} — floor ${node.floor + 1}</title></g>`;
  }).join('');
  const legend = Object.entries(NODE_META).map(([, m]) =>
    `<span class="legend-item"><span style="color:${m.color}">${m.icon}</span> ${m.label}</span>`).join('');
  const relicList = run.relics.length
    ? run.relics.map((id) => `<div class="side-relic">${relicById[id].icon} <b>${esc(relicById[id].name)}</b><small>${esc(relicById[id].text)}</small></div>`).join('')
    : '<div class="hud-dim">No relics yet — elites and caches hold them.</div>';

  return `${hudHtml(run)}
  <main class="map-screen">
    <section class="map-panel">
      <h2>🌊 The Flooded Climb <span>— choose your next room</span></h2>
      <svg viewBox="0 0 ${W} ${H}" class="map-svg">${lines}${nodes}</svg>
      <div class="legend">${legend}</div>
    </section>
    <aside class="side-panel">
      <h3>The Keeper</h3>
      <div class="side-stat">❤ HP <b>${Math.max(0, run.hp)} / ${run.maxHp}</b></div>
      <div class="side-stat">🪙 Gold <b>${run.gold}</b></div>
      <div class="side-stat">🂠 Deck <b>${run.deck.length} cards</b></div>
      <div class="side-stat">🧪 Potions <b>${run.potions.length} / 2</b></div>
      <div class="side-stat">⚔ Battles won <b>${run.battlesWon}</b></div>
      <h3>Relics</h3>${relicList}
      ${message ? `<p class="map-message">${esc(message)}</p>` : '<p class="map-message">Glowing rooms are reachable. The storm waits at the top.</p>'}
    </aside>
  </main>`;
}

export function overlayPanel(title, bodyHtml, cls = '') {
  return `<div class="overlay"><section class="panel ${cls}"><h2>${title}</h2>${bodyHtml}</section></div>`;
}

export function drawReward(run, rewards) {
  const cards = rewards.cardChoices.map((id) =>
    cardHtml({ uid: 0, id, upgraded: false }, { action: 'reward-card' })).join('');
  const extras = [
    `🪙 +${rewards.gold} gold`,
    rewards.relicId ? `${relicById[rewards.relicId].icon} Relic: <b>${esc(relicById[rewards.relicId].name)}</b> — ${esc(relicById[rewards.relicId].text)}` : '',
    rewards.potionId ? `${potionById[rewards.potionId].icon} Potion: <b>${esc(potionById[rewards.potionId].name)}</b>` : '',
  ].filter(Boolean).join('<br>');
  return overlayPanel('🏆 The tide recedes — spoils!',
    `<p class="panel-sub">${extras}</p>
     <p class="panel-sub"><b>Choose 1 card</b> to add to your deck:</p>
     <div class="reward-cards">${cards}</div>
     <button class="big-btn ghost" data-action="reward-skip">Skip card</button>`, 'reward-panel');
}
