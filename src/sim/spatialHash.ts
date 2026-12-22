import type { EnemyPool } from './pools.ts';
import { MAX_ENEMIES } from './pools.ts';

const CELL = 4;

/** Uniform grid over the map, rebuilt every tick. Finds enemies in a circle without scanning all. */
export class SpatialHash {
  /** Slots found by the last query. Only the first `count` entries are valid. */
  readonly found = new Int32Array(MAX_ENEMIES);
  private readonly heads: Int32Array;
  private readonly next = new Int32Array(MAX_ENEMIES);
  private readonly cols: number;
  private readonly rows: number;
  private readonly originX: number;
  private readonly originZ: number;

  constructor(width: number, depth: number) {
    // One cell of margin on each side. Positions beyond it are clamped to the border cells.
    this.cols = Math.ceil(width / CELL) + 2;
    this.rows = Math.ceil(depth / CELL) + 2;
    this.originX = -width / 2 - CELL;
    this.originZ = -depth / 2 - CELL;
    this.heads = new Int32Array(this.cols * this.rows);
  }

  rebuild(enemies: EnemyPool): void {
    this.heads.fill(-1);
    for (let i = enemies.end - 1; i >= 0; i--) {
      if (enemies.alive[i] === 0) continue;
      const cell = this.row(enemies.z[i]!) * this.cols + this.col(enemies.x[i]!);
      this.next[i] = this.heads[cell]!;
      this.heads[cell] = i;
    }
  }

  /** Collects living enemies whose center is within `radius` and returns how many. */
  query(enemies: EnemyPool, x: number, z: number, radius: number): number {
    const fromCol = this.col(x - radius);
    const toCol = this.col(x + radius);
    const toRow = this.row(z + radius);
    const limit = radius * radius;
    let count = 0;
    for (let row = this.row(z - radius); row <= toRow; row++) {
      for (let col = fromCol; col <= toCol; col++) {
        for (let i = this.heads[row * this.cols + col]!; i !== -1; i = this.next[i]!) {
          if (enemies.alive[i] === 0) continue;
          const dx = enemies.x[i]! - x;
          const dz = enemies.z[i]! - z;
          if (dx * dx + dz * dz <= limit) this.found[count++] = i;
        }
      }
    }
    return count;
  }

  private col(x: number): number {
    return Math.min(Math.max(Math.floor((x - this.originX) / CELL), 0), this.cols - 1);
  }

  private row(z: number): number {
    return Math.min(Math.max(Math.floor((z - this.originZ) / CELL), 0), this.rows - 1);
  }
}
