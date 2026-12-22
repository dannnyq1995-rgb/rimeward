import { ENEMIES } from '../../data/enemies.ts';
import { TOWERS } from '../../data/towers.ts';
import type { DamageType } from '../../data/types.ts';
import { computeDamage } from '../damage.ts';
import { releaseSlot } from '../pools.ts';
import { findTower } from '../rules.ts';
import { TICK_SECONDS } from '../time.ts';
import type { World } from '../world.ts';

export function moveProjectiles(world: World): void {
  const { enemies, projectiles: p } = world.state;
  for (let i = 0; i < p.end; i++) {
    if (p.alive[i] === 0) continue;
    const { projectile } = TOWERS[p.tower[i]!]!;
    const target = p.targetSlot[i]!;
    const targetAlive = enemies.alive[target] === 1 && enemies.uid[target] === p.targetUid[i];
    if (projectile.homing && targetAlive) {
      p.aimX[i] = enemies.x[target]!;
      p.aimZ[i] = enemies.z[target]!;
    }

    p.prevX[i] = p.x[i]!;
    p.prevZ[i] = p.z[i]!;
    p.prevProgress[i] = p.progress[i]!;
    const dx = p.aimX[i]! - p.x[i]!;
    const dz = p.aimZ[i]! - p.z[i]!;
    const left = Math.sqrt(dx * dx + dz * dz);
    const step = projectile.speed * TICK_SECONDS;
    if (left <= step) {
      p.x[i] = p.aimX[i]!;
      p.z[i] = p.aimZ[i]!;
      p.progress[i] = 1;
      impact(world, i, targetAlive);
      releaseSlot(p, i);
      continue;
    }
    p.x[i]! += (dx / left) * step;
    p.z[i]! += (dz / left) * step;
    p.progress[i]! += (1 - p.progress[i]!) * (step / left);
  }
}

function impact(world: World, slot: number, targetAlive: boolean): void {
  const { state, hash } = world;
  const p = state.projectiles;
  const tower = TOWERS[p.tower[slot]!]!;
  const { kind, splash } = tower.projectile;
  const x = p.x[slot]!;
  const z = p.z[slot]!;
  world.emit({ type: 'impact', kind, x, z, radius: splash });
  if (splash === 0) {
    if (targetAlive) damageEnemy(world, p.targetSlot[slot]!, slot, tower.damageType);
    return;
  }
  const count = hash.query(state.enemies, x, z, splash);
  for (let k = 0; k < count; k++) {
    const enemy = hash.found[k]!;
    if (!tower.hitsAir && ENEMIES[state.enemies.type[enemy]!]!.flying) continue;
    damageEnemy(world, enemy, slot, tower.damageType);
  }
}

function damageEnemy(world: World, slot: number, projectile: number, type: DamageType): void {
  const { state } = world;
  const { enemies, projectiles, stats } = state;
  const enemyType = enemies.type[slot]!;
  const data = ENEMIES[enemyType]!;
  const armor = data.armor + enemies.bonusArmor[slot]!;
  const full = computeDamage(projectiles.damage[projectile]!, type, data.armorType, armor);
  // Overkill does not count towards the statistics.
  const amount = Math.min(full, enemies.hp[slot]!);
  enemies.hp[slot]! -= full;
  enemies.lastHitTick[slot] = state.tick;

  const towerType = TOWERS[projectiles.tower[projectile]!]!.id;
  stats.damageByTower[towerType] = (stats.damageByTower[towerType] ?? 0) + amount;
  const tower = findTower(state, projectiles.towerUid[projectile]!);
  if (tower) tower.damageDealt += amount;

  const x = enemies.x[slot]!;
  const z = enemies.z[slot]!;
  world.emit({ type: 'hit', x, z, enemy: enemyType, amount: full });
  if (enemies.hp[slot]! > 0) return;

  const bounty = enemies.bounty[slot]!;
  state.gold += bounty;
  stats.goldEarned += bounty;
  stats.kills++;
  if (tower) tower.kills++;
  releaseSlot(enemies, slot);
  world.emit({ type: 'killed', x, z, enemy: enemyType, bounty });
}
