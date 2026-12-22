import { ENEMIES } from '../data/enemies.ts';
import { TOWERS } from '../data/towers.ts';
import { FrameStats } from './frameStats.ts';
import type { Game } from './game.ts';

export const BENCH_PREFIX = 'BENCH ';

const TOWER_COUNT = 60;
const ENEMY_COUNT = 300;

/**
 * Stress scene of section 20: 60 towers firing at 300 enemies while the camera pans.
 * Logs one JSON line at the end.
 */
export function runBenchmark(game: Game, seconds: number): void {
  game.startRun(game.map.id, 1);
  fillMap(game);
  const frames = new FrameStats(Infinity);
  let peakProjectiles = 0;
  let start: number | undefined;
  let last = 0;
  const tick = (now: number) => {
    if (start === undefined) start = now;
    else frames.add(now - last);
    last = now;
    const { state } = game.sim;
    peakProjectiles = Math.max(peakProjectiles, state.projectiles.end);
    // Replace the fallen, so the load stays constant.
    const missing = ENEMY_COUNT - state.enemies.end;
    if (missing > 20) spawnMix(game, missing);
    state.lives = 20;

    const t = (now - start) / 1000;
    if (t < seconds) {
      game.rig.moveTo(Math.sin(t * 0.7) * 16, Math.cos(t * 0.5) * 10);
      requestAnimationFrame(tick);
      return;
    }
    const round = (n: number) => Math.round(n * 1000) / 1000;
    const result = {
      scene: 'stress',
      seconds: round(t),
      frames: frames.count,
      avgFrameMs: round(frames.average),
      p95FrameMs: round(frames.percentile(0.95)),
      avgSimTickMs: round(game.simTimes.average),
      p95SimTickMs: round(game.simTimes.percentile(0.95)),
      towers: state.towers.length,
      enemies: state.enemies.end,
      peakProjectiles,
      ...game.renderer.stats,
    };
    console.log(BENCH_PREFIX + JSON.stringify(result));
  };
  requestAnimationFrame(tick);
}

function fillMap(game: Game): void {
  const { sim, map } = game;
  const { grid, path } = sim.world;
  sim.send({ type: 'cheat', cheat: { type: 'gold', amount: 1_000_000 } });
  let built = 0;
  for (let row = 1; row < map.rows && built < TOWER_COUNT; row++) {
    for (let col = row % 2; col < map.cols && built < TOWER_COUNT; col += 2) {
      const [x, z] = [(col - map.cols / 2 + 0.5) * 2, (row - map.rows / 2 + 0.5) * 2];
      if (!grid.isOpen(col, row) || path.distanceTo(x, z) > 5) continue;
      sim.send({ type: 'build', tower: TOWERS[built % TOWERS.length]!.id, col, row });
      built++;
    }
  }
  spawnMix(game, ENEMY_COUNT);
}

function spawnMix(game: Game, total: number): void {
  const count = Math.ceil(total / ENEMIES.length);
  for (const { id: enemy } of ENEMIES) {
    game.sim.send({ type: 'cheat', cheat: { type: 'spawn', enemy, count } });
  }
}
