import { enemyIndex } from '../data/enemies.ts';
import type { Cheat } from './commands.ts';
import { createEnemyPool, createProjectilePool } from './pools.ts';
import { isRunning } from './rules.ts';
import { spawnEnemy } from './systems/waves.ts';
import type { World } from './world.ts';

/** Developer tools. They go through the command log, so cheated runs replay as well. */
export function applyCheat(world: World, cheat: Cheat): void {
  const { state } = world;
  if (!isRunning(state)) return world.emit({ type: 'rejected', reason: 'notNow' });
  switch (cheat.type) {
    case 'gold':
      state.gold += cheat.amount;
      break;
    case 'skipToWave':
      state.enemies = createEnemyPool();
      state.projectiles = createProjectilePool();
      state.spawnQueue = [];
      state.wave = Math.min(Math.max(Math.floor(cheat.wave), 1), world.map.waves.length) - 1;
      state.phase = 'build';
      state.buildTicks = -1;
      break;
    case 'spawn': {
      const lane = world.gateAt - world.spawnAt;
      for (let i = 0; i < cheat.count; i++) {
        const at = world.spawnAt + (lane * i) / cheat.count;
        if (spawnEnemy(world, enemyIndex(cheat.enemy), at) === -1) break;
      }
      break;
    }
  }
}
