import type { TowerData, TowerTier } from './types.ts';

/** Each tier deals about 1.65 times the damage of the one before. */
const tier = (damage: number, interval: number, range: number): TowerTier => ({
  damage,
  interval,
  range,
});

/** Order = position in the build menu. */
export const TOWERS: readonly TowerData[] = [
  {
    id: 'arbalest',
    name: 'Arbalest Tower',
    description: 'Fast bolts at a single target. Strong against light armor, weak against heavy.',
    cost: 70,
    damageType: 'pierce',
    hitsAir: true,
    projectile: { kind: 'bolt', speed: 30, homing: true, splash: 0 },
    minRange: 0,
    tiers: [tier(14, 0.8, 8), tier(23, 0.8, 8.5), tier(38, 0.8, 9)],
  },
  {
    id: 'mortar',
    name: 'Siege Mortar',
    description: 'Slow shells that hit every ground enemy around the impact. Cannot fire up close.',
    cost: 120,
    damageType: 'siege',
    hitsAir: false,
    projectile: { kind: 'shell', speed: 13, homing: false, splash: 1.8 },
    minRange: 2.5,
    tiers: [tier(40, 2.5, 9), tier(66, 2.5, 9.5), tier(109, 2.5, 10)],
  },
  {
    id: 'frost',
    name: 'Frost Obelisk',
    description: 'Slows every enemy in range and fires magic shards that pierce heavy armor.',
    cost: 90,
    damageType: 'magic',
    hitsAir: true,
    projectile: { kind: 'shard', speed: 22, homing: true, splash: 0 },
    minRange: 0,
    slowAura: [0.25, 0.32, 0.4],
    tiers: [tier(10, 1.2, 6), tier(16.5, 1.2, 6.5), tier(27, 1.2, 7)],
  },
];

const byId = new Map(TOWERS.map((t) => [t.id, t]));

export function getTower(id: string): TowerData {
  const tower = byId.get(id);
  if (!tower) throw new Error(`Unknown tower "${id}"`);
  return tower;
}
