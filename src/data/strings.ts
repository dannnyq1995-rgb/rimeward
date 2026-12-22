import type { ArmorType, DamageType } from './types.ts';

const ARMOR: Record<ArmorType, string> = {
  unarmored: 'Unarmored',
  light: 'Light',
  medium: 'Medium',
  heavy: 'Heavy',
  fortified: 'Fortified',
  spectral: 'Spectral',
  boss: 'Boss',
};

const DAMAGE: Record<DamageType, string> = {
  pierce: 'Pierce',
  siege: 'Siege',
  magic: 'Magic',
  elemental: 'Elemental',
  chaos: 'Chaos',
  pure: 'Pure',
};

/** All player-facing text outside the content files. English only for now. */
export const STRINGS = {
  title: 'Rimeward',
  subtitle: 'Bastion of the Shattered Crown',
  intro: 'The Hollow Host marches on Frostmere Pass. Raise your towers, Warden, and hold the gate.',
  start: 'Defend the pass',
  controls: [
    ['Q W E', 'Choose a tower, click to build'],
    ['Shift', 'Hold to build several'],
    ['U / Del', 'Upgrade / sell the selected tower'],
    ['N', 'Call the next wave'],
    ['Arrows, wheel', 'Move and zoom the camera'],
    ['F1 F2 F3 / P', 'Speed / pause'],
  ],

  resources: { gold: 'Gold', lives: 'Lives', wave: 'Wave' },
  speed: (value: number) => `Game speed ${value}x`,
  pause: 'Pause',
  resume: 'Resume',
  paused: 'Paused',
  menu: 'Menu',
  restart: 'Start over',
  toTitle: 'Leave the pass',
  minimap: 'Minimap',
  commandCard: 'Command card',
  webglMissing:
    'Rimeward needs WebGL 2. Please enable hardware acceleration or try another browser.',

  softwareRendering:
    'Your browser is not using the graphics card, so the processor does all the work. ' +
    'Turn on hardware acceleration in the browser settings and restart the browser.',
  graphics: { high: 'Graphics: high', low: 'Graphics: low' },
  qualityLowered: 'Graphics lowered to keep the game smooth',

  callWave: 'Call wave',
  callFirstWave: 'Begin',
  nextWaveIn: (seconds: number) => `Next wave in ${seconds}s`,
  waitingForYou: 'Build, then begin',
  enemiesLeft: (count: number) => `${count} ${count === 1 ? 'enemy' : 'enemies'} left`,
  waveStarts: (wave: number) => `Wave ${wave}`,
  waveCleared: (wave: number, bonus: number) => `Wave ${wave} cleared: +${bonus} gold`,
  upcoming: 'Coming up',
  leaked: (name: string, lives: number) =>
    `${name} broke through: -${lives} ${lives === 1 ? 'life' : 'lives'}`,

  hintBuild: 'Pick a tower on the right and place it beside the road.',
  hintSelect: 'Click a tower or an enemy to inspect it.',
  tier: (tier: number) => `Tier ${tier}`,
  upgradeTo: (name: string, tier: number) => `Upgrade ${name} to tier ${tier}`,
  sell: 'Sell',
  sellHint: (refund: number) =>
    `Returns ${refund} gold. Gold spent in this build phase comes back in full, the rest at 70%.`,
  confirmSell: (refund: number) => `Sell for ${refund} gold? Press again to confirm`,
  stats: {
    damage: 'Damage',
    rate: 'Every',
    range: 'Range',
    dps: 'Damage/s',
    splash: 'Splash',
    slow: 'Slow',
    kills: 'Kills',
    dealt: 'Dealt',
    health: 'Health',
    armor: 'Armor',
    speed: 'Speed',
    bounty: 'Bounty',
    lives: 'Lives lost',
  },
  armorTypes: ARMOR,
  damageTypes: DAMAGE,
  armorAura: 'Armor aura',

  rejected: {
    blocked: 'You cannot build here',
    occupied: 'There is already a tower here',
    gold: 'Not enough gold',
    maxTier: 'Already at the highest tier',
    notNow: 'Not possible right now',
    unknown: 'That is no longer there',
  },

  victory: 'The pass holds',
  victoryText: 'The Hollow Host breaks against your towers. For now.',
  defeat: 'The gate has fallen',
  defeatText: (wave: number) => `The Hollow Host broke through in wave ${wave}.`,
  again: 'Defend again',
  summary: {
    kills: 'Enemies slain',
    leaks: 'Broke through',
    lives: 'Lives left',
    earned: 'Gold earned',
    spent: 'Gold spent',
    damage: 'Damage by tower',
  },
} as const;
