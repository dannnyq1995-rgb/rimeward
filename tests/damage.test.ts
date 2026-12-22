import { describe, expect, it } from 'vitest';
import { TYPE_MULTIPLIERS } from '../src/data/armor.ts';
import { armorMultiplier, computeDamage } from '../src/sim/damage.ts';

describe('armorMultiplier', () => {
  it.each([
    [0, 1],
    [1, 1 / 1.05],
    [4, 1 / 1.2],
    [20, 0.5],
    [-1, 1.05],
    [-10, 2 - 0.95 ** 10],
  ])('armor %s lets %s of the damage through', (armor, expected) => {
    expect(armorMultiplier(armor)).toBeCloseTo(expected, 10);
  });

  it('is continuous at 0 and never doubles damage', () => {
    expect(armorMultiplier(-1e-9)).toBeCloseTo(1, 6);
    expect(armorMultiplier(-1000)).toBeLessThanOrEqual(2);
  });
});

describe('computeDamage', () => {
  it('looks up the type table from the brief', () => {
    expect(TYPE_MULTIPLIERS.pierce.light).toBe(1.75);
    expect(TYPE_MULTIPLIERS.siege.fortified).toBe(1.75);
    expect(TYPE_MULTIPLIERS.magic.heavy).toBe(1.75);
    expect(TYPE_MULTIPLIERS.elemental.medium).toBe(1.25);
    expect(new Set(Object.values(TYPE_MULTIPLIERS.chaos))).toEqual(new Set([1]));
  });

  it('applies type, armor, additive, multiplicative and crit in the documented order', () => {
    const damage = computeDamage(100, 'magic', 'heavy', 20, {
      additive: 0.1 + 0.2,
      multiplier: 1.5 * 1.2,
      crit: 2,
    });
    expect(damage).toBeCloseTo(100 * 1.75 * 0.5 * 1.3 * 1.8 * 2, 8);
  });

  it('lets pure damage ignore everything', () => {
    expect(computeDamage(50, 'pure', 'fortified', 100, { multiplier: 3 })).toBe(50);
  });
});
