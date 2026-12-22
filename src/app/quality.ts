import type { Quality } from '../render/renderer.ts';
import { FrameStats } from './frameStats.ts';

/** Anything longer was a hidden tab or a hiccup, not a slow computer. */
const STALL_MS = 400;
const SLOW_MS = 30;
const WINDOW = 90;

/**
 * Shortest time between two drawn frames. Skipping whole display refreshes keeps the rhythm even:
 * 60 and 75 Hz screens draw every frame, 120 Hz and faster ones every second to fourth.
 */
export const frameGap = (quality: Quality, playing: boolean): number =>
  quality === 'high' && playing ? 12.5 : 30;

/** Watches high quality play and tells when the computer cannot keep up. */
export class SlowFrames {
  private readonly recent = new FrameStats(WINDOW);

  /** Returns true once the last frames were too slow on average. */
  add(ms: number): boolean {
    if (ms > STALL_MS) return false;
    this.recent.add(ms);
    return this.recent.count === WINDOW && this.recent.average > SLOW_MS;
  }
}
