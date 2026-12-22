import { applyCheat } from './cheats.ts';
import type { Command, LoggedCommand } from './commands.ts';
import type { SimEvent } from './events.ts';
import { isRunning } from './rules.ts';
import type { RunState } from './state.ts';
import { moveEnemies } from './systems/movement.ts';
import { moveProjectiles } from './systems/projectiles.ts';
import { updateAuras } from './systems/status.ts';
import { buildTower, fireTowers, sellTower, upgradeTower } from './systems/towers.ts';
import { finishWave, startWave, updateWaves } from './systems/waves.ts';
import { createWorld, type World } from './world.ts';

export { TICK_SECONDS, TICKS_PER_SECOND } from './time.ts';

/** A run: its world plus the queues that connect it to the outside. */
export class Simulation {
  readonly world: World;
  private readonly pending: Command[] = [];
  private events: SimEvent[] = [];

  constructor(mapId: string, seed: number) {
    this.world = createWorld(mapId, seed, (event) => this.events.push(event));
  }

  get state(): RunState {
    return this.world.state;
  }

  /** Queues a command. It takes effect at the start of the next tick. */
  send(command: Command): void {
    this.pending.push(command);
  }

  /** Applies queued commands without advancing time, so the player can build while paused. */
  applyCommands(): void {
    for (const command of this.pending) {
      this.state.commandLog.push({ tick: this.state.tick, command });
      this.apply(command);
    }
    this.pending.length = 0;
  }

  step(): void {
    this.applyCommands();
    const { world, state } = this;
    if (isRunning(state)) {
      updateWaves(world);
      moveEnemies(world);
      world.hash.rebuild(state.enemies);
      updateAuras(world);
      fireTowers(world);
      moveProjectiles(world);
      finishWave(world);
    }
    state.tick++;
  }

  /** Returns the events since the last call. */
  drainEvents(): SimEvent[] {
    const drained = this.events;
    this.events = [];
    return drained;
  }

  private apply(command: Command): void {
    const { world } = this;
    switch (command.type) {
      case 'callWave':
        return startWave(world);
      case 'build':
        return buildTower(world, command.tower, command.col, command.row);
      case 'upgrade':
        return upgradeTower(world, command.tower);
      case 'sell':
        return sellTower(world, command.tower);
      case 'cheat':
        return applyCheat(world, command.cheat);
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
  const feed = () => {
    for (let entry = log[next]; entry?.tick === sim.state.tick; entry = log[++next]) {
      sim.send(entry.command);
    }
  };
  while (sim.state.tick < ticks) {
    feed();
    sim.step();
  }
  // Commands given while paused after the last tick.
  feed();
  sim.applyCommands();
  return sim;
}
