/** Everything the outside world (UI, bots, tests) can ask of the simulation. */
export type Command = { type: 'callWave' };

/** A command with the tick it was applied on. Seed + this log = a full replay. */
export interface LoggedCommand {
  tick: number;
  command: Command;
}
