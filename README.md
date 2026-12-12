# Tidebound Deck

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/iskananik92-hub/tidebound-deck-20261212/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/iskananik92-hub/tidebound-deck-20261212/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

You are the last lighthouse keeper of a drowned coast. The tide brings things
that hate the light — drowned crabs, grave jellies, fog wraiths, and worse.
Climb a branching map of flooded rooms, build a deck of harpoons, lantern
fire and storm oil, collect relics, and relight the great lamp before
THE DROWNING STORM takes it for good.

A complete original roguelike deckbuilder in plain HTML/CSS/JS. No build
step, no network requests: open `game/index.html` in desktop Chrome and play.

## How to play

- **Map:** click a glowing room to climb. Rooms are battles, elites, lamp
  rooms (rest or upgrade a card), strange-tide events, a smuggler's shop,
  sunken caches, and the boss on floor 9.
- **Combat:** you have 3 Energy and draw 5 cards each turn. Enemies telegraph
  their **intent** above their heads — Attack, Multi-hit, Defend, Poison,
  Strength up, Summon — so every turn is a plan: block the big hit, soak the
  multi-hitter, expose then strike, stack Burn and let it tick.
- **Cards:** 30+ cards across common/uncommon/rare and attack/skill/power —
  damage, Block, draw, Energy, AoE, multi-hit, Burn, Soak (weak), Expose
  (vulnerable), Strength scaling, Exhaust and Retain. Win battles to draft
  1 of 3; elites also drop one of 10 relics. Two potion slots.
- **Runs** are seeded: add `?seed=7` to replay the same climb. Best score is
  kept in localStorage.

## Controls

- Mouse: click a card, then click an enemy to target it (self/AoE cards play
  immediately). Click END TURN when your plan is done.
- Keyboard: `1`–`5` select/play cards, `Enter`/`Space` end turn, `Esc`
  cancel targeting, `M` mute the synthesized sound.

## Layout

`game/src/` is split by job: `config` (tuning), `random` (seeded RNG),
`cards` (pool, relics, potions), `enemies` (intent cycles), `map`
(branching climb), `combat` (pure turn logic, no DOM), `run` (run state,
events, rewards), `render` (DOM + inline-SVG art), `audio` (WebAudio synth),
`shots` (screenshot states), `main` (boot/input/flow).
