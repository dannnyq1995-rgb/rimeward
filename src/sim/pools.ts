/**
 * Enemies and projectiles as struct-of-arrays. A slot is free when `alive` is 0. `uid` tells
 * apart two enemies that used the same slot one after the other.
 */
export const MAX_ENEMIES = 512;
export const MAX_PROJECTILES = 1024;

export interface EnemyPool {
  /** One past the highest slot in use. Loops stop here. */
  end: number;
  alive: Uint8Array;
  uid: Uint32Array;
  /** Index into ENEMIES. */
  type: Uint8Array;
  hp: Float64Array;
  maxHp: Float64Array;
  bounty: Uint32Array;
  /** Distance travelled along the lane. */
  distance: Float64Array;
  /** Sideways offset from the lane's center, so crowds do not walk in single file. */
  offset: Float64Array;
  x: Float64Array;
  z: Float64Array;
  prevX: Float64Array;
  prevZ: Float64Array;
  dirX: Float64Array;
  dirZ: Float64Array;
  /** Recomputed every tick from the auras in reach. */
  slow: Float64Array;
  bonusArmor: Float64Array;
  lastHitTick: Int32Array;
}

export interface ProjectilePool {
  end: number;
  alive: Uint8Array;
  /** Index into TOWERS. */
  tower: Uint8Array;
  towerUid: Uint32Array;
  damage: Float64Array;
  targetSlot: Int32Array;
  targetUid: Uint32Array;
  /** Where it is heading: the target's last known position, or a point on the ground. */
  aimX: Float64Array;
  aimZ: Float64Array;
  x: Float64Array;
  z: Float64Array;
  prevX: Float64Array;
  prevZ: Float64Array;
  /** Flight progress 0..1, for the arc. */
  progress: Float64Array;
  prevProgress: Float64Array;
}

export function createEnemyPool(): EnemyPool {
  const f64 = () => new Float64Array(MAX_ENEMIES);
  return {
    end: 0,
    alive: new Uint8Array(MAX_ENEMIES),
    uid: new Uint32Array(MAX_ENEMIES),
    type: new Uint8Array(MAX_ENEMIES),
    hp: f64(),
    maxHp: f64(),
    bounty: new Uint32Array(MAX_ENEMIES),
    distance: f64(),
    offset: f64(),
    x: f64(),
    z: f64(),
    prevX: f64(),
    prevZ: f64(),
    dirX: f64(),
    dirZ: f64(),
    slow: f64(),
    bonusArmor: f64(),
    lastHitTick: new Int32Array(MAX_ENEMIES),
  };
}

export function createProjectilePool(): ProjectilePool {
  const f64 = () => new Float64Array(MAX_PROJECTILES);
  return {
    end: 0,
    alive: new Uint8Array(MAX_PROJECTILES),
    tower: new Uint8Array(MAX_PROJECTILES),
    towerUid: new Uint32Array(MAX_PROJECTILES),
    damage: f64(),
    targetSlot: new Int32Array(MAX_PROJECTILES),
    targetUid: new Uint32Array(MAX_PROJECTILES),
    aimX: f64(),
    aimZ: f64(),
    x: f64(),
    z: f64(),
    prevX: f64(),
    prevZ: f64(),
    progress: f64(),
    prevProgress: f64(),
  };
}

/** Takes the lowest free slot, or returns -1 when the pool is full. */
export function claimSlot(pool: { end: number; alive: Uint8Array }): number {
  for (let i = 0; i < pool.end; i++) {
    if (pool.alive[i] === 0) {
      pool.alive[i] = 1;
      return i;
    }
  }
  if (pool.end === pool.alive.length) return -1;
  pool.alive[pool.end] = 1;
  return pool.end++;
}

export function releaseSlot(pool: { end: number; alive: Uint8Array }, slot: number): void {
  pool.alive[slot] = 0;
  while (pool.end > 0 && pool.alive[pool.end - 1] === 0) pool.end--;
}

/** Slot of a living enemy, or -1. */
export function findEnemy({ alive, uid, end }: EnemyPool, wanted: number): number {
  for (let i = 0; i < end; i++) if (alive[i] === 1 && uid[i] === wanted) return i;
  return -1;
}
