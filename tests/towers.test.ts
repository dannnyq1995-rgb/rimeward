import { describe, expect, it } from 'vitest';
import { enemyIndex } from '../src/data/enemies.ts';
import { getTower } from '../src/data/towers.ts';
import { tileToWorld } from '../src/sim/path.ts';
import { act, FAR, gold, NEAR, newRun, run, spawn } from './helpers.ts';

const build = (tower: string, at = NEAR) => ({ type: 'build', tower, ...at }) as const;

describe('building', () => {
  it('takes the gold and places the tower on its tile', () => {
    const sim = newRun();
    act(sim, build('arbalest'));
    expect(sim.state.gold).toBe(180);
    const { x, z } = tileToWorld(sim.world.map, [NEAR.col, NEAR.row]);
    expect(sim.state.towers[0]).toMatchObject({ type: 'arbalest', tier: 1, x, z });
  });

  it.each([
    ['the road', build('arbalest', { col: 9, row: 8 }), 'blocked'],
    ['a tile outside the map', build('arbalest', { col: -1, row: 0 }), 'blocked'],
    ['the gate', build('arbalest', { col: 30, row: 14 }), 'blocked'],
    ['an unknown tower', build('nonsense'), 'unknown'],
  ])('rejects %s', (_, command, reason) => {
    const sim = newRun();
    expect(act(sim, command)).toContainEqual({ type: 'rejected', reason });
    expect(sim.state.gold).toBe(250);
    expect(sim.state.towers).toHaveLength(0);
  });

  it('rejects occupied tiles and empty purses', () => {
    const sim = newRun();
    const events = act(sim, build('mortar'), build('arbalest'));
    expect(events).toContainEqual({ type: 'rejected', reason: 'occupied' });
    expect(act(sim, build('mortar', FAR))).not.toContainEqual({ type: 'rejected', reason: 'gold' });
    expect(act(sim, build('mortar', { col: 28, row: 1 }))).toContainEqual({
      type: 'rejected',
      reason: 'gold',
    });
  });

  it('upgrades to tier 3 and no further', () => {
    const sim = newRun();
    act(sim, gold(1000), build('arbalest'));
    const { uid } = sim.state.towers[0]!;
    const upgrade = { type: 'upgrade', tower: uid } as const;
    const events = act(sim, upgrade, upgrade, upgrade);
    expect(sim.state.towers[0]!.tier).toBe(3);
    expect(sim.state.gold).toBe(1250 - 70 - 56 - 98);
    expect(events).toContainEqual({ type: 'rejected', reason: 'maxTier' });
  });

  it('refunds in full before a wave and 70% after one started', () => {
    const early = newRun();
    act(early, build('arbalest'));
    act(early, { type: 'sell', tower: early.state.towers[0]!.uid });
    expect(early.state.gold).toBe(250);
    expect(early.state.stats.goldSpent).toBe(0);

    const late = newRun();
    act(late, build('arbalest'), { type: 'callWave' });
    act(late, { type: 'sell', tower: late.state.towers[0]!.uid });
    expect(late.state.gold).toBe(180 + 49);
  });
});

