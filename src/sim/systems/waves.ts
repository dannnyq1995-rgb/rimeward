import { BALANCE } from '../../data/balance.ts';
import { ENEMIES, enemyIndex } from '../../data/enemies.ts';
import type { MapData, WaveData } from '../../data/types.ts';
import { bountyFor, clearBonus, earlyCallBonus, enemyCount, hpMultiplier } from '../economy.ts';
import { claimSlot } from '../pools.ts';
import { nextFloat } from '../rng.ts';
import { toTicks } from '../time.ts';
import type { World } from '../world.ts';
import { placeOnLane } from './movement.ts';

export interface WaveEntry {
  /** Index into ENEMIES. */
  enemy: number;
  count: number;
}

/** Splits the wave's total over its groups. Every group gets at least one enemy. */
export function waveEntries(wave: WaveData, waveNumber: number): WaveEntry[] {
  const total = enemyCount(waveNumber);
  const shares = wave.groups.reduce((sum, g) => sum + g.share, 0);
  const entries = wave.groups.map((g) => ({
    enemy: enemyIndex(g.enemy),
    count: Math.max(1, Math.floor((total * g.share) / shares)),
  }));
  // Rounding leftovers go to the last group.
  const rest = total - entries.reduce((sum, e) => sum + e.count, 0);
  if (rest > 0) entries.at(-1)!.count += rest;
  return entries;
}

export function waveData(map: MapData, waveNumber: number): WaveData | undefined {
  return map.waves[waveNumber - 1];
}

/** Enemy types in spawn order. Mixed waves spread every group evenly over the wave. */
export function spawnOrder(wave: WaveData, waveNumber: number): number[] {
  const entries = waveEntries(wave, waveNumber);
  if (!wave.mixed) return entries.flatMap((e) => Array<number>(e.count).fill(e.enemy));
  return entries
    .flatMap((e, group) =>
      Array.from({ length: e.count }, (_, i) => ({ at: (i + 0.5) / e.count, group, ...e })),
    )
    .sort((a, b) => a.at - b.at || a.group - b.group)
    .map((e) => e.enemy);
}

export function startWave(world: World): void {
  const { state, map } = world;
  const next = waveData(map, state.wave + 1);
  if (state.phase !== 'build' || !next) {
    world.emit({ type: 'rejected', reason: 'notNow' });
    return;
  }
  const bonus = state.buildTicks > 0 ? earlyCallBonus(state.buildTicks) : 0;
  state.gold += bonus;
  state.stats.goldEarned += bonus;
  state.wave++;
  state.phase = 'wave';
  state.buildTicks = -1;
  state.spawnQueue = spawnOrder(next, state.wave);
  state.spawnCooldown = 0;
  for (const tower of state.towers) tower.investedThisPhase = 0;
  world.emit({ type: 'waveStarted', wave: state.wave, bonus });
}

/** Runs the build countdown and spawns the current wave. */
export function updateWaves(world: World): void {
  const { state, map } = world;
  if (state.phase === 'build') {
    if (state.buildTicks > 0) state.buildTicks--;
    if (state.buildTicks === 0) startWave(world);
    return;
  }
  if (state.phase !== 'wave' || state.spawnQueue.length === 0) return;
  if (state.spawnCooldown > 0) {
    state.spawnCooldown--;
    return;
  }
  if (spawnEnemy(world, state.spawnQueue[0]!, world.spawnAt) === -1) return; // Pool full: retry.
  state.spawnQueue.shift();
  state.spawnCooldown = toTicks(waveData(map, state.wave)!.spacing) - 1;
}

/** Returns the slot, or -1 when there is no room. */
export function spawnEnemy(world: World, type: number, distance: number): number {
  const { state } = world;
  const { enemies } = state;
  const slot = claimSlot(enemies);
  if (slot === -1) return -1;
  const data = ENEMIES[type]!;
  const wave = Math.max(state.wave, 1);
  enemies.uid[slot] = state.nextUid++;
  enemies.type[slot] = type;
  enemies.maxHp[slot] = data.hp * hpMultiplier(wave);
  enemies.hp[slot] = enemies.maxHp[slot]!;
  enemies.bounty[slot] = bountyFor(data.bounty, wave);
  enemies.distance[slot] = distance;
  const room = Math.max(world.map.roadWidth / 2 - 0.35 - data.size, 0);
  enemies.offset[slot] = (nextFloat(state.rng.spawns) * 2 - 1) * room;
  enemies.slow[slot] = 0;
  enemies.bonusArmor[slot] = 0;
  enemies.lastHitTick[slot] = -1000;
  placeOnLane(world, slot);
  enemies.prevX[slot] = enemies.x[slot]!;
  enemies.prevZ[slot] = enemies.z[slot]!;
  return slot;
}

/** Ends the wave once everything has spawned and is gone. */
export function finishWave(world: World): void {
  const { state, map } = world;
  if (state.phase !== 'wave' || state.spawnQueue.length > 0 || state.enemies.end > 0) return;
  const bonus = clearBonus(state.wave);
  state.gold += bonus;
  state.stats.goldEarned += bonus;
  world.emit({ type: 'waveCleared', wave: state.wave, bonus });
  if (state.wave >= map.waves.length) {
    state.phase = 'won';
    world.emit({ type: 'runEnded', won: true });
    return;
  }
  state.phase = 'build';
  state.buildTicks = toTicks(BALANCE.buildSeconds);
}
