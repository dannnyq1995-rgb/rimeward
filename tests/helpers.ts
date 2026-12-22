import type { Command } from '../src/sim/commands.ts';
import type { SimEvent } from '../src/sim/events.ts';
import { Simulation } from '../src/sim/step.ts';

export function newRun(seed = 1): Simulation {
  return new Simulation('frostmere', seed);
}

/** Sends commands, runs one tick and returns what happened. */
export function act(sim: Simulation, ...commands: Command[]): SimEvent[] {
  sim.drainEvents();
  commands.forEach((c) => sim.send(c));
  sim.step();
  return sim.drainEvents();
}

export function run(sim: Simulation, seconds: number): SimEvent[] {
  for (let i = 0; i < seconds * 30; i++) sim.step();
  return sim.drainEvents();
}

export const spawn = (enemy: string, count = 1): Command => ({
  type: 'cheat',
  cheat: { type: 'spawn', enemy, count },
});

export const gold = (amount: number): Command => ({
  type: 'cheat',
  cheat: { type: 'gold', amount },
});

/** An open tile next to the first stretch of road, and one far from any road. */
export const NEAR = { col: 6, row: 6 };
export const FAR = { col: 29, row: 1 };
