import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { TOWERS } from '../../src/data/towers.ts';
import type { RunResult } from './run.ts';

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / Math.max(values.length, 1);
const csv = (rows: (string | number | boolean)[][]) =>
  rows.map((r) => r.join(',')).join('\n') + '\n';
const percent = (n: number) => `${(n * 100).toFixed(0)}%`;

/** Share of all damage per tower type over all runs. */
export function damageShares(runs: RunResult[]): [string, number][] {
  const sums = TOWERS.map(
    (t) => [t.id, runs.reduce((s, r) => s + (r.damageByTower[t.id] ?? 0), 0)] as [string, number],
  );
  const total = sums.reduce((s, [, v]) => s + v, 0);
  return sums.map(([id, v]) => [id, total > 0 ? v / total : 0]);
}

export function summarize(title: string, runs: RunResult[]): string {
  const wins = runs.filter((r) => r.won).length;
  const lastWave = Math.max(...runs.map((r) => r.wave));
  const waveRows = Array.from({ length: lastWave }, (_, i) => {
    const records = runs.flatMap((r) => r.waves.filter((w) => w.wave === i + 1));
    const avg = (key: 'leaks' | 'lives' | 'gold' | 'invested') =>
      mean(records.map((r) => r[key])).toFixed(1);
    return `| ${i + 1} | ${records.length} | ${avg('leaks')} | ${avg('lives')} | ${avg('gold')} | ${avg('invested')} |`;
  });
  return [
    `# ${title}`,
    '',
    `- Wins: ${wins} of ${runs.length} (${percent(wins / runs.length)})`,
    `- Average wave reached: ${mean(runs.map((r) => r.wave)).toFixed(1)}`,
    `- Average lives left: ${mean(runs.map((r) => r.lives)).toFixed(1)}`,
    `- Average run time at 1x: ${(mean(runs.map((r) => r.ticks)) / 1800).toFixed(1)} min`,
    `- Damage share: ${damageShares(runs)
      .map(([id, share]) => `${id} ${percent(share)}`)
      .join(', ')}`,
    '',
    '| Wave | Runs | Leaks | Lives | Gold | Invested |',
    '| ---: | ---: | ---: | ---: | ---: | ---: |',
    ...waveRows,
    '',
  ].join('\n');
}

export function writeReport(dir: string, name: string, summary: string, runs: RunResult[]): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${name}.md`), summary);
  writeFileSync(
    join(dir, `${name}-runs.csv`),
    csv([
      ['seed', 'won', 'wave', 'lives', 'towers', 'ticks', 'hash'],
      ...runs.map((r) => [r.seed, r.won, r.wave, r.lives, r.towers, r.ticks, r.hash]),
    ]),
  );
  writeFileSync(
    join(dir, `${name}-waves.csv`),
    csv([
      ['seed', 'wave', 'leaks', 'lives', 'gold', 'invested'],
      ...runs.flatMap((r) =>
        r.waves.map((w) => [r.seed, w.wave, w.leaks, w.lives, w.gold, w.invested]),
      ),
    ]),
  );
}
