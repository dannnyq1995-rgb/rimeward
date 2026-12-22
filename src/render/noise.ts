import { createRng, deriveSeed, nextFloat, type Rng } from '../sim/rng.ts';

/** Seeded helper for scenery. Visual only, never shared with the simulation's streams. */
export class VisualRandom {
  private readonly rng: Rng;

  constructor(seed: number, label = '') {
    this.rng = createRng(deriveSeed(seed, label));
  }

  range(min: number, max: number): number {
    return min + (max - min) * nextFloat(this.rng);
  }

  pick<T>(items: readonly T[]): T {
    return items[Math.floor(nextFloat(this.rng) * items.length)]!;
  }
}

function lattice(ix: number, iz: number, seed: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Smooth value noise in [0, 1]. */
export function valueNoise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const top = lattice(ix, iz, seed) * (1 - ux) + lattice(ix + 1, iz, seed) * ux;
  const bottom = lattice(ix, iz + 1, seed) * (1 - ux) + lattice(ix + 1, iz + 1, seed) * ux;
  return top * (1 - uz) + bottom * uz;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(Math.max((x - edge0) / (edge1 - edge0), 0), 1);
  return t * t * (3 - 2 * t);
}
