import { describe, expect, it } from 'vitest';
import { frostmere } from '../src/data/maps/frostmere.ts';
import {
  bountyFor,
  clearBonus,
  earlyCallBonus,
  enemyCount,
  hpMultiplier,
  sellRefund,
  upgradeCost,
} from '../src/sim/economy.ts';
import { spawnOrder, waveEntries } from '../src/sim/systems/waves.ts';

describe('economy formulas', () => {
  it('scales enemy hit points by 11.5% per wave', () => {
    expect(hpMultiplier(1)).toBe(1);
    expect(hpMultiplier(2)).toBeCloseTo(1.115);
    expect(hpMultiplier(40)).toBeCloseTo(69.8, 0);
  });

  it('grows wave size and caps it at 60', () => {
    expect([1, 2, 5, 15].map(enemyCount)).toEqual([8, 9, 11, 17]);
    expect(enemyCount(500)).toBe(60);
  });

  it('computes bounty, clear bonus and early-call gold', () => {
    expect(bountyFor(6, 1)).toBe(6);
    expect(bountyFor(18, 10)).toBe(Math.round(18 * 1.04 ** 9));
    expect(clearBonus(4)).toBe(45);
    expect(earlyCallBonus(20 * 30)).toBe(40);
    expect(earlyCallBonus(29)).toBe(0);
  });

  it('prices upgrades from the base cost and stops at tier 3', () => {
    expect(upgradeCost('arbalest', 1)).toBe(56);
    expect(upgradeCost('arbalest', 2)).toBe(98);
    expect(upgradeCost('arbalest', 3)).toBeUndefined();
  });

  it('refunds this phase in full and older gold at 70%', () => {
    expect(sellRefund(70, 70)).toBe(70);
    expect(sellRefund(70, 0)).toBe(49);
    expect(sellRefund(90, 0)).toBe(63); // 90 * 0.7 is 62.99999999999999.
    expect(sellRefund(126, 56)).toBe(56 + 49);
  });
});

describe('waves', () => {
  it('spawns exactly the planned number of enemies in every wave', () => {
    frostmere.waves.forEach((wave, i) => {
      const total = waveEntries(wave, i + 1).reduce((sum, e) => sum + e.count, 0);
      expect(total).toBe(enemyCount(i + 1));
      expect(spawnOrder(wave, i + 1)).toHaveLength(total);
    });
  });

  it('interleaves mixed waves and keeps the others in blocks', () => {
    const groups = [
      { enemy: 'bone_shambler', share: 1 },
      { enemy: 'frostling_runner', share: 1 },
    ];
    const blocks = spawnOrder({ groups, spacing: 1 }, 1);
    const mixed = spawnOrder({ groups, spacing: 1, mixed: true }, 1);
    const changes = (order: number[]) => order.filter((e, i) => i > 0 && e !== order[i - 1]).length;
    expect(changes(blocks)).toBe(1);
    expect(changes(mixed)).toBe(7);
  });
});
