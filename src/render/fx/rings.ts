import { Color } from 'three';
import { premultiplied, QuadBatch } from './billboards.ts';

const VERTEX = /* glsl */ `
  attribute vec4 aPlace; // xyz, radius
  attribute vec4 aColor; // rgb, opacity
  attribute vec4 aStyle; // line width, fill opacity
  varying vec2 vPoint;
  varying vec4 vColor;
  varying vec3 vStyle;

  void main() {
    float size = aPlace.w + 0.2;
    vPoint = (uv * 2.0 - 1.0) * size;
    vColor = aColor;
    vStyle = vec3(aStyle.xy, aPlace.w);
    vec3 world = aPlace.xyz + vec3(position.x, 0.0, -position.y) * 2.0 * size;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec2 vPoint;
  varying vec4 vColor;
  varying vec3 vStyle;

  void main() {
    float d = length(vPoint);
    float soft = fwidth(d) + 0.02;
    float inside = 1.0 - smoothstep(vStyle.z - soft, vStyle.z, d);
    float line = inside * smoothstep(vStyle.z - vStyle.x - soft, vStyle.z - vStyle.x, d);
    float a = max(line, inside * vStyle.y) * vColor.a;
    if (a < 0.004) discard;
    ${premultiplied('vColor.rgb', 'a')}
  }
`;

interface Wave {
  x: number;
  z: number;
  radius: number;
  color: number;
  age: number;
  life: number;
}

/** Circles on the ground: ranges, selection and shockwaves. */
export class Rings {
  private readonly batch = new QuadBatch({
    capacity: 160,
    attributes: ['aPlace', 'aColor', 'aStyle'],
    vertex: VERTEX,
    fragment: FRAGMENT,
  });
  readonly mesh = this.batch.mesh;
  private readonly waves: Wave[] = [];
  private readonly color = new Color();

  /** Expanding ring that fades out. */
  shockwave(x: number, z: number, radius: number, color: number, life = 0.35): void {
    this.waves.push({ x, z, radius, color, age: 0, life });
  }

  begin(seconds: number): void {
    this.batch.begin();
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const wave = this.waves[i]!;
      wave.age += seconds;
      const t = wave.age / wave.life;
      if (t >= 1) {
        this.waves.splice(i, 1);
        continue;
      }
      const eased = 1 - (1 - t) ** 3;
      this.add(wave.x, wave.z, wave.radius * eased, wave.color, 1 - t, 0.4 * (1 - t) + 0.08, 0.25);
    }
  }

  /** Draws a circle for this frame only. */
  add(
    x: number,
    z: number,
    radius: number,
    color: number,
    opacity: number,
    line: number,
    fill = 0,
    y = 0.36,
  ): void {
    const i = this.batch.next();
    if (i === -1) return;
    this.color.set(color);
    this.batch.set(0, i, x, y, z, radius);
    this.batch.set(1, i, this.color.r, this.color.g, this.color.b, opacity);
    this.batch.set(2, i, line, fill, 0, 0);
  }

  end(): void {
    this.batch.end();
  }

  clear(): void {
    this.waves.length = 0;
  }
}
