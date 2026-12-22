/** Seeded random numbers. State is a plain uint32, so it can be saved and hashed. */
export interface Rng {
  state: number;
}

/** One independent stream per system: extra draws in one never shift another. */
export const STREAM_NAMES = ['spawns', 'combat', 'events', 'shop', 'relics'] as const;
export type StreamName = (typeof STREAM_NAMES)[number];
export type RngStreams = Record<StreamName, Rng>;

export function createRng(seed: number): Rng {
  return { state: seed >>> 0 };
}

/** mulberry32: uniform float in [0, 1). */
export function nextFloat(rng: Rng): number {
  rng.state = (rng.state + 0x6d2b79f5) >>> 0;
  let t = rng.state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Uniform integer in [min, max], both inclusive. */
export function nextInt(rng: Rng, min: number, max: number): number {
  return min + Math.floor(nextFloat(rng) * (max - min + 1));
}

/** Derives a stream seed from the run seed and a label (FNV-1a plus a final mix). */
export function deriveSeed(seed: number, label: string): number {
  let h = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < label.length; i++) {
    h = Math.imul(h ^ label.charCodeAt(i), 0x01000193);
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export function createStreams(seed: number): RngStreams {
  const entries = STREAM_NAMES.map((name) => [name, createRng(deriveSeed(seed, name))] as const);
  return Object.fromEntries(entries) as RngStreams;
}
