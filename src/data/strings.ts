/** All player-facing text. English only for now. */
export const STRINGS = {
  title: 'Rimeward',
  subtitle: 'Bastion of the Shattered Crown',
  resources: {
    gold: 'Gold',
    essence: 'Essence',
    embers: 'Embers',
    lives: 'Lives',
    wave: 'Wave',
  },
  notAvailableYet: 'Not available yet',
  speed: (value: number) => `Game speed ${value}x`,
  pause: 'Pause',
  resume: 'Resume',
  minimap: 'Minimap',
  commandCard: 'Command card',
  webglMissing:
    'Rimeward needs WebGL 2. Please enable hardware acceleration or try another browser.',
} as const;
