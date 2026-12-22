import { type PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { ENEMIES } from '../data/enemies.ts';
import type { MapData } from '../data/types.ts';
import { worldToTile } from '../sim/path.ts';
import type { RunState } from '../sim/state.ts';
import { towerModel } from './geometry/towers.ts';
import { ENEMY_HEIGHT } from './units/enemyView.ts';

export type Pick = { kind: 'tower' | 'enemy'; uid: number };

const GROUND = new Plane(new Vector3(0, 1, 0), 0);
/** Smallest half width in pixels, so far away enemies stay clickable. */
const MIN_REACH = 11;

/** Finds out what the cursor points at. Works on positions, not on meshes. */
export class Picker {
  private readonly camera: PerspectiveCamera;
  private readonly ray = new Raycaster();
  private readonly ndc = new Vector2();
  private readonly hit = new Vector3();
  private readonly foot = new Vector3();
  private readonly top = new Vector3();

  constructor(camera: PerspectiveCamera) {
    this.camera = camera;
  }

  ground(x: number, y: number): { x: number; z: number } | undefined {
    this.ndc.set((x / window.innerWidth) * 2 - 1, 1 - (y / window.innerHeight) * 2);
    this.ray.setFromCamera(this.ndc, this.camera);
    const point = this.ray.ray.intersectPlane(GROUND, this.hit);
    return point ? { x: point.x, z: point.z } : undefined;
  }

  tile(map: MapData, x: number, y: number): { col: number; row: number } | undefined {
    const point = this.ground(x, y);
    return point && worldToTile(map, point.x, point.z);
  }

  /** The unit closest to the cursor. Enemies win over towers they walk past. */
  unit(state: RunState, x: number, y: number): Pick | undefined {
    let best: Pick | undefined;
    let bestScore = Infinity;
    const consider = (pick: Pick, wx: number, wz: number, height: number, radius: number) => {
      const reach = this.distanceTo(x, y, wx, wz, height, radius);
      const score = reach + (pick.kind === 'enemy' ? 0 : 0.5);
      if (reach <= 1 && score < bestScore) {
        best = pick;
        bestScore = score;
      }
    };
    const { enemies } = state;
    for (let i = 0; i < enemies.end; i++) {
      if (enemies.alive[i] === 0) continue;
      const data = ENEMIES[enemies.type[i]!]!;
      const height = ENEMY_HEIGHT[data.id]!;
      const pick: Pick = { kind: 'enemy', uid: enemies.uid[i]! };
      consider(pick, enemies.x[i]!, enemies.z[i]!, height, data.size);
    }
    for (const tower of state.towers) {
      const { headHeight } = towerModel(tower.type, tower.tier);
      consider({ kind: 'tower', uid: tower.uid }, tower.x, tower.z, headHeight, 0.95);
    }
    return best;
  }

  /** Screen distance to an upright body, 1 = its outline. */
  private distanceTo(
    x: number,
    y: number,
    wx: number,
    wz: number,
    height: number,
    radius: number,
  ): number {
    const foot = this.toScreen(this.foot.set(wx, 0, wz));
    const top = this.toScreen(this.top.set(wx, height, wz));
    const [dx, dy] = [top.x - foot.x, top.y - foot.y];
    const along = ((x - foot.x) * dx + (y - foot.y) * dy) / Math.max(dx * dx + dy * dy, 1);
    const t = Math.min(Math.max(along, 0), 1);
    const distance = Math.hypot(x - foot.x - dx * t, y - foot.y - dy * t);
    // The body's height in pixels gives the scale for its width.
    const reach = (Math.hypot(dx, dy) / height) * radius * 1.2;
    return distance / Math.max(reach, MIN_REACH);
  }

  private toScreen(v: Vector3): Vector3 {
    v.project(this.camera);
    v.x = ((v.x + 1) / 2) * window.innerWidth;
    v.y = ((1 - v.y) / 2) * window.innerHeight;
    return v;
  }
}
