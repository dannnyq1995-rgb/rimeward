import { ENEMIES } from '../../data/enemies.ts';
import type { TowerData } from '../../data/types.ts';
import type { Tower } from '../state.ts';
import type { World } from '../world.ts';

/** The reachable enemy closest to the gate, or -1. Ties go to the one that spawned first. */
export function findTarget(world: World, tower: Tower, data: TowerData): number {
  const { hash } = world;
  const { enemies } = world.state;
  const count = hash.query(enemies, tower.x, tower.z, data.tiers[tower.tier - 1]!.range);
  let best = -1;
  for (let k = 0; k < count; k++) {
    const slot = hash.found[k]!;
    if (!data.hitsAir && ENEMIES[enemies.type[slot]!]!.flying) continue;
    if (data.minRange > 0) {
      const dx = enemies.x[slot]! - tower.x;
      const dz = enemies.z[slot]! - tower.z;
      if (dx * dx + dz * dz < data.minRange ** 2) continue;
    }
    if (best !== -1) {
      const lead = enemies.distance[slot]! - enemies.distance[best]!;
      if (lead < 0 || (lead === 0 && enemies.uid[slot]! > enemies.uid[best]!)) continue;
    }
    best = slot;
  }
  return best;
}
