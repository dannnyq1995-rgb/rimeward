/** Everything the outside world (UI, bots, tests) can ask of the simulation. */
export type Command =
  | { type: 'callWave' }
  | { type: 'build'; tower: string; col: number; row: number }
  | { type: 'upgrade'; tower: number }
  | { type: 'sell'; tower: number }
  /** Developer tools and tests only. */
  | { type: 'cheat'; cheat: Cheat };

export type Cheat =
  | { type: 'gold'; amount: number }
  /** Kills everything and makes `wave` the next one to start. */
  | { type: 'skipToWave'; wave: number }
  /** Spawns enemies spread over the whole lane. */
  | { type: 'spawn'; enemy: string; count: number };

/** A command with the tick it was applied on. Seed + this log = a full replay. */
export interface LoggedCommand {
  tick: number;
  command: Command;
}
