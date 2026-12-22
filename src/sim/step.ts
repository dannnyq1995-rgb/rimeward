import { getMap } from '../data/maps/index.ts';
import type { Command, LoggedCommand } from './commands.ts';
import type { SimEvent } from './events.ts';
import { createRunState, type RunState } from './state.ts';

export const TICKS_PER_SECOND = 30;
export const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** A run: its state plus the queues that connect it to the outside. */
export class Simulation {
  readonly state: RunState;
  private readonly pending: Command[] = [];
  private events: SimEvent[] = [];

  constructor(mapId: string, seed: number) {
    this.state = createRunState(getMap(mapId).id, seed);
  }

  /** Queues a command. It takes effect at the start of the next tick. */
  send(command: Command): void {
    this.pending.push(command);
  }

  step(): void {
    for (const command of this.pending) {
      this.state.commandLog.push({ tick: this.state.tick, command });
      this.apply(command);
    }
    this.pending.length = 0;
    this.state.tick++;
  }

  /** Returns the events since the last call. */
  drainEvents(): SimEvent[] {
    const drained = this.events;
    this.events = [];
    return drained;
  }

  private apply(command: Command): void {
    switch (command.type) {
      case 'callWave':
        this.state.wave++;
        this.events.push({ type: 'waveStarted', wave: this.state.wave });
        break;
    }
  }
}

/** Rebuilds a run from its seed and command log. */
export function replay(
  mapId: string,
  seed: number,
  log: readonly LoggedCommand[],
  ticks: number,
): Simulation {
  const sim = new Simulation(mapId, seed);
  let next = 0;
  while (sim.state.tick < ticks) {
    for (let entry = log[next]; entry?.tick === sim.state.tick; entry = log[++next]) {
      sim.send(entry.command);
    }
    sim.step();
  }
  return sim;
}
