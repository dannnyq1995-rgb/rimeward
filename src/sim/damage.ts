import { TYPE_MULTIPLIERS } from '../data/armor.ts';
import { BALANCE } from '../data/balance.ts';
import type { ArmorType, DamageType } from '../data/types.ts';

export interface DamageBonuses {
  /** Sum of all additive bonuses, 0.15 = +15%. */
  additive?: number;
  /** Product of all multiplicative bonuses. */
  multiplier?: number;
  crit?: number;
}

/** Share of damage that gets through a numeric armor value. Above 1 for negative armor. */
export function armorMultiplier(armor: number): number {
  if (armor >= 0) return 1 - (BALANCE.armorPerPoint * armor) / (1 + BALANCE.armorPerPoint * armor);
  return 2 - BALANCE.negativeArmorBase ** -armor;
}

/** Final damage. The order of operations is documented in docs/combat.md. */
export function computeDamage(
  base: number,
  damageType: DamageType,
  armorType: ArmorType,
  armor: number,
  { additive = 0, multiplier = 1, crit = 1 }: DamageBonuses = {},
): number {
  if (damageType === 'pure') return base;
  const typed = base * TYPE_MULTIPLIERS[damageType][armorType] * armorMultiplier(armor);
  return typed * (1 + additive) * multiplier * crit;
}
