import { FrameStats } from './frameStats.ts';
import type { Game } from './game.ts';

export const BENCH_PREFIX = 'BENCH ';

/**
 * Pans over the map and logs frame times as one JSON line.
 * M0 measures the static scene only. The section 20 stress load (300 enemies,
 * 500 projectiles, 60 towers) can be added once those exist.
 */
export function runBenchmark(game: Game, seconds: number): void {
  const frames = new FrameStats(Infinity);
  let start: number | undefined;
  let last = 0;
  const tick = (now: number) => {
    if (start === undefined) start = now;
    else frames.add(now - last);
    last = now;
    const t = (now - start) / 1000;
    if (t < seconds) {
      game.rig.moveTo(Math.sin(t * 0.7) * 16, Math.cos(t * 0.5) * 10);
      requestAnimationFrame(tick);
      return;
    }
    const round = (n: number) => Math.round(n * 100) / 100;
    const result = {
      scene: 'static-map',
      seconds: round(t),
      frames: frames.count,
      avgFrameMs: round(frames.average),
      p95FrameMs: round(frames.percentile(0.95)),
      ...game.renderer.stats,
    };
    console.log(BENCH_PREFIX + JSON.stringify(result));
  };
  requestAnimationFrame(tick);
}
