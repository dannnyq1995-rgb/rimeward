import type { ArmorType, DamageType } from './types.ts';

/** Damage type against armor type. Pure damage ignores armor and has no row. */
export const TYPE_MULTIPLIERS: Record<Exclude<DamageType, 'pure'>, Record<ArmorType, number>> = {
  pierce: {
    unarmored: 1.5,
    light: 1.75,
    medium: 1,
    heavy: 0.7,
    fortified: 0.4,
    spectral: 0.5,
    boss: 0.8,
  },
  siege: {
    unarmored: 1.25,
    light: 0.8,
    medium: 1,
    heavy: 1.25,
    fortified: 1.75,
    spectral: 0.5,
    boss: 0.9,
  },
  magic: {
    unarmored: 1,
    light: 1.1,
    medium: 0.8,
    heavy: 1.75,
    fortified: 0.5,
    spectral: 1.5,
    boss: 0.85,
  },
  elemental: {
    unarmored: 1.1,
    light: 1,
    medium: 1.25,
    heavy: 0.9,
    fortified: 0.8,
    spectral: 1,
    boss: 0.9,
  },
  chaos: {
    unarmored: 1,
    light: 1,
    medium: 1,
    heavy: 1,
    fortified: 1,
    spectral: 1,
    boss: 1,
  },
};
