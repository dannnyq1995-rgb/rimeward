import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
} from 'three';
import type { MapPalette } from '../../data/types.ts';
import { merge, part } from './recipe.ts';

const STONE = 0x8d93a8;
const STONE_DARK = 0x666d86;
const SNOW = 0xf4f9ff;
const WOOD = 0x6b4a34;
const IRON = 0x3c4152;
const GOLD = 0xe0ac45;
const BANNER = 0x2f5fb3;
const ROOF = 0x3a5f96;

/** Snow-laden fir. `variant` changes foliage color and number of tiers. */
export function pine(palette: MapPalette, variant: number): BufferGeometry {
  const foliage = palette.foliage[variant % palette.foliage.length]!;
  const parts = [
    part(new CylinderGeometry(0.16, 0.26, 1, 6), { color: palette.bark, at: [0, 0.4, 0] }),
  ];
  const tiers = 3 + (variant % 2);
  for (let i = 0; i < tiers; i++) {
    const radius = 1.25 - i * (0.9 / tiers);
    const y = 1.25 + i * 0.85;
    const lean = ((i % 2) - 0.5) * 0.09;
    parts.push(
      part(new ConeGeometry(radius, 1.5, 7), {
        color: foliage,
        at: [0, y, 0],
        rot: [lean, i * 0.9, lean],
        shade: 0.55,
        jitter: 0.1,
      }),
      part(new ConeGeometry(radius * 0.74, 1, 7), {
        color: SNOW,
        at: [0, y + 0.36, 0],
        rot: [lean, i * 0.9, lean],
        shade: 0.22,
        jitter: 0.06,
      }),
    );
  }
  return merge(parts);
}

export function rock(palette: MapPalette, variant: number): BufferGeometry {
  const wide = 1 + (variant % 3) * 0.25;
  return merge([
    part(new IcosahedronGeometry(1, 1), {
      color: palette.rock,
      top: palette.rockTop,
      topAt: 0.62,
      scale: [wide, 0.8, 1],
      rot: [0, variant, 0.2],
      at: [0, 0.25, 0],
      jitter: 0.3,
      shade: 0.5,
    }),
    part(new IcosahedronGeometry(0.5, 0), {
      color: palette.rock,
      top: palette.rockTop,
      topAt: 0.6,
      at: [wide, 0.12, 0.4],
      jitter: 0.15,
      shade: 0.5,
    }),
  ]);
}

/** A faceted peak for the horizon around the map. Base radius 1, height 1. */
export function peak(palette: MapPalette, variant: number): BufferGeometry {
  return merge([
    part(new ConeGeometry(1, 1, 8 + (variant % 3), 5), {
      color: palette.rock,
      top: palette.rockTop,
      topAt: 0.6 + 0.05 * (variant % 2),
      at: [0, 0.5, 0],
      rot: [0, variant * 1.3, 0],
      jitter: 0.17,
      shade: 0.25,
    }),
  ]);
}

/** Broken column from an older bastion. */
export function ruin(variant: number): BufferGeometry {
  const height = 1.6 + (variant % 3) * 0.7;
  return merge([
    part(new BoxGeometry(1.5, 0.35, 1.5), { color: STONE_DARK, top: SNOW, at: [0, 0.15, 0] }),
    part(new CylinderGeometry(0.46, 0.55, height, 8), {
      color: STONE,
      top: SNOW,
      at: [0, 0.3 + height / 2, 0],
      jitter: 0.06,
    }),
    part(new CylinderGeometry(0.45, 0.45, 1.3, 8), {
      color: STONE,
      top: SNOW,
      topAt: 0.7,
      at: [1.3, 0.35, 0.7],
      rot: [0.1, 0.5 + variant, Math.PI / 2],
    }),
  ]);
}

/** Roadside brazier. The flame is drawn separately as a glow. */
export function brazier(): BufferGeometry {
  return merge([
    part(new CylinderGeometry(0.32, 0.42, 0.3, 8), { color: STONE_DARK, at: [0, 0.12, 0] }),
    part(new CylinderGeometry(0.09, 0.13, 1.1, 6), { color: IRON, at: [0, 0.75, 0] }),
    part(new CylinderGeometry(0.42, 0.2, 0.34, 8), { color: IRON, at: [0, 1.4, 0] }),
    part(new CylinderGeometry(0.46, 0.46, 0.08, 8), { color: GOLD, at: [0, 1.56, 0] }),
    part(new SphereGeometry(0.3, 6, 4), { color: 0xffb347, at: [0, 1.6, 0], shade: 0 }),
  ]);
}

