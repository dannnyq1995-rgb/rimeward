/**
 * Headless simulator: npm run sim -- --map=frostmere --seed=1 --ticks=9000
 * M0 steps a world without towers or enemies. Bots and balance reports follow in M1.
 */
import { performance } from 'node:perf_hooks';
import { parseArgs } from 'node:util';
import { hashState } from '../../src/sim/hash.ts';
import { replay, Simulation, TICKS_PER_SECOND } from '../../src/sim/step.ts';

const { values } = parseArgs({
  options: {
    map: { type: 'string', default: 'frostmere' },
    seed: { type: 'string', default: '1' },
    ticks: { type: 'string', default: '9000' },
    smoke: { type: 'boolean', default: false },
  },
});

function positiveInt(name: string, text: string): number {
  const n = Number(text);
  if (!Number.isInteger(n) || n < 0) {
    console.error(`--${name} must be a non-negative integer, got "${text}"`);
    process.exit(2);
  }
  return n;
}

const seed = positiveInt('seed', values.seed);
const ticks = values.smoke ? 1800 : positiveInt('ticks', values.ticks);

const started = performance.now();
const sim = new Simulation(values.map, seed);
while (sim.state.tick < ticks) {
  if (sim.state.tick % (20 * TICKS_PER_SECOND) === 0) sim.send({ type: 'callWave' });
  sim.step();
}
const elapsed = performance.now() - started;
const hash = hashState(sim.state);
const replayed = hashState(replay(values.map, seed, sim.state.commandLog, ticks).state);

console.log(`map=${values.map} seed=${seed} ticks=${ticks} wave=${sim.state.wave}`);
console.log(`hash=${hash} replay=${replayed} time=${elapsed.toFixed(1)}ms`);
if (hash !== replayed) {
  console.error('Replay diverged from the original run.');
  process.exit(1);
}
