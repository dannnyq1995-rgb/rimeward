import { ENEMIES } from '../../data/enemies.ts';
import { MAX_ENEMIES } from '../../sim/pools.ts';
import type { RunState } from '../../sim/state.ts';
import { ENEMY_HEIGHT, enemyPose, type EnemyPose } from '../units/enemyView.ts';
import { QuadBatch } from './billboards.ts';

const VERTEX = /* glsl */ `
  attribute vec4 aPlace; // xyz, width
  attribute vec4 aState; // filled share, selected
  varying vec2 vUv;
  varying vec3 vState;

  void main() {
    vUv = uv;
    vState = vec3(aState.xy, aPlace.w);
    vec4 view = viewMatrix * vec4(aPlace.xyz, 1.0);
    view.xy += position.xy * vec2(aPlace.w, 0.26);
    gl_Position = projectionMatrix * view;
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vState;

  void main() {
    vec2 edge = vec2(0.055 / vState.z, 0.055 / 0.26);
    bool frame = any(lessThan(vUv, edge)) || any(greaterThan(vUv, 1.0 - edge));
    float along = (vUv.x - edge.x) / (1.0 - 2.0 * edge.x);
    vec3 full = mix(vec3(0.85, 0.09, 0.05), vec3(0.2, 0.78, 0.16), smoothstep(0.2, 0.7, vState.x));
    vec3 color = along < vState.x ? full * (0.75 + 0.5 * vUv.y) : vec3(0.05, 0.02, 0.04);
    if (frame) color = mix(vec3(0.01, 0.01, 0.02), vec3(1.0, 0.8, 0.35), vState.y);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Bars over damaged and selected enemies. */
export class HealthBars {
  private readonly batch = new QuadBatch({
    capacity: MAX_ENEMIES,
    attributes: ['aPlace', 'aState'],
    vertex: VERTEX,
    fragment: FRAGMENT,
    depthTest: false,
  });
  readonly mesh = this.batch.mesh;
  private readonly pose: EnemyPose = { x: 0, z: 0 };

  constructor() {
    this.mesh.renderOrder = 8;
  }

  update(state: RunState, alpha: number, selectedUid: number | undefined): void {
    const { enemies } = state;
    this.batch.begin();
    for (let i = 0; i < enemies.end; i++) {
      if (enemies.alive[i] === 0) continue;
      const selected = enemies.uid[i] === selectedUid;
      if (enemies.hp[i]! >= enemies.maxHp[i]! && !selected) continue;
      const data = ENEMIES[enemies.type[i]!]!;
      enemyPose(state, i, alpha, this.pose);
      const quad = this.batch.next();
      const width = 0.9 + data.size;
      this.batch.set(0, quad, this.pose.x, ENEMY_HEIGHT[data.id]! + 0.35, this.pose.z, width);
      this.batch.set(1, quad, enemies.hp[i]! / enemies.maxHp[i]!, selected ? 1 : 0, 0, 0);
    }
    this.batch.end();
  }
}
