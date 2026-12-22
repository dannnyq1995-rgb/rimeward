import { describe, expect, it } from 'vitest';
import { FrameStats } from '../src/app/frameStats.ts';
import { actionForCode, DEFAULT_KEYMAP } from '../src/app/input/keymap.ts';
import { parseLaunchOptions } from '../src/app/launchOptions.ts';

describe('parseLaunchOptions', () => {
  it('is off by default', () => {
    expect(parseLaunchOptions('')).toEqual({
      test: false,
      bench: false,
      benchSeconds: 20,
      resolutionScale: 1,
    });
  });

  it('reads flags, clamps numbers and ignores nonsense', () => {
    const options = parseLaunchOptions('?test=1&bench=1&secs=9999&res=abc');
    expect(options).toEqual({ test: true, bench: true, benchSeconds: 300, resolutionScale: 1 });
  });
});

describe('default keymap', () => {
  it('follows the corrected brief: F1-F3 speed, F9 overlay', () => {
    expect(['F1', 'F2', 'F3', 'F9'].map((c) => actionForCode(DEFAULT_KEYMAP, c))).toEqual([
      'speed1',
      'speed2',
      'speed3',
      'toggleDebug',
    ]);
  });

  it('never uses one key twice and leaves the command card keys free', () => {
    const codes = Object.values(DEFAULT_KEYMAP).flat();
    expect(new Set(codes).size).toBe(codes.length);
    for (const letter of 'QWERASDFZXCV') expect(codes).not.toContain(`Key${letter}`);
  });
});

describe('FrameStats', () => {
  it('reports average and nearest-rank percentile of the newest samples', () => {
    const stats = new FrameStats(100);
    stats.add(9999); // Pushed out by the next 100.
    for (let i = 1; i <= 100; i++) stats.add(i);
    expect(stats.count).toBe(100);
    expect(stats.average).toBe(50.5);
    expect(stats.percentile(0.95)).toBe(95);
  });

  it('is 0 without samples', () => {
    expect(new FrameStats(5).average).toBe(0);
    expect(new FrameStats(5).percentile(0.95)).toBe(0);
  });
});
