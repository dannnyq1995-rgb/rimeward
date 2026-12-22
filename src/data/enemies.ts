import type { EnemyData } from './types.ts';

const HOST = 'The Hollow Host';

export const ENEMIES: readonly EnemyData[] = [
  {
    id: 'frostling_runner',
    name: 'Frostling Runner',
    faction: HOST,
    description: 'Quick and frail. Slips past slow towers.',
    armorType: 'light',
    armor: 0,
    hp: 50,
    speed: 3.4,
    bounty: 5,
    livesCost: 1,
    flying: false,
    size: 0.45,
    abilities: [],
  },
  {
    id: 'bone_shambler',
    name: 'Bone Shambler',
    faction: HOST,
    description: 'The common dead of the frozen north.',
    armorType: 'medium',
    armor: 1,
    hp: 90,
    speed: 2,
    bounty: 6,
    livesCost: 1,
    flying: false,
    size: 0.55,
    abilities: [],
  },
  {
    id: 'ironhide_brute',
    name: 'Ironhide Brute',
    faction: HOST,
    description: 'Slow and massive. Bolts barely scratch it, magic and siege do.',
    armorType: 'heavy',
    armor: 4,
    hp: 240,
    speed: 1.3,
    bounty: 14,
    livesCost: 2,
    flying: false,
    size: 0.85,
    abilities: [],
  },
  {
    id: 'rimeguard_knight',
    name: 'Rimeguard Knight',
    faction: HOST,
    description: 'Its rune banner hardens the armor of every enemy nearby.',
    armorType: 'heavy',
    armor: 5,
    hp: 320,
    speed: 1.5,
    bounty: 18,
    livesCost: 2,
    flying: false,
    size: 0.7,
    abilities: [{ type: 'armorAura', radius: 3.5, armor: 3 }],
  },
];

const indexById = new Map(ENEMIES.map((e, i) => [e.id, i]));

/** Runs store enemies by index into ENEMIES, because their state lives in typed arrays. */
export function enemyIndex(id: string): number {
  const index = indexById.get(id);
  if (index === undefined) throw new Error(`Unknown enemy "${id}"`);
  return index;
}