/** The gate the player defends. Faces +X, with the road running through the arch. */
export function bastionGate(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const z = side * 3.1;
    parts.push(
      part(new CylinderGeometry(1.75, 2.15, 1.2, 8), { color: STONE_DARK, at: [0, 0.5, z] }),
      part(new CylinderGeometry(1.5, 1.75, 5, 8), { color: STONE, at: [0, 3.2, z], jitter: 0.07 }),
      part(new CylinderGeometry(1.95, 1.55, 0.7, 8), {
        color: STONE_DARK,
        top: SNOW,
        at: [0, 5.9, z],
      }),
      part(new ConeGeometry(1.75, 2.6, 8), { color: ROOF, at: [0, 8, z], shade: 0.4 }),
      part(new ConeGeometry(1.12, 1.55, 8), { color: SNOW, at: [0, 8.63, z], shade: 0.15 }),
      part(new SphereGeometry(0.24, 6, 5), { color: GOLD, at: [0, 9.5, z] }),
      // Banner with a gold bar and tip, facing the oncoming enemies.
      part(new BoxGeometry(0.1, 2.7, 1.15), { color: BANNER, at: [-1.72, 3.6, z], shade: 0.25 }),
      part(new BoxGeometry(0.16, 0.16, 1.4), { color: GOLD, at: [-1.74, 5, z] }),
      part(new BoxGeometry(0.14, 0.5, 0.5), {
        color: GOLD,
        at: [-1.76, 3.8, z],
        rot: [Math.PI / 4, 0, 0],
      }),
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      parts.push(
        part(new BoxGeometry(0.5, 0.6, 0.5), {
          color: STONE,
          top: SNOW,
          at: [Math.cos(a) * 1.65, 6.45, z + Math.sin(a) * 1.65],
          rot: [0, -a, 0],
        }),
      );
    }
  }
  parts.push(
    part(new BoxGeometry(1.7, 1.5, 3.6), { color: STONE, top: SNOW, at: [0, 4.4, 0] }),
    part(new BoxGeometry(1.9, 0.3, 3.7), { color: GOLD, at: [0, 3.62, 0] }),
  );
  for (let i = -1; i <= 1; i++) {
    parts.push(
      part(new BoxGeometry(1.7, 0.6, 0.6), { color: STONE, top: SNOW, at: [0, 5.4, i * 1.15] }),
    );
  }
  // Raised portcullis: only the spikes show below the arch.
  for (let i = -3; i <= 3; i++) {
    parts.push(
      part(new ConeGeometry(0.1, 0.7, 4), {
        color: IRON,
        at: [0, 3.2, i * 0.4],
        rot: [Math.PI, 0, 0],
      }),
    );
  }
  return merge(parts);
}

/** Ring of ice shards around the rift the enemies come from. */
export function riftShards(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const count = 13;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    // Leave the side facing +X open, where the road leads out.
    if (Math.cos(a) > 0.72) continue;
    const height = 2.4 + ((i * 7) % 5) * 0.75;
    const radius = 2.7 + ((i * 3) % 4) * 0.2;
    parts.push(
      part(new ConeGeometry(0.62, height, 5), {
        color: i % 3 === 0 ? 0x6f7ff0 : 0x7fd4f7,
        at: [Math.cos(a) * radius, height * 0.42, Math.sin(a) * radius],
        rot: [Math.sin(a) * 0.32, i, -Math.cos(a) * 0.32],
        shade: 0.5,
        jitter: 0.08,
      }),
    );
  }
  return merge(parts);
}

export function woodPile(): BufferGeometry {
  const logs = [
    [0, 0.25, 0],
    [0, 0.25, 0.52],
    [0, 0.68, 0.26],
  ] as const;
  return merge([
    ...logs.map((at) =>
      part(new CylinderGeometry(0.26, 0.26, 2, 7), {
        color: WOOD,
        top: SNOW,
        topAt: 0.8,
        at,
        rot: [0, 0, Math.PI / 2],
      }),
    ),
    part(new BoxGeometry(0.8, 0.8, 0.8), { color: 0x8a6238, top: SNOW, at: [1.8, 0.4, 0.2] }),
  ]);
}
