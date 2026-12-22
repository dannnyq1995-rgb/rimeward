import { z } from 'zod';
import { ENEMIES } from './enemies.ts';
import { MAPS } from './maps/index.ts';
import { TOWERS } from './towers.ts';
import { ARMOR_TYPES, DAMAGE_TYPES } from './types.ts';

const positive = z.number().positive();
const fraction = z.number().min(0).max(1);
const id = z.string().regex(/^[a-z][a-z0-9_]*$/);

const towerSchema = z
  .strictObject({
    id,
    name: z.string().min(1),
    description: z.string().min(1),
    cost: positive.int(),
    damageType: z.enum(DAMAGE_TYPES),
    hitsAir: z.boolean(),
    projectile: z.strictObject({
      kind: z.enum(['bolt', 'shell', 'shard']),
      speed: positive,
      homing: z.boolean(),
      splash: z.number().min(0),
    }),
    minRange: z.number().min(0),
    slowAura: z.array(fraction).optional(),
    tiers: z
      .array(z.strictObject({ damage: positive, interval: positive, range: positive }))
      .length(3),
  })
  .refine((t) => !t.slowAura || t.slowAura.length === t.tiers.length, 'one slowAura per tier')
  .refine((t) => t.tiers.every((tier) => tier.range > t.minRange), 'range must exceed minRange');

const enemySchema = z.strictObject({
  id,
  name: z.string().min(1),
  faction: z.string().min(1),
  description: z.string().min(1),
  armorType: z.enum(ARMOR_TYPES),
  armor: z.number(),
  hp: positive,
  speed: positive,
  bounty: z.number().min(0),
  livesCost: positive.int(),
  flying: z.boolean(),
  size: positive,
  abilities: z.array(
    z.strictObject({ type: z.literal('armorAura'), radius: positive, armor: positive }),
  ),
});

const knownEnemy = z
  .string()
  .refine((value) => ENEMIES.some((e) => e.id === value), 'unknown enemy id');

/** The palette is visual only and already checked by the compiler. */
const mapSchema = z.looseObject({
  id,
  cols: positive.int(),
  rows: positive.int(),
  waypoints: z.array(z.tuple([z.number(), z.number()])).min(2),
  roadWidth: positive,
  waves: z
    .array(
      z.strictObject({
        groups: z.array(z.strictObject({ enemy: knownEnemy, share: positive })).min(1),
        spacing: positive,
        mixed: z.boolean().optional(),
      }),
    )
    .min(1),
});

const unique = (items: readonly { id: string }[]) =>
  new Set(items.map((i) => i.id)).size === items.length;

/** Throws with a readable message when any content file is broken. */
export function validateContent(): void {
  z.array(towerSchema).refine(unique, 'duplicate tower id').parse(TOWERS);
  z.array(enemySchema).refine(unique, 'duplicate enemy id').parse(ENEMIES);
  z.record(z.string(), mapSchema).parse(MAPS);
}
