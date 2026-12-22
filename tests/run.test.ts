import { describe, expect, it } from 'vitest';
import { validateContent } from '../src/data/schema.ts';
import { hashState } from '../src/sim/hash.ts';
import { claimSlot, createEnemyPool, MAX_ENEMIES, releaseSlot } from '../src/sim/pools.ts';
import { applySlow } from '../src/sim/systems/status.ts';
import { replay } from '../src/sim/step.ts';
import { playRun } from '../tools/sim/run.ts';
import { act, newRun, run, spawn } from './helpers.ts';

describe('a run', () => {
  it('waits for the player before wave 1, then counts down 20 seconds', () => {
    const sim = newRun();
    run(sim, 60);
    expect(sim.state).toMatchObject({ phase: 'build', wave: 0 });
    act(sim, { type: 'callWave' });
    expect(sim.state).toMatchObject({ phase: 'wave', wave: 1 });
    // Without towers all 8 shamblers leak.
    const events = run(sim, 90);
    expect(events.filter((e) => e.type === 'leaked')).toHaveLength(8);
    expect(events).toContainEqual({ type: 'waveCleared', wave: 1, bonus: 30 });
    expect(sim.state.lives).toBe(12);
  });

  it('pays for calling a wave early and starts it alone otherwise', () => {
    const sim = newRun();
    act(sim, { type: 'callWave' });
    while (sim.state.phase === 'wave') sim.step();
    const before = sim.state.gold;
    for (let i = 0; i < 300; i++) sim.step();
    expect(act(sim, { type: 'callWave' })).toContainEqual({
      type: 'waveStarted',
      wave: 2,
      bonus: 20,
    });
    expect(sim.state.gold).toBe(before + 20);

    const patient = newRun();
    act(patient, { type: 'callWave' });
    while (patient.state.phase === 'wave') patient.step();
    const started = run(patient, 20.1).filter((e) => e.type === 'waveStarted');
    expect(started).toEqual([{ type: 'waveStarted', wave: 2, bonus: 0 }]);
  });

  it('is lost without towers', () => {
    const result = playRun('frostmere', 1, 'none');
    expect(result).toMatchObject({ won: false, lives: 0 });
    expect(result.sim.state.phase).toBe('lost');
    // Nothing moves after the end.
    act(result.sim, { type: 'callWave' });
    expect(result.sim.state.phase).toBe('lost');
  });

  it('is identical for the same seed and commands over all 15 waves', () => {
    const first = playRun('frostmere', 11, 'balanced');
    expect(first.wave).toBe(15);
    expect(playRun('frostmere', 11, 'balanced').hash).toBe(first.hash);
    expect(playRun('frostmere', 12, 'balanced').hash).not.toBe(first.hash);
    const copy = replay('frostmere', 11, first.sim.state.commandLog, first.ticks);
    expect(hashState(copy.state)).toBe(first.hash);
  });

  it('can skip waves for testing', () => {
    const sim = newRun();
    act(sim, spawn('bone_shambler', 5), { type: 'cheat', cheat: { type: 'skipToWave', wave: 9 } });
    expect(sim.state.enemies.end).toBe(0);
    act(sim, { type: 'callWave' });
    expect(sim.state.wave).toBe(9);
  });
});

describe('building blocks', () => {
  it('reuses free slots and reports a full pool', () => {
    const pool = createEnemyPool();
    for (let i = 0; i < MAX_ENEMIES; i++) expect(claimSlot(pool)).toBe(i);
    expect(claimSlot(pool)).toBe(-1);
    releaseSlot(pool, 7);
    expect(claimSlot(pool)).toBe(7);
    for (let i = 0; i < MAX_ENEMIES; i++) releaseSlot(pool, i);
    expect(pool.end).toBe(0);
  });

  it('caps slows at 70%', () => {
    const slows = new Float64Array(1);
    applySlow(slows, 0, 0.3);
    applySlow(slows, 0, 0.2);
    expect(slows[0]).toBe(0.3);
    applySlow(slows, 0, 0.95);
    expect(slows[0]).toBe(0.7);
  });

  it('ships valid content', () => {
    expect(() => validateContent()).not.toThrow();
  });
});
