import { ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Matrix4 } from 'three';
import { OctahedronGeometry, Vector3 } from 'three';
import { TOWERS } from '../../data/towers.ts';
import type { ProjectileKind } from '../../data/types.ts';
import { MAX_PROJECTILES } from '../../sim/pools.ts';
import type { RunState } from '../../sim/state.ts';
import type { Particles } from '../fx/particles.ts';
import { merge, part } from '../geometry/recipe.ts';
import { InstanceBatch } from '../instances.ts';
import { toonMaterial } from '../materials.ts';

/** Arc height relative to the flight's start height. */
const ARC: Record<ProjectileKind, number> = { bolt: 0.4, shell: 5.5, shard: 0.3 };
const HIT_HEIGHT: Record<ProjectileKind, number> = { bolt: 0.9, shell: 0, shard: 0.9 };

/** Models fly along +Z, because Matrix4.lookAt orients that axis. */
const MODELS: Record<ProjectileKind, () => ReturnType<typeof merge>> = {
  bolt: () =>
    merge([
      part(new CylinderGeometry(0.05, 0.05, 1.1, 5), {
        color: 0xf2dfb4,
        rot: [Math.PI / 2, 0, 0],
        shade: 0,
      }),
      part(new ConeGeometry(0.13, 0.36, 5), {
        color: 0xffffff,
        at: [0, 0, 0.7],
        rot: [Math.PI / 2, 0, 0],
        shade: 0,
      }),
    ]),
  shell: () => merge([part(new IcosahedronGeometry(0.3, 1), { color: 0x2a2d38, shade: 0.1 })]),
  shard: () =>
    merge([part(new OctahedronGeometry(0.2), { color: 0xaef0ff, scale: [1, 1, 2.6], shade: 0 })]),
};

export class ProjectileView {
  readonly group = new Group();
  private readonly batches: Record<ProjectileKind, InstanceBatch>;
  private readonly particles: Particles;
  private readonly muzzles = new Map<number, number>();
  private readonly matrix = new Matrix4();
  private readonly at = new Vector3();
  private readonly before = new Vector3();
  private readonly up = new Vector3(0, 1, 0);

  constructor(particles: Particles) {
    this.particles = particles;
    const material = toonMaterial();
    const batch = (kind: ProjectileKind) => {
      const created = new InstanceBatch(MODELS[kind](), material, MAX_PROJECTILES);
      this.group.add(created.mesh);
      return created;
    };
    this.batches = { bolt: batch('bolt'), shell: batch('shell'), shard: batch('shard') };
  }

  /** `muzzle` returns the height a tower fires from, `smoke` is false while paused. */
  update(state: RunState, alpha: number, muzzle: Map<number, number>, moving: boolean): void {
    const p = state.projectiles;
    for (const batch of Object.values(this.batches)) batch.begin();
    for (let i = 0; i < p.end; i++) {
      if (p.alive[i] === 0) continue;
      const { kind } = TOWERS[p.tower[i]!]!.projectile;
      // Remember the height for shots whose tower was sold.
      const height = muzzle.get(p.towerUid[i]!) ?? this.muzzles.get(p.towerUid[i]!) ?? 2;
      this.muzzles.set(p.towerUid[i]!, height);
      this.place(state, i, alpha, kind, height, this.at);
      this.place(state, i, alpha - 0.6, kind, height, this.before);
      this.matrix.lookAt(this.at, this.before, this.up);
      this.matrix.setPosition(this.at);
      this.batches[kind].add(this.matrix);
      if (moving) this.particles.trail(kind, this.at);
    }
    for (const batch of Object.values(this.batches)) batch.end();
    if (p.end === 0) this.muzzles.clear();
  }

  private place(
    state: RunState,
    i: number,
    alpha: number,
    kind: ProjectileKind,
    height: number,
    out: Vector3,
  ): void {
    const p = state.projectiles;
    const mix = (from: number, to: number) => from + (to - from) * alpha;
    const t = Math.max(mix(p.prevProgress[i]!, p.progress[i]!), 0);
    out.set(
      mix(p.prevX[i]!, p.x[i]!),
      height + (HIT_HEIGHT[kind] - height) * t + ARC[kind] * 4 * t * (1 - t),
      mix(p.prevZ[i]!, p.z[i]!),
    );
  }
}
