import { getTower, TOWERS } from '../../data/towers.ts';
import type { TowerData } from '../../data/types.ts';
import { sellRefund, upgradeCost } from '../economy.ts';
import { type PathPoint, tileToWorld } from '../path.ts';
import { claimSlot } from '../pools.ts';
import { findTower, isRunning, whyNotBuild, whyNotUpgrade } from '../rules.ts';
import type { Tower } from '../state.ts';
import { toTicks } from '../time.ts';
import type { World } from '../world.ts';
import { currentSpeed } from './movement.ts';
import { findTarget } from './targeting.ts';

export function buildTower(world: World, type: string, col: number, row: number): void {
  const { state } = world;
  const reason = TOWERS.some((t) => t.id === type)
    ? whyNotBuild(state, world.grid, type, col, row)
    : 'unknown';
  if (reason) return world.emit({ type: 'rejected', reason });
  const { cost } = getTower(type);
  const { x, z } = tileToWorld(world.map, [col, row]);
  const tower: Tower = {
    uid: state.nextUid++,
    type,
    tier: 1,
    col,
    row,
    x,
    z,
    cooldown: 0,
    aimX: x,
    aimZ: z + 1,
    lastShotTick: -1000,
    invested: 0,
    investedThisPhase: 0,
    damageDealt: 0,
    kills: 0,
  };
  pay(world, tower, cost);
  state.towers.push(tower);
  world.emit({ type: 'built', tower: tower.uid, x, z });
}

export function upgradeTower(world: World, uid: number): void {
  const tower = findTower(world.state, uid);
  const reason = tower ? whyNotUpgrade(world.state, tower) : 'unknown';
  if (!tower || reason) return world.emit({ type: 'rejected', reason: reason ?? 'unknown' });
  pay(world, tower, upgradeCost(tower.type, tower.tier)!);
  tower.tier++;
  world.emit({ type: 'upgraded', tower: uid, x: tower.x, z: tower.z });
}

export function sellTower(world: World, uid: number): void {
  const { state } = world;
  const tower = findTower(state, uid);
  if (!tower) return world.emit({ type: 'rejected', reason: 'unknown' });
  if (!isRunning(state)) return world.emit({ type: 'rejected', reason: 'notNow' });
  const refund = sellRefund(tower.invested, tower.investedThisPhase);
  state.gold += refund;
  state.stats.goldSpent -= refund;
  state.towers.splice(state.towers.indexOf(tower), 1);
  world.emit({ type: 'sold', x: tower.x, z: tower.z, refund });
}

function pay({ state }: World, tower: Tower, cost: number): void {
  state.gold -= cost;
  state.stats.goldSpent += cost;
  tower.invested += cost;
  if (state.phase === 'build') tower.investedThisPhase += cost;
}

export function fireTowers(world: World): void {
  for (const tower of world.state.towers) {
    if (tower.cooldown > 0) {
      tower.cooldown--;
      continue;
    }
    const data = getTower(tower.type);
    const target = findTarget(world, tower, data);
    if (target !== -1) shoot(world, tower, data, target);
  }
}

const landing: PathPoint = { x: 0, z: 0, dx: 0, dz: 0 };

function shoot(world: World, tower: Tower, data: TowerData, target: number): void {
  const { state } = world;
  const { enemies, projectiles } = state;
  const slot = claimSlot(projectiles);
  if (slot === -1) return; // Pool full: try again next tick.
  const stats = data.tiers[tower.tier - 1]!;

  let aimX = enemies.x[target]!;
  let aimZ = enemies.z[target]!;
  if (!data.projectile.homing) {
    // Lead the target: aim where it will be after the flight time.
    const distance = Math.sqrt((aimX - tower.x) ** 2 + (aimZ - tower.z) ** 2);
    const flight = distance / data.projectile.speed;
    const ahead = currentSpeed(enemies.type[target]!, enemies.slow[target]!) * flight;
    world.path.sample(Math.min(enemies.distance[target]! + ahead, world.gateAt), landing);
    aimX = landing.x - landing.dz * enemies.offset[target]!;
    aimZ = landing.z + landing.dx * enemies.offset[target]!;
  }

  projectiles.tower[slot] = TOWERS.indexOf(data);
  projectiles.towerUid[slot] = tower.uid;
  projectiles.damage[slot] = stats.damage;
  projectiles.targetSlot[slot] = target;
  projectiles.targetUid[slot] = enemies.uid[target]!;
  projectiles.aimX[slot] = aimX;
  projectiles.aimZ[slot] = aimZ;
  projectiles.x[slot] = projectiles.prevX[slot] = tower.x;
  projectiles.z[slot] = projectiles.prevZ[slot] = tower.z;
  projectiles.progress[slot] = projectiles.prevProgress[slot] = 0;

  tower.cooldown = toTicks(stats.interval) - 1;
  tower.aimX = aimX;
  tower.aimZ = aimZ;
  tower.lastShotTick = state.tick;
  world.emit({ type: 'shot', tower: tower.uid });
}
