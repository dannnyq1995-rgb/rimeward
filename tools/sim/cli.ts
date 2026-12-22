/**
 * Headless balance simulator.
 * npm run sim -- --map=frostmere --strategy=balanced --runs=20 --seed=1
 */
import { performance } from 'node:perf_hooks';
import { parseArgs } from 'node:util';
import { hashState } from '../../src/sim/hash.ts';
import { replay } from '../../src/sim/step.ts';
import { STRATEGIES, type Strategy } from './bots.ts';
import { summarize, writeReport } from './report.ts';
import { playRun } from './run.ts';

const { values } = parseArgs({
  options: {
    map: { type: 'string', default: 'frostmere' },
    strategy: { type: 'string', default: 'balanced' },
    runs: { type: 'string', default: '20' },
    seed: { type: 'string', default: '1' },
    smoke: { type: 'boolean', default: false },
  },
});

function fail(message: string): never {
  console.error(message);
  process.exit(2);
}

function integer(name: string, text: string, min: number): number {
  const n = Number(text);
  if (!Number.isInteger(n) || n < min)
    fail(`--${name} must be an integer >= ${min}, got "${text}"`);
  return n;
}

const strategy = STRATEGIES.find((s): s is Strategy => s === values.strategy);
if (!strategy) fail(`--strategy must be one of ${STRATEGIES.join(', ')}`);
const firstSeed = integer('seed', values.seed, 0);
const count = values.smoke ? 2 : integer('runs', values.runs, 1);

const started = performance.now();
const runs = Array.from({ length: count }, (_, i) => playRun(values.map, firstSeed + i, strategy));
const elapsed = performance.now() - started;
const ticks = runs.reduce((sum, r) => sum + r.ticks, 0);

// Every report also proves that a run can be rebuilt from its command log.
const first = runs[0]!;
const copy = replay(values.map, first.seed, first.sim.state.commandLog, first.ticks);
if (hashState(copy.state) !== first.hash) {
  console.error('Replay diverged from the original run.');
  process.exit(1);
}

const summary = summarize(`${values.map}, ${strategy} bot, ${count} runs`, runs);
console.log(summary);
console.log(`Replay of seed ${first.seed} identical: ${first.hash}`);
console.log(
  `${ticks} ticks in ${elapsed.toFixed(0)} ms (${((elapsed / ticks) * 1000).toFixed(1)} µs per tick)`,
);
if (!values.smoke) {
  const dir = 'artifacts/sim';
  writeReport(dir, `${values.map}-${strategy}`, summary, runs);
  console.log(`Report: ${dir}/${values.map}-${strategy}.md`);
}
