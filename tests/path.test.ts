import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/data/maps/index.ts';
import { LanePath, type PathPoint, tileToWorld } from '../src/sim/path.ts';

const point = (): PathPoint => ({ x: 0, z: 0, dx: 0, dz: 0 });

describe('LanePath', () => {
  const straight = new LanePath({
    cols: 10,
    rows: 10,
    waypoints: [
      [0, 5],
      [9, 5],
    ],
  });

  it('measures a straight lane exactly', () => {
    expect(straight.length).toBeCloseTo(18, 6);
    const p = straight.sample(9, point());
    expect(p.x).toBeCloseTo(0, 6);
    expect(p.z).toBeCloseTo(1, 6);
    expect([p.dx, p.dz]).toEqual([1, 0]);
  });

  it('clamps beyond both ends', () => {
    expect(straight.sample(-5, point()).x).toBeCloseTo(-9, 6);
    expect(straight.sample(999, point()).x).toBeCloseTo(9, 6);
  });

  it('measures the distance from a point to the lane', () => {
    expect(straight.distanceTo(0, 4)).toBeCloseTo(3, 1);
  });

  it.each(Object.values(MAPS))('covers $name at constant speed through all waypoints', (map) => {
    const path = new LanePath(map);
    for (const waypoint of map.waypoints) {
      const { x, z } = tileToWorld(map, waypoint);
      expect(path.distanceTo(x, z)).toBeLessThan(0.2);
    }
    const a = point();
    const b = point();
    for (let d = 0; d + 1 < path.length; d += 1) {
      path.sample(d, a);
      path.sample(d + 1, b);
      const moved = Math.hypot(b.x - a.x, b.z - a.z);
      expect(moved).toBeGreaterThan(0.9);
      expect(moved).toBeLessThanOrEqual(1.0001);
      expect(Math.hypot(a.dx, a.dz)).toBeCloseTo(1, 6);
    }
  });

  it('rejects a lane with fewer than two waypoints', () => {
    expect(() => new LanePath({ cols: 4, rows: 4, waypoints: [[0, 0]] })).toThrow(/two waypoints/);
  });
});
