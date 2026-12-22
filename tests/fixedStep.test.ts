import { describe, expect, it } from 'vitest';
import { FixedStep, MAX_STEPS_PER_FRAME } from '../src/app/fixedStep.ts';
import type { Speed } from '../src/data/speeds.ts';

function ticksIn(seconds: number, fps: number, speed: Speed): number {
  const clock = new FixedStep();
  clock.speed = speed;
  let ticks = 0;
  for (let i = 0; i < seconds * fps; i++) ticks += clock.advance(1 / fps);
  return ticks;
}

describe('FixedStep', () => {
  it.each([
    [0.5, 150],
    [1, 300],
    [2, 600],
    [3, 900],
  ] as const)('runs 30 ticks per second times the speed (%sx)', (speed, expected) => {
    for (const fps of [30, 60, 144]) {
      expect(Math.abs(ticksIn(10, fps, speed) - expected)).toBeLessThanOrEqual(1);
    }
  });

  it('caps the ticks per frame and drops the backlog', () => {
    const clock = new FixedStep();
    expect(clock.advance(5)).toBe(MAX_STEPS_PER_FRAME);
    expect(clock.advance(1 / 60)).toBe(0);
  });

  it('keeps alpha within 0..1 and stands still while paused', () => {
    const clock = new FixedStep();
    clock.advance(0.05);
    expect(clock.alpha).toBeCloseTo(0.5);
    clock.paused = true;
    expect(clock.advance(1)).toBe(0);
    expect(clock.alpha).toBeCloseTo(0.5);
  });
});
