import { Color, type Vector3 } from 'three';
import type { ProjectileKind } from '../../data/types.ts';
import { VisualRandom } from '../noise.ts';
import { premultiplied, QuadBatch } from './billboards.ts';

const CAPACITY = 1400;

const VERTEX = /* glsl */ `
  attribute vec4 aPlace; // xyz, size
  attribute vec4 aColor; // rgb, opacity
  attribute vec4 aStyle; // rotation, shape, cover
  varying vec2 vUv;
  varying vec4 vColor;
  varying vec2 vStyle;

  void main() {
    vUv = uv * 2.0 - 1.0;
    vColor = aColor;
    vStyle = aStyle.yz;
    float c = cos(aStyle.x);
    float s = sin(aStyle.x);
    vec4 view = viewMatrix * vec4(aPlace.xyz, 1.0);
    view.xy += mat2(c, s, -s, c) * position.xy * aPlace.w;
    gl_Position = projectionMatrix * view;
  }
`;

// Shape 0 = soft glow, 1 = solid chip. Cover 0 = adds light only, 1 = hides what is behind.
const FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec4 vColor;
  varying vec2 vStyle;

  void main() {
    float d = length(vUv);
    float soft = pow(max(1.0 - d, 0.0), 1.6);
    float chip = step(max(abs(vUv.x), abs(vUv.y)), 0.75);
    float a = mix(soft, chip, vStyle.x) * vColor.a;
    if (a < 0.004) discard;
    ${premultiplied('vColor.rgb', 'a', 'a * vStyle.y')}
  }
`;

interface Burst {
  count: number;
  color: number;
  /** World units, from birth to death. */
  size: readonly [number, number];
  /** Seconds, shortest and longest. */
  life: readonly [number, number];
  /** Speed outwards and upwards. */
  out: number;
  up: number;
  gravity?: number;
  solid?: boolean;
  cover?: number;
  opacity?: number;
  /** Radius around the origin in which particles appear. */
  spread?: number;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  age: number;
  life: number;
  from: number;
  to: number;
  r: number;
  g: number;
  b: number;
  opacity: number;
  turn: number;
  spin: number;
  solid: number;
  cover: number;
}

const blank = (): Particle => ({
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  gravity: 0,
  age: 0,
  life: 0,
  from: 0,
  to: 0,
  r: 0,
  g: 0,
  b: 0,
  opacity: 1,
  turn: 0,
  spin: 0,
  solid: 0,
  cover: 0,
});

/** Fixed pool of sparks, smoke and debris. The oldest particle makes room for a new one. */
export class Particles {
  private readonly batch = new QuadBatch({
    capacity: CAPACITY,
    attributes: ['aPlace', 'aColor', 'aStyle'],
    vertex: VERTEX,
    fragment: FRAGMENT,
  });
  readonly mesh = this.batch.mesh;
  private readonly pool = Array.from({ length: CAPACITY }, blank);
  private cursor = 0;
  private readonly random = new VisualRandom(1, 'particles');
  private readonly color = new Color();

  burst(x: number, y: number, z: number, b: Burst): void {
    const { random } = this;
    this.color.set(b.color);
    for (let i = 0; i < b.count; i++) {
      const p = this.pool[this.cursor]!;
      this.cursor = (this.cursor + 1) % CAPACITY;
      const angle = random.range(0, Math.PI * 2);
      const speed = b.out * random.range(0.4, 1);
      const spread = (b.spread ?? 0) * random.range(0, 1);
      p.x = x + Math.cos(angle) * spread;
      p.y = y;
      p.z = z + Math.sin(angle) * spread;
      p.vx = Math.cos(angle) * speed;
      p.vy = b.up * random.range(0.5, 1);
      p.vz = Math.sin(angle) * speed;
      p.gravity = b.gravity ?? 0;
      p.age = 0;
      p.life = random.range(b.life[0], b.life[1]);
      p.from = b.size[0];
      p.to = b.size[1];
      const tint = random.range(0.85, 1.1);
      p.r = this.color.r * tint;
      p.g = this.color.g * tint;
      p.b = this.color.b * tint;
      p.opacity = b.opacity ?? 1;
      p.turn = angle;
      p.spin = b.solid ? random.range(-9, 9) : 0;
      p.solid = b.solid ? 1 : 0;
      p.cover = b.cover ?? (b.solid ? 1 : 0.4);
    }
  }

  trail(kind: ProjectileKind, at: Vector3): void {
    const { x, y, z } = at;
    const still = { count: 1, out: 0.2, up: 0.1 };
    if (kind === 'shell') {
      this.burst(x, y, z, {
        ...still,
        color: 0x6a6f80,
        size: [0.4, 0.95],
        life: [0.35, 0.6],
        cover: 0.8,
        opacity: 0.45,
      });
      this.burst(x, y, z, {
        ...still,
        color: 0xff9a3d,
        size: [0.6, 0.1],
        life: [0.12, 0.2],
        cover: 0.3,
      });
    } else if (kind === 'shard') {
      this.burst(x, y, z, {
        ...still,
        color: 0x74dcff,
        size: [0.6, 0.05],
        life: [0.15, 0.3],
        cover: 0.5,
      });
    } else {
      this.burst(x, y, z, {
        ...still,
        color: 0xffe3a0,
        size: [0.3, 0.02],
        life: [0.08, 0.14],
        cover: 0.5,
      });
    }
  }

  update(seconds: number): void {
    this.batch.begin();
    for (const p of this.pool) {
      if (p.age >= p.life) continue;
      p.age += seconds;
      if (p.age >= p.life) continue;
      p.vy -= p.gravity * seconds;
      p.x += p.vx * seconds;
      p.y = Math.max(p.y + p.vy * seconds, 0.02);
      p.z += p.vz * seconds;
      p.turn += p.spin * seconds;
      const t = p.age / p.life;
      const i = this.batch.next();
      if (i === -1) break;
      this.batch.set(0, i, p.x, p.y, p.z, p.from + (p.to - p.from) * t);
      // Solid chips stay opaque and shrink, soft ones fade.
      this.batch.set(1, i, p.r, p.g, p.b, p.opacity * (p.solid ? 1 : 1 - t * t));
      this.batch.set(2, i, p.turn, p.solid, p.cover, 0);
    }
    this.batch.end();
  }

  clear(): void {
    for (const p of this.pool) p.life = 0;
  }
}
