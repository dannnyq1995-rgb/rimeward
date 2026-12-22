# Combat math

Code: `src/sim/damage.ts`, tests: `tests/damage.test.ts`, numbers: `src/data/armor.ts` and
`src/data/balance.ts`.

## Order of operations

1. Base damage of the hit.
2. × type multiplier (damage type against armor type).
3. × armor multiplier (numeric armor, see below).
4. × (1 + sum of all additive bonuses).
5. × product of all multiplicative bonuses.
6. × critical multiplier.

Pure damage skips all steps and deals its base value. There is no rounding: hit points are
fractional and only displayed as whole numbers.

## Numeric armor

- Armor A ≥ 0: multiplier = 1 − 0.05A / (1 + 0.05A). 20 armor halves the damage.
- Armor A < 0: multiplier = 2 − 0.95^(−A). It approaches, but never reaches, double damage.

Armor auras add to A. Several auras of the same kind do not stack: the strongest counts.

## Slows

Only the strongest slow counts, and never more than 70%. Speed = base speed × (1 − slow).

## Splash

Every ground enemy whose center is within the splash radius takes full damage. Shells aim at the
spot where the target will be when they land, so a later slow or speed-up makes them miss.
