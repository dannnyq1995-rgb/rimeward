/** Global tuning values. Formulas that use them live in src/sim/economy.ts. */
export const BALANCE = {
  startGold: 250,
  startLives: 20,
  /** Build phase in seconds. The first wave waits for the player. */
  buildSeconds: 20,
  earlyCallGoldPerSecond: 2,

  hpGrowth: 1.115,
  bountyGrowth: 1.04,
  waveCount: { base: 8, perWave: 0.6, cap: 60 },
  clearBonus: { base: 25, perWave: 5 },

  /** Cost of tier 2 and 3 as a factor of the base cost. */
  upgradeCostFactors: [0.8, 1.4],
  refund: 0.7,
  /** Selling at a loss asks first when at least this much gold went into the tower. */
  confirmSellFrom: 200,

  armorPerPoint: 0.05,
  negativeArmorBase: 0.95,
  maxSlow: 0.7,

  /** Free space between the road's edge and a tower's center, in world units. */
  roadClearance: 0.9,
} as const;
