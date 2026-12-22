import { ENEMIES } from '../../data/enemies.ts';
import type { PathPoint } from '../path.ts';
import { releaseSlot } from '../pools.ts';
import { isRunning } from '../rules.ts';
import { TICK_SECONDS } from '../time.ts';
import type { World } from '../world.ts';

const point: PathPoint = { x: 0, z: 0, dx: 0, dz: 0 };

/** Derives an enemy's position from its lane distance and sideways offset. */
export function placeOnLane(world: World, slot: number): void {
  const { enemies } = world.state;
  world.path.sample(enemies.distance[slot]!, point);
  const offset = enemies.offset[slot]!;
  enemies.x[slot] = point.x - point.dz * offset;
  enemies.z[slot] = point.z + point.dx * offset;
  enemies.dirX[slot] = point.dx;
  enemies.dirZ[slot] = point.dz;
}

export const currentSpeed = (type: number, slow: number) => ENEMIES[type]!.speed * (1 - slow);

export function moveEnemies(world: World): void {
  const { state } = world;
  const { enemies } = state;
  for (let i = 0; i < enemies.end; i++) {
    if (enemies.alive[i] === 0) continue;
    enemies.prevX[i] = enemies.x[i]!;
    enemies.prevZ[i] = enemies.z[i]!;
    enemies.distance[i]! += currentSpeed(enemies.type[i]!, enemies.slow[i]!) * TICK_SECONDS;
    placeOnLane(world, i);
    if (enemies.distance[i]! >= world.gateAt) leak(world, i);
  }
}

function leak(world: World, slot: number): void {
  const { state } = world;
  const { enemies } = state;
  const type = enemies.type[slot]!;
  const lives = ENEMIES[type]!.livesCost;
  state.lives = Math.max(state.lives - lives, 0);
  state.stats.leaks++;
  world.emit({ type: 'leaked', x: enemies.x[slot]!, z: enemies.z[slot]!, enemy: type, lives });
  releaseSlot(enemies, slot);
  if (state.lives === 0 && isRunning(state)) {
    state.phase = 'lost';
    world.emit({ type: 'runEnded', won: false });
  }
}