describe('shooting', () => {
  it('kills an enemy in range, pays its bounty and counts the damage', () => {
    const sim = newRun();
    act(sim, build('arbalest'), spawn('frostling_runner'));
    const killed = run(sim, 10).filter((e) => e.type === 'killed');
    expect(killed).toHaveLength(1);
    expect(sim.state.gold).toBe(180 + 5);
    expect(sim.state.towers[0]!.kills).toBe(1);
    expect(sim.state.towers[0]!.damageDealt).toBeCloseTo(50, 6);
    expect(sim.state.stats.damageByTower.arbalest).toBeCloseTo(50, 6);
  });

  it('does not shoot at anything out of range', () => {
    const sim = newRun();
    act(sim, build('arbalest', FAR), spawn('bone_shambler'));
    expect(run(sim, 5).filter((e) => e.type === 'shot')).toHaveLength(0);
  });

  it('fires at the interval from the data', () => {
    const sim = newRun();
    act(sim, build('arbalest'), spawn('ironhide_brute'));
    let last: number | undefined;
    const gaps: number[] = [];
    for (let i = 0; i < 300; i++) {
      sim.step();
      if (sim.drainEvents().some((e) => e.type === 'shot')) {
        if (last !== undefined) gaps.push(sim.state.tick - last);
        last = sim.state.tick;
      }
    }
    expect(gaps.length).toBeGreaterThan(3);
    expect(new Set(gaps)).toEqual(new Set([24])); // 0.8 s
  });

  it('hits a walking target with a mortar shell, together with its neighbors', () => {
    const sim = newRun();
    act(sim, gold(500), build('mortar'));
    // Three enemies on the same spot.
    act(sim, spawn('ironhide_brute'), spawn('ironhide_brute'), spawn('ironhide_brute'));
    const events = run(sim, 9);
    const impact = events.findIndex((e) => e.type === 'impact');
    const hits = events.slice(impact + 1, impact + 4).map((e) => e.type);
    expect(hits).toEqual(['hit', 'hit', 'hit']);
  });

  it('respects the mortar minimum range', () => {
    const { minRange } = getTower('mortar');
    const sim = newRun();
    act(sim, gold(5000), build('mortar'));
    act(sim, spawn('bone_shambler', 40));
    for (let i = 0; i < 600; i++) {
      const before = sim.state.towers[0]!.lastShotTick;
      sim.step();
      const tower = sim.state.towers[0]!;
      if (tower.lastShotTick === before) continue;
      const { targetSlot, targetUid, end } = sim.state.projectiles;
      const { x, z, uid } = sim.state.enemies;
      const slot = targetSlot[end - 1]!;
      if (uid[slot] !== targetUid[end - 1]) continue;
      expect(Math.hypot(x[slot]! - tower.x, z[slot]! - tower.z)).toBeGreaterThan(minRange - 0.1);
    }
  });
});

describe('auras', () => {
  it('slows enemies near a frost obelisk, and several do not add up', () => {
    const sim = newRun();
    act(
      sim,
      gold(500),
      build('frost'),
      build('frost', { col: 6, row: 7 }),
      spawn('ironhide_brute'),
    );
    const { enemies } = sim.state;
    let strongest = 0;
    for (let i = 0; i < 600 && enemies.alive[0]; i++) {
      sim.step();
      strongest = Math.max(strongest, enemies.slow[0]!);
    }
    expect(strongest).toBe(0.25);
  });

  it('lets the strongest slow win', () => {
    const sim = newRun();
    act(sim, gold(2000), build('frost'), build('frost', { col: 6, row: 7 }));
    const { uid } = sim.state.towers[1]!;
    act(sim, { type: 'upgrade', tower: uid }, { type: 'upgrade', tower: uid });
    act(sim, spawn('ironhide_brute'));
    let strongest = 0;
    for (let i = 0; i < 400; i++) {
      sim.step();
      strongest = Math.max(strongest, sim.state.enemies.slow[0]!);
    }
    expect(strongest).toBe(0.4);
  });

  it('hardens allies of a knight, but not the knight itself', () => {
    const sim = newRun();
    act(sim, spawn('rimeguard_knight'), spawn('rimeguard_knight'), spawn('bone_shambler'));
    const { enemies } = sim.state;
    // Two knights harden each other, and both harden the shambler only once.
    expect([...enemies.bonusArmor.slice(0, 3)]).toEqual([3, 3, 3]);
    const alone = newRun();
    act(alone, spawn('rimeguard_knight'));
    expect(alone.state.enemies.type[0]).toBe(enemyIndex('rimeguard_knight'));
    expect(alone.state.enemies.bonusArmor[0]).toBe(0);
  });
});
