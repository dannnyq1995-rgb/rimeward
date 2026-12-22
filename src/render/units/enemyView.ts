import { Euler, Group, Matrix4, Quaternion, Vector3 } from 'three';
import { ENEMIES } from '../../data/enemies.ts';
import { MAX_ENEMIES } from '../../sim/pools.ts';
import type { RunState } from '../../sim/state.ts';
import { enemyGeometry } from '../geometry/enemies.ts';
import { InstanceBatch } from '../instances.ts';
import { enemyMaterial } from './enemyMaterial.ts';

/** Height of the road surface. */
export const ROAD_Y = -0.08;
const FLASH_TICKS = 4;
/** Lane distance per walk cycle, relative to body size. */
const STRIDE = 2.2;

/** Model height, for health bars and picking. */
export const ENEMY_HEIGHT: Record<string, number> = {
  frostling_runner: 1.5,
  bone_shambler: 2.2,
  ironhide_brute: 2.7,
  rimeguard_knight: 3.4,
};

export interface EnemyPose {
  x: number;
  z: number;
}

/** Position between the last two ticks. */
export function enemyPose({ enemies }: RunState, slot: number, alpha: number, out: EnemyPose) {
  out.x = enemies.prevX[slot]! + (enemies.x[slot]! - enemies.prevX[slot]!) * alpha;
  out.z = enemies.prevZ[slot]! + (enemies.z[slot]! - enemies.prevZ[slot]!) * alpha;
  return out;
}

export class EnemyView {
  readonly group = new Group();
  private readonly batches: InstanceBatch<'aState'>[];
  private readonly matrix = new Matrix4();
  private readonly position = new Vector3();
  private readonly rotation = new Quaternion();
  private readonly euler = new Euler();
  private readonly unit = new Vector3(1, 1, 1);
  private readonly pose: EnemyPose = { x: 0, z: 0 };

  constructor() {
    const material = enemyMaterial();
    this.batches = ENEMIES.map((data) => {
      const batch = new InstanceBatch<'aState'>(enemyGeometry(data.id), material, MAX_ENEMIES, {
        aState: 4,
      });
      batch.mesh.castShadow = true;
      this.group.add(batch.mesh);
      return batch;
    });
  }

  set castShadows(value: boolean) {
    for (const { mesh } of this.batches) mesh.castShadow = value;
  }

  update(state: RunState, alpha: number): void {
    const { enemies } = state;
    for (const batch of this.batches) batch.begin();
    for (let i = 0; i < enemies.end; i++) {
      if (enemies.alive[i] === 0) continue;
      const type = enemies.type[i]!;
      const batch = this.batches[type]!;
      enemyPose(state, i, alpha, this.pose);
      this.position.set(this.pose.x, ROAD_Y, this.pose.z);
      this.euler.set(0, -Math.atan2(enemies.dirZ[i]!, enemies.dirX[i]!), 0);
      this.matrix.compose(this.position, this.rotation.setFromEuler(this.euler), this.unit);
      const index = batch.add(this.matrix);
      if (index === -1) continue;
      const walked = enemies.distance[i]! / (STRIDE * ENEMIES[type]!.size);
      const flash = 1 - (state.tick - enemies.lastHitTick[i]!) / FLASH_TICKS;
      batch.set(
        'aState',
        index,
        (walked * Math.PI * 2 + enemies.uid[i]! * 1.7) % (Math.PI * 2),
        Math.max(flash, 0) * 0.55,
        Math.min(enemies.slow[i]! * 1.6, 0.75),
      );
    }
    for (const batch of this.batches) batch.end();
  }
}
