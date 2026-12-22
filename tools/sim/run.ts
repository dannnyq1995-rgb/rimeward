import { hashState } from '../../src/sim/hash.ts';
import { isRunning } from '../../src/sim/rules.ts';
import { Simulation } from '../../src/sim/step.ts';
import { Bot, type Strategy } from './bots.ts';

export interface WaveRecord {
  wave: number;
  leaks: number;
  lives: number;
  gold: number;
  /** Gold put into towers that still stand. */
  invested: number;
}

export interface RunResult {
  seed: number;
  won: boolean;
  wave: number;
  lives: number;
  ticks: number;
  hash: string;
  towers: number;
  damageByTower: Record<string, number>;
  waves: WaveRecord[];
  sim: Simulation;
}

/** One hour of game time. A run that takes longer is stuck. */
const MAX_TICKS = 30 * 3600;
const BOT_INTERVAL = 10;

export function playRun(map: string, seed: number, strategy: Strategy): RunResult {
  const sim = new Simulation(map, seed);
  const bot = new Bot(sim, strategy);
  const waves: WaveRecord[] = [];
  let leaksBefore = 0;
  const record = () => {
    const { state } = sim;
    waves.push({
      wave: state.wave,
      leaks: state.stats.leaks - leaksBefore,
      lives: state.lives,
      gold: state.gold,
      invested: state.towers.reduce((sum, t) => sum + t.invested, 0),
    });
    leaksBefore = state.stats.leaks;
  };

  while (isRunning(sim.state)) {
    if (sim.state.tick > MAX_TICKS)
      throw new Error(`Seed ${seed} is stuck in wave ${sim.state.wave}`);
    if (sim.state.tick % BOT_INTERVAL === 0) bot.act();
    sim.step();
    for (const event of sim.drainEvents()) {
      if (event.type === 'waveCleared' || (event.type === 'runEnded' && !event.won)) record();
      if (event.type === 'rejected') throw new Error(`Bot command rejected: ${event.reason}`);
    }
  }
  const { state } = sim;
  return {
    seed,
    won: state.phase === 'won',
    wave: state.wave,
    lives: state.lives,
    ticks: state.tick,
    hash: hashState(state),
    towers: state.towers.length,
    damageByTower: state.stats.damageByTower,
    waves,
    sim,
  };
}
