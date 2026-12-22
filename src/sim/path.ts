import type { MapData, TilePoint } from '../data/types.ts';

export const TILE_SIZE = 2;

/** Center of a tile in world units. The map is centered on the origin. */
export function tileToWorld(
  map: Pick<MapData, 'cols' | 'rows'>,
  [col, row]: TilePoint,
): { x: number; z: number } {
  return {
    x: (col - map.cols / 2 + 0.5) * TILE_SIZE,
    z: (row - map.rows / 2 + 0.5) * TILE_SIZE,
  };
}

/** The tile under a world position. May lie outside the map. */
export function worldToTile(
  map: Pick<MapData, 'cols' | 'rows'>,
  x: number,
  z: number,
): { col: number; row: number } {
  return {
    col: Math.floor(x / TILE_SIZE + map.cols / 2),
    row: Math.floor(z / TILE_SIZE + map.rows / 2),
  };
}

export interface PathPoint {
  x: number;
  z: number;
  /** Unit direction of travel. */
  dx: number;
  dz: number;
}

/** A smoothed lane, sampled once at equal distances so lookups during a run are cheap. */
export class LanePath {
  readonly length: number;
  private readonly xs: Float64Array;
  private readonly zs: Float64Array;
  private readonly spacing: number;

  constructor(map: Pick<MapData, 'cols' | 'rows' | 'waypoints'>, targetSpacing = 0.25) {
    const points = map.waypoints.map((p) => tileToWorld(map, p));
    if (points.length < 2) throw new Error('A lane needs at least two waypoints.');

    const dense = smooth(points, 32);
    const distance = [0];
    for (let i = 1; i < dense.length; i++) {
      const a = dense[i - 1]!;
      const b = dense[i]!;
      distance.push(distance[i - 1]! + Math.sqrt((b.x - a.x) ** 2 + (b.z - a.z) ** 2));
    }
    this.length = distance.at(-1)!;

    const segments = Math.max(1, Math.round(this.length / targetSpacing));
    this.spacing = this.length / segments;
    this.xs = new Float64Array(segments + 1);
    this.zs = new Float64Array(segments + 1);
    let k = 0;
    for (let i = 0; i <= segments; i++) {
      const d = i === segments ? this.length : i * this.spacing;
      while (k < dense.length - 2 && distance[k + 1]! < d) k++;
      const span = distance[k + 1]! - distance[k]!;
      const t = span > 0 ? (d - distance[k]!) / span : 0;
      this.xs[i] = dense[k]!.x + (dense[k + 1]!.x - dense[k]!.x) * t;
      this.zs[i] = dense[k]!.z + (dense[k + 1]!.z - dense[k]!.z) * t;
    }
  }

  /** Writes the point at a travelled distance into `out`, clamped to both ends. */
  sample(distance: number, out: PathPoint): PathPoint {
    const last = this.xs.length - 1;
    const f = Math.min(Math.max(distance / this.spacing, 0), last);
    const i = Math.min(Math.floor(f), last - 1);
    const dx = this.xs[i + 1]! - this.xs[i]!;
    const dz = this.zs[i + 1]! - this.zs[i]!;
    const len = Math.sqrt(dx * dx + dz * dz) || 1;
    out.x = this.xs[i]! + dx * (f - i);
    out.z = this.zs[i]! + dz * (f - i);
    out.dx = dx / len;
    out.dz = dz / len;
    return out;
  }

  /** Shortest distance from a world position to the lane's center line. */
  distanceTo(x: number, z: number): number {
    let best = Infinity;
    for (let i = 0; i < this.xs.length; i++) {
      const dx = this.xs[i]! - x;
      const dz = this.zs[i]! - z;
      best = Math.min(best, dx * dx + dz * dz);
    }
    return Math.sqrt(best);
  }
}

/** Uniform Catmull-Rom through all points. */
function smooth(points: readonly { x: number; z: number }[], stepsPerSegment: number) {
  const out: { x: number; z: number }[] = [];
  const at = (i: number) => points[Math.min(Math.max(i, 0), points.length - 1)]!;
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let s = 0; s < stepsPerSegment; s++) {
      const t = s / stepsPerSegment;
      out.push({
        x: catmullRom(a.x, b.x, c.x, d.x, t),
        z: catmullRom(a.z, b.z, c.z, d.z, t),
      });
    }
  }
  out.push({ ...at(points.length - 1) });
  return out;
}

function catmullRom(a: number, b: number, c: number, d: number, t: number): number {
  return (
    0.5 *
    (2 * b +
      (c - a) * t +
      (2 * a - 5 * b + 4 * c - d) * t * t +
      (3 * b - a - 3 * c + d) * t * t * t)
  );
}
