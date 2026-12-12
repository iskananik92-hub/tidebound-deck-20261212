// config.js — every tuning number for Tidebound Deck in one place.
export const CONFIG = {
  playerMaxHp: 74,
  startGold: 55,
  energyPerTurn: 3,
  handSize: 5,
  floors: 8, // regular floors before the boss floor
  restHealFraction: 0.32,
  battleGold: [14, 26],
  eliteGold: [32, 48],
  cardRewardChoices: 3,
  potionSlots: 2,
  shopCardPrice: [45, 75, 110], // by rarity index common/uncommon/rare
  shopRelicPrice: 130,
  shopPotionPrice: 38,
  shopRemovePrice: 60,
};

export const RARITY = {
  common: { label: 'Common', color: '#b8c4c9', weight: 62 },
  uncommon: { label: 'Uncommon', color: '#57c7a3', weight: 28 },
  rare: { label: 'Rare', color: '#ffb454', weight: 10 },
};

export const NODE_META = {
  battle: { icon: '⚔', label: 'Flooded Room', color: '#7fd4c1' },
  elite: { icon: '☠', label: 'Elite Horror', color: '#ff7a6b' },
  rest: { icon: '🕯', label: 'Lamp Room', color: '#ffd98a' },
  event: { icon: '?', label: 'Strange Tide', color: '#c3a6ff' },
  shop: { icon: '⚖', label: 'Smuggler', color: '#8ecbff' },
  treasure: { icon: '✦', label: 'Sunken Cache', color: '#ffe27a' },
  boss: { icon: '♛', label: 'THE STORM', color: '#ff5d5d' },
};

export const STATUS_META = {
  burn: { icon: '🔥', label: 'Burn', hint: 'takes damage at turn start, then fades by 1' },
  soak: { icon: '💧', label: 'Soak', hint: 'deals 25% less damage' },
  expose: { icon: '◎', label: 'Expose', hint: 'takes 50% more damage' },
  strength: { icon: '💪', label: 'Strength', hint: 'attacks deal more damage' },
  block: { icon: '🛡', label: 'Block', hint: 'absorbs damage this turn' },
};
