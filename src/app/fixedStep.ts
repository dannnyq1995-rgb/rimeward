import type { Speed } from '../data/speeds.ts';
import { TICK_SECONDS } from '../sim/step.ts';

export const MAX_STEPS_PER_FRAME = 8;

/**
 * Turns real frame time into whole simulation ticks. Speed changes how many ticks run
 * per frame, never the tick length, so a run plays out the same at every speed.
 */
export class FixedStep {
  speed: Speed = 1;
  paused = false;
  private accumulator = 0;

  /** Returns how many ticks to run for this frame. */
  advance(realSeconds: number): number {
    if (this.paused) return 0;
    this.accumulator += realSeconds * this.speed;
    // The epsilon keeps rounding from delaying a tick that is due exactly now.
    const due = Math.floor(this.accumulator / TICK_SECONDS + 1e-9);
    if (due > MAX_STEPS_PER_FRAME) {
      // Too far behind: drop the backlog, otherwise each frame gets slower than the last.
      this.accumulator = 0;
      return MAX_STEPS_PER_FRAME;
    }
    this.accumulator = Math.max(0, this.accumulator - due * TICK_SECONDS);
    return due;
  }

  /** Position between the last two ticks (0..1), for render interpolation. */
  get alpha(): number {
    return Math.min(1, this.accumulator / TICK_SECONDS);
  }
}
