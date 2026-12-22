import { describe, expect, it } from 'vitest';
import { hashState } from '../src/sim/hash.ts';
import { nextFloat } from '../src/sim/rng.ts';
import { replay, Simulation } from '../src/sim/step.ts';

function scripted(seed: number): Simulation {
  const sim = new Simulation('frostmere', seed);
  for (let t = 0; t < 600; t++) {
    if (t === 20) sim.send({ type: 'build', tower: 'arbalest', col: 6, row: 6 });
    if (t === 50) sim.send({ type: 'callWave' });
    sim.step();
  }
  return sim;
}

describe('simulation', () => {
  it('is deterministic for the same seed and commands', () => {
    expect(hashState(scripted(5).state)).toBe(hashState(scripted(5).state));
    expect(hashState(scripted(5).state)).not.toBe(hashState(scripted(6).state));
  });

  it('can be replayed from its command log', () => {
    const sim = scripted(5);
    expect(sim.state.commandLog).toHaveLength(2);
    const copy = replay('frostmere', 5, sim.state.commandLog, sim.state.tick);
    expect(hashState(copy.state)).toBe(hashState(sim.state));
  });

  it('rejects an unknown map', () => {
    expect(() => new Simulation('nonsense', 1)).toThrow(/Unknown map/);
  });

  it('applies commands on the next tick and reports events once', () => {
    const sim = new Simulation('frostmere', 1);
    sim.send({ type: 'callWave' });
    expect(sim.state.wave).toBe(0);
    sim.step();
    expect(sim.drainEvents()).toEqual([{ type: 'waveStarted', wave: 1, bonus: 0 }]);
    expect(sim.drainEvents()).toEqual([]);
  });
});

describe('hashState', () => {
  it('ignores key order but notices any changed value', () => {
    expect(hashState({ a: 1, b: [2, 3] })).toBe(hashState({ b: [2, 3], a: 1 }));
    expect(hashState({ a: 1, b: [2, 3] })).not.toBe(hashState({ a: 1, b: [3, 2] }));
    expect(hashState(new Float32Array([0, 1]))).not.toBe(hashState(new Float32Array([0, 1, 0])));
    expect(hashState({ x: 0.1 + 0.2 })).not.toBe(hashState({ x: 0.3 }));
  });

  it('notices a consumed random number', () => {
    const { state } = new Simulation('frostmere', 1);
    const before = hashState(state);
    nextFloat(state.rng.events);
    expect(hashState(state)).not.toBe(before);
  });

  it('rejects state that is not plain data', () => {
    expect(() => hashState({ f: () => 1 })).toThrow(/plain data/);
  });
});
