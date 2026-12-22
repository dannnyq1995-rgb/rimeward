import { BALANCE } from '../data/balance.ts';
import type { MapData } from '../data/types.ts';
import { type LanePath, tileToWorld } from './path.ts';

/** Which tiles can hold a tower at all. Fixed per map, so it is not part of the run state. */
export class BuildGrid {
  readonly cols: number;
  readonly rows: number;
  private readonly open: Uint8Array;

  constructor(map: MapData, path: LanePath) {
    this.cols = map.cols;
    this.rows = map.rows;
    this.open = new Uint8Array(map.cols * map.rows);
    const rift = path.sample(map.rift.fromStart, { x: 0, z: 0, dx: 0, dz: 0 });
    const gate = path.sample(path.length - map.gate.fromEnd, { x: 0, z: 0, dx: 0, dz: 0 });
    const roadDistance = map.roadWidth / 2 + BALANCE.roadClearance;
    for (let row = 0; row < map.rows; row++) {
      for (let col = 0; col < map.cols; col++) {
        const { x, z } = tileToWorld(map, [col, row]);
        const free =
          path.distanceTo(x, z) >= roadDistance &&
          Math.hypot(x - rift.x, z - rift.z) >= map.rift.clearance &&
          Math.hypot(x - gate.x, z - gate.z) >= map.gate.clearance;
        this.open[row * map.cols + col] = free ? 1 : 0;
      }
    }
  }

  isOpen(col: number, row: number): boolean {
    if (!Number.isInteger(col) || !Number.isInteger(row)) return false;
    if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return false;
    return this.open[row * this.cols + col] === 1;
  }
}
