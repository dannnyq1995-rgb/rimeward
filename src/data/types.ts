export type TilePoint = readonly [col: number, row: number];

/** Colors are 0xRRGGBB. */
export interface MapPalette {
  fog: number;
  ground: number;
  groundStrokes: readonly number[];
  groundShade: number;
  road: number;
  roadEdge: number;
  cobbles: readonly number[];
  rock: number;
  rockTop: number;
  foliage: readonly number[];
  bark: number;
  keyLight: number;
  skyLight: number;
  bounceLight: number;
}

export interface MapData {
  id: string;
  name: string;
  tagline: string;
  cols: number;
  rows: number;
  /** Lane from the spawn to the gate. May start and end outside the grid. */
  waypoints: readonly TilePoint[];
  roadWidth: number;
  /** Lane distance from its start to the rift, and the radius kept free around it. */
  rift: { fromStart: number; clearance: number };
  /** Lane distance from the gate to the lane's end, and the radius kept free around it. */
  gate: { fromEnd: number; clearance: number };
  waves: readonly WaveData[];
  /** Seed for scenery only. It has no effect on the simulation. */
  scenerySeed: number;
  palette: MapPalette;
}

export const DAMAGE_TYPES = ['pierce', 'siege', 'magic', 'elemental', 'chaos', 'pure'] as const;
export type DamageType = (typeof DAMAGE_TYPES)[number];

export const ARMOR_TYPES = [
  'unarmored',
  'light',
  'medium',
  'heavy',
  'fortified',
  'spectral',
  'boss',
] as const;
export type ArmorType = (typeof ARMOR_TYPES)[number];

/** Distances in world units, times in seconds. */
export interface TowerTier {
  damage: number;
  interval: number;
  range: number;
}

export type ProjectileKind = 'bolt' | 'shell' | 'shard';

export interface TowerData {
  id: string;
  name: string;
  description: string;
  cost: number;
  damageType: DamageType;
  hitsAir: boolean;
  projectile: {
    kind: ProjectileKind;
    speed: number;
    /** Shells fly to a point on the ground, the others follow their target. */
    homing: boolean;
    /** Damage radius around the impact, 0 = only the target. */
    splash: number;
  };
  /** Targets closer than this cannot be hit. */
  minRange: number;
  /** Slow for every enemy in range, 0..1 per tier. Absent = no aura. */
  slowAura?: readonly number[];
  tiers: readonly TowerTier[];
}

export type EnemyAbility = { type: 'armorAura'; radius: number; armor: number };

export interface EnemyData {
  id: string;
  name: string;
  faction: string;
  description: string;
  armorType: ArmorType;
  armor: number;
  hp: number;
  speed: number;
  bounty: number;
  livesCost: number;
  flying: boolean;
  /** Body radius, for the model and for picking. */
  size: number;
  abilities: readonly EnemyAbility[];
}

export interface WaveGroup {
  enemy: string;
  /** Relative share of the wave's total count. */
  share: number;
}

export interface WaveData {
  groups: readonly WaveGroup[];
  /** Seconds between two spawns. */
  spacing: number;
  /** Groups mixed together instead of one after the other. */
  mixed?: boolean;
}
