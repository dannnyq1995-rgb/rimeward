import type { LoggedCommand } from './commands.ts';
import { createStreams, type RngStreams } from './rng.ts';

/** The complete run state. Plain data only: it is hashed, and later saved mid-run. */
export interface RunState {
  mapId: string;
  seed: number;
  tick: number;
  /** Last started wave, 0 before the first one. */
  wave: number;
  rng: RngStreams;
  commandLog: LoggedCommand[];
}

export function createRunState(mapId: string, seed: number): RunState {
  return { mapId, seed, tick: 0, wave: 0, rng: createStreams(seed), commandLog: [] };
}
