import { BALANCE } from '../../data/balance.ts';
import { ENEMIES } from '../../data/enemies.ts';
import { getTower } from '../../data/towers.ts';
import type { World } from '../world.ts';

/** Recomputes slows and armor auras. The strongest of a kind counts, they never add up. */
export function updateAuras(world: World): void {
  const { enemies, towers } = world.state;
  const { hash } = world;
  enemies.slow.fill(0, 0, enemies.end);
  enemies.bonusArmor.fill(0, 0, enemies.end);

  for (const tower of towers) {
    const data = getTower(tower.type);
    const slow = data.slowAura?.[tower.tier - 1];
    if (slow === undefined) continue;
    const count = hash.query(enemies, tower.x, tower.z, data.tiers[tower.tier - 1]!.range);
    for (let k = 0; k < count; k++) applySlow(enemies.slow, hash.found[k]!, slow);
  }

  for (let i = 0; i < enemies.end; i++) {
    if (enemies.alive[i] === 0) continue;
    for (const ability of ENEMIES[enemies.type[i]!]!.abilities) {
      const count = hash.query(enemies, enemies.x[i]!, enemies.z[i]!, ability.radius);
      for (let k = 0; k < count; k++) {
        const slot = hash.found[k]!;
        // The bearer hardens its allies, not itself.
        if (slot === i) continue;
        enemies.bonusArmor[slot] = Math.max(enemies.bonusArmor[slot]!, ability.armor);
      }
    }
  }
}

export function applySlow(slows: Float64Array, slot: number, amount: number): void {
  slows[slot] = Math.min(Math.max(slows[slot]!, amount), BALANCE.maxSlow);
}
