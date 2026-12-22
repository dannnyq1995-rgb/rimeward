import { describe, expect, it } from 'vitest';
import { FrameStats } from '../src/app/frameStats.ts';
import { actionForCode, CARD_ACTIONS, DEFAULT_KEYMAP } from '../src/data/keymap.ts';
import { frameGap, SlowFrames } from '../src/app/quality.ts';
import { parseLaunchOptions } from '../src/app/launchOptions.ts';

describe('parseLaunchOptions', () => {
  it('is off by default', () => {
    expect(parseLaunchOptions('')).toEqual({
      test: false,
      dev: false,
      bench: false,
      benchSeconds: 20,
      resolutionScale: 1,
      quality: undefined,
    });
  });

  it('reads flags, clamps numbers and ignores nonsense', () => {
    const options = parseLaunchOptions('?test=1&bench=1&secs=9999&res=abc');
    expect(options).toEqual({
      test: true,
      dev: false,
      bench: true,
      benchSeconds: 300,
      resolutionScale: 1,
      quality: undefined,
    });
  });
});

describe('drawing only as often as needed', () => {
  /** Frames per second on a screen with the given refresh rate. */
  const rate = (hertz: number, gap: number) => hertz / Math.ceil(gap / (1000 / hertz) - 0.01);

  it('draws 55 to 80 frames per second in play and 30 or less otherwise', () => {
    const shown = [60, 75, 120, 144, 165, 240].map((hz) => rate(hz, frameGap('high', true)));
    expect(shown).toEqual([60, 75, 60, 72, 55, 80]);
    expect(rate(60, frameGap('low', true))).toBe(30);
    expect(rate(144, frameGap('high', false))).toBeLessThan(30);
  });

  it('notices steady slowness, but not a hidden tab or a short hitch', () => {
    const watch = (times: number[]) => {
      const slow = new SlowFrames();
      return times.map((ms) => slow.add(ms)).includes(true);
    };
    const steady = (ms: number) => Array.from({ length: 200 }, () => ms);
    expect(watch(steady(16.7))).toBe(false);
    expect(watch([...steady(16.7), 5000, 200, 200])).toBe(false);
    expect(watch(steady(45))).toBe(true);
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

  it('never uses one key twice and gives the letter block to the command card alone', () => {
    const codes = Object.values(DEFAULT_KEYMAP).flat();
    expect(new Set(codes).size).toBe(codes.length);
    const letters = [...'QWERASDFZXCV'].map((c) => actionForCode(DEFAULT_KEYMAP, `Key${c}`));
    expect(letters).toEqual(CARD_ACTIONS);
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
