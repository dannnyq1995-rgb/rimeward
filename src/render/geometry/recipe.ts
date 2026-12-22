import { type BufferGeometry, Color, Euler, Float32BufferAttribute, Matrix4 } from 'three';
import { Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { valueNoise } from '../noise.ts';

type Vec3 = readonly [number, number, number];

export interface PartOptions {
  color: number;
  /** Color for faces that point upwards, e.g. snow on a roof. */
  top?: number;
  /** How far a face must point up (normal.y) to get the top color. */
  topAt?: number;
  at?: Vec3;
  rot?: Vec3;
  scale?: number | Vec3;
  /** Darkening at the part's base, 0..1. Fakes contact shadow and a painted gradient. */
  shade?: number;
  /** Random displacement of corners, for rough stone and snow. */
  jitter?: number;
  /**
   * Walk animation: how far the part swings (-1..1, the sign sets the side) and the height of
   * the joint it swings around. Every part of an animated model needs it, 0 = still.
   */
  limb?: readonly [swing: number, pivotY: number];
}

const toVector = (s: number | Vec3) =>
  typeof s === 'number' ? new Vector3(s, s, s) : new Vector3(...s);

/** Turns a primitive into a flat-shaded, vertex-colored piece of a model. */
export function part(source: BufferGeometry, options: PartOptions): BufferGeometry {
  const { color, top, topAt = 0.45, at = [0, 0, 0], rot = [0, 0, 0] } = options;
  const { scale = 1, shade = 0.35, jitter = 0 } = options;

  const geometry = source.index ? source.toNonIndexed() : source.clone();
  source.dispose();
  geometry.deleteAttribute('uv');
  geometry.applyMatrix4(
    new Matrix4().compose(
      new Vector3(...at),
      new Quaternion().setFromEuler(new Euler(...rot)),
      toVector(scale),
    ),
  );

  const position = geometry.getAttribute('position');
  if (jitter > 0) {
    // Displace by position, so corners shared between faces stay together.
    for (let i = 0; i < position.count; i++) {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      const offset = (seed: number) => (valueNoise(x * 3.7 + y * 5.3, z * 4.1, seed) - 0.5) * 2;
      position.setXYZ(i, x + offset(1) * jitter, y + offset(2) * jitter, z + offset(3) * jitter);
    }
  }
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();

  const normal = geometry.getAttribute('normal');
  const { min, max } = geometry.boundingBox!;
  const height = Math.max(max.y - min.y, 1e-6);
  const base = new Color(color);
  const upper = new Color(top ?? color);
  const colors = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const face = Math.floor(i / 3);
    const isTop = top !== undefined && normal.getY(i) > topAt;
    const c = isTop ? upper : base;
    const lift = isTop ? 1 : 1 - shade * (1 - (position.getY(i) - min.y) / height);
    // A small tint per face keeps large surfaces from looking plastic.
    const tint = lift * (0.95 + 0.1 * valueNoise(face * 1.7, face * 0.3, 11));
    colors.set([c.r * tint, c.g * tint, c.b * tint], i * 3);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  if (options.limb) {
    const limb = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i++) limb.set(options.limb, i * 2);
    geometry.setAttribute('limb', new Float32BufferAttribute(limb, 2));
  }
  return geometry;
}

/** Merges parts into one geometry, so a whole model costs one draw call. */
export function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}
