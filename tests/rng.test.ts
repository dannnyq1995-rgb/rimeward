import { describe, expect, it } from 'vitest';
import { createRng, createStreams, nextFloat, nextInt, STREAM_NAMES } from '../src/sim/rng.ts';

const draw = (seed: number, n: number) => {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => nextFloat(rng));
};

describe('rng', () => {
  it('repeats the same sequence for the same seed', () => {
    expect(draw(42, 50)).toEqual(draw(42, 50));
    expect(draw(42, 50)).not.toEqual(draw(43, 50));
  });

  it('is roughly uniform in [0, 1)', () => {
    const values = draw(7, 20_000);
    expect(Math.min(...values)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...values)).toBeLessThan(1);
    expect(values.reduce((a, b) => a + b) / values.length).toBeCloseTo(0.5, 1);
  });

  it('draws integers over the full inclusive range', () => {
    const rng = createRng(1);
    const seen = new Set(Array.from({ length: 500 }, () => nextInt(rng, 2, 5)));
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });

  it('gives every system its own independent stream', () => {
    const a = createStreams(9);
    const b = createStreams(9);
    expect(new Set(STREAM_NAMES.map((n) => a[n].state)).size).toBe(STREAM_NAMES.length);
    for (let i = 0; i < 10; i++) nextFloat(a.shop);
    expect(nextFloat(a.combat)).toBe(nextFloat(b.combat));
  });
});
