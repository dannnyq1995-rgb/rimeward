import { BALANCE } from '../data/balance.ts';
import type { LoggedCommand } from './commands.ts';
import {
  createEnemyPool,
  createProjectilePool,
  type EnemyPool,
  type ProjectilePool,
} from './pools.ts';
import { createStreams, type RngStreams } from './rng.ts';

export type Phase = 'build' | 'wave' | 'won' | 'lost';

export interface Tower {
  uid: number;
  /** Id in TOWERS. */
  type: string;
  /** 1 to 3. */
  tier: number;
  col: number;
  row: number;
  x: number;
  z: number;
  /** Ticks until the next shot. */
  cooldown: number;
  /** Last position it fired at, for turning the model. */
  aimX: number;
  aimZ: number;
  lastShotTick: number;
  /** All gold spent on it, and the part spent since the last wave ended. */
  invested: number;
  investedThisPhase: number;
  damageDealt: number;
  kills: number;
}

export interface RunStats {
  kills: number;
  leaks: number;
  goldEarned: number;
  goldSpent: number;
  /** Including towers sold since. */
  damageByTower: Record<string, number>;
}

/** The complete run state. Plain data only: it is hashed, and later saved mid-run. */
export interface RunState {
  mapId: string;
  seed: number;
  tick: number;
  phase: Phase;
  /** Last started wave, 0 before the first one. */
  wave: number;
  /** Ticks left in the build phase, or -1 while it waits for the player. */
  buildTicks: number;
  gold: number;
  lives: number;
  /** Enemy types still to spawn in this wave, next one first. */
  spawnQueue: number[];
  spawnCooldown: number;
  nextUid: number;
  towers: Tower[];
  enemies: EnemyPool;
  projectiles: ProjectilePool;
  stats: RunStats;
  rng: RngStreams;
  commandLog: LoggedCommand[];
}

export function createRunState(mapId: string, seed: number): RunState {
  return {
    mapId,
    seed,
    tick: 0,
    phase: 'build',
    wave: 0,
    buildTicks: -1,
    gold: BALANCE.startGold,
    lives: BALANCE.startLives,
    spawnQueue: [],
    spawnCooldown: 0,
    nextUid: 1,
    towers: [],
    enemies: createEnemyPool(),
    projectiles: createProjectilePool(),
    stats: { kills: 0, leaks: 0, goldEarned: 0, goldSpent: 0, damageByTower: {} },
    rng: createStreams(seed),
    commandLog: [],
  };
}
