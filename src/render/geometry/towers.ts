import {
  BoxGeometry,
  type BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  OctahedronGeometry,
  SphereGeometry,
} from 'three';
import { merge, part } from './recipe.ts';

export interface TowerModel {
  base: BufferGeometry;
  /** Moving part. Faces +X, its origin is the pivot. */
  head: BufferGeometry;
  headHeight: number;
  /** 'aim' turns towards the target, 'float' spins and hovers. */
  headMotion: 'aim' | 'float';
}

const STONE = 0x969db3;
const STONE_DARK = 0x626a84;
const WOOD = 0x7a5237;
const WOOD_DARK = 0x54371f;
const IRON = 0x3d4356;
const GOLD = 0xe5b04a;
const SNOW = 0xf4f9ff;
const BLUE = 0x2f62bd;
const EMBER = 0xff9a3d;
const ICE = 0x8fe3ff;
const ICE_DEEP = 0x4a86e8;

const box = (x: number, y: number, z: number) => new BoxGeometry(x, y, z);
const drum = (top: number, bottom: number, height: number, sides = 8) =>
  new CylinderGeometry(top, bottom, height, sides);
/** Evenly spaced angles around the tower. */
const around = (count: number, turn = 0) =>
  Array.from({ length: count }, (_, i) => turn + (i / count) * Math.PI * 2);

/** Slim watchtower with a giant crossbow. Grows taller, then gains banners and a second bow. */
function arbalest(tier: number): TowerModel {
  const height = 1.9 + tier * 0.65;
  const parts = [
    part(drum(0.92, 1, 0.5), { color: STONE_DARK, at: [0, 0.05, 0] }),
    part(drum(0.6, 0.78, height), { color: STONE, at: [0, height / 2, 0], jitter: 0.04 }),
    part(drum(0.95, 0.62, 0.35), { color: WOOD_DARK, at: [0, height, 0] }),
    part(drum(1, 1, 0.14), { color: WOOD, at: [0, height + 0.22, 0] }),
    ...around(8, Math.PI / 8).map((a) =>
      part(box(0.2, 0.34, 0.36), {
        color: tier === 3 ? GOLD : STONE,
        top: SNOW,
        at: [Math.cos(a) * 0.86, height + 0.42, Math.sin(a) * 0.86],
        rot: [0, -a, 0],
      }),
    ),
    // Door towards the camera.
    part(box(0.42, 0.75, 0.2), { color: WOOD_DARK, at: [0, 0.6, 0.72] }),
  ];
  if (tier >= 2) {
    parts.push(part(drum(0.72, 0.74, 0.16), { color: GOLD, at: [0, height * 0.62, 0] }));
    for (const a of around(4, Math.PI / 4)) {
      const [x, z] = [Math.cos(a), Math.sin(a)];
      parts.push(
        part(box(0.08, 1, 0.42), {
          color: BLUE,
          at: [x * 0.74, height * 0.72, z * 0.74],
          rot: [0, -a, 0.08],
        }),
      );
    }
  }
  if (tier === 3) {
    for (const a of around(4)) {
      parts.push(
        part(new ConeGeometry(0.13, 0.8, 5), {
          color: GOLD,
          at: [Math.cos(a) * 0.98, height + 0.75, Math.sin(a) * 0.98],
        }),
      );
    }
  }

  const bows = tier === 3 ? [0, 0.34] : [0];
  const reach = 0.85 + tier * 0.12;
  const head = [
    part(drum(0.16, 0.24, 0.4, 6), { color: IRON, at: [0, 0.1, 0] }),
    part(box(1.5, 0.2, 0.24), { color: WOOD, at: [0.1, 0.38, 0] }),
    part(box(0.34, 0.34, 0.36), { color: IRON, at: [-0.5, 0.38, 0] }),
  ];
  for (const lift of bows) {
    head.push(
      part(new ConeGeometry(0.1, 0.36, 5), {
        color: tier === 1 ? 0xd4dbe8 : GOLD,
        at: [1.02, 0.54 + lift, 0],
        rot: [0, 0, -Math.PI / 2],
        shade: 0,
      }),
      part(box(1.1, 0.08, 0.08), { color: 0xc9b48e, at: [0.4, 0.54 + lift, 0] }),
    );
    for (const s of [-1, 1]) {
      head.push(
        part(box(0.15, 0.14, reach), {
          color: tier === 1 ? WOOD_DARK : IRON,
          at: [0.5, 0.46 + lift, s * reach * 0.48],
          rot: [0, s * 0.35, 0],
        }),
        part(new SphereGeometry(0.11, 5, 4), {
          color: GOLD,
          at: [0.35, 0.46 + lift, s * reach * 0.93],
        }),
        part(box(0.75, 0.035, 0.035), {
          color: 0xf3ead6,
          at: [0, 0.5 + lift, s * reach * 0.47],
          rot: [0, s * 0.95, 0],
          shade: 0,
        }),
      );
    }
  }
  return { base: merge(parts), head: merge(head), headHeight: height + 0.3, headMotion: 'aim' };
}

/** Squat bunker with a fat barrel. Every tier adds plating and a wider muzzle. */
function mortar(tier: number): TowerModel {
  const height = 0.95 + tier * 0.28;
  const parts = [
    part(drum(1, 1.06, 0.4, 6), { color: STONE_DARK, at: [0, 0.05, 0] }),
    part(drum(0.82, 1, height, 6), { color: STONE, at: [0, height / 2, 0], jitter: 0.05 }),
    part(drum(0.96, 0.9, 0.24, 6), {
      color: tier === 3 ? GOLD : IRON,
      top: SNOW,
      topAt: 2,
      at: [0, height + 0.05, 0],
    }),
    ...around(6, Math.PI / 6).map((a) =>
      part(box(0.2, height * 0.95, 0.24), {
        color: tier === 1 ? WOOD_DARK : IRON,
        at: [Math.cos(a) * 0.87, height * 0.48, Math.sin(a) * 0.87],
        rot: [0, -a, 0.12],
      }),
    ),
    // Shells stacked at the side.
    ...[
      [0.72, 0.28, 0.82],
      [0.95, 0.28, 0.6],
      [0.83, 0.56, 0.7],
    ].map(([x, y, z]) =>
      part(new IcosahedronGeometry(0.19, 1), { color: 0x23262f, at: [x!, y!, z!], shade: 0.2 }),
    ),
  ];
  if (tier >= 2) {
    // Glowing furnace slits.
    for (const a of around(3, Math.PI / 2)) {
      parts.push(
        part(box(0.12, 0.2, 0.4), {
          color: EMBER,
          at: [Math.cos(a) * 0.86, height * 0.45, Math.sin(a) * 0.86],
          rot: [0, -a, 0],
          shade: 0,
        }),
      );
    }
  }

  const bore = 0.36 + tier * 0.06;
  const length = 1.15 + tier * 0.17;
  const tilt = 0.62;
  const along = (d: number) => [Math.sin(tilt) * d, Math.cos(tilt) * d + 0.1, 0] as const;
  const ring = (d: number, radius: number, color: number, thickness = 0.16) =>
    part(drum(radius, radius, thickness, 9), { color, at: along(d), rot: [0, 0, -tilt] });
  const head = [
    part(new IcosahedronGeometry(bore * 1.35, 1), { color: IRON, at: [0, 0.05, 0] }),
    part(drum(bore, bore * 1.12, length, 9), {
      color: 0x565f78,
      at: along(length / 2),
      rot: [0, 0, -tilt],
    }),
    ring(length * 0.35, bore * 1.2, GOLD),
    ring(length, bore * 1.24, tier === 3 ? GOLD : IRON, 0.24),
    // The dark bore, from tier 2 on with a glowing rim.
    ring(length + 0.1, bore * 0.92, tier === 1 ? IRON : EMBER, 0.1),
    ring(length + 0.12, bore * 0.74, 0x15171d, 0.1),
  ];
  if (tier === 3) head.push(ring(length * 0.68, bore * 1.18, GOLD));
  for (const s of [-1, 1]) {
    head.push(part(box(0.5, 0.5, 0.14), { color: WOOD_DARK, at: [0, 0.1, s * (bore + 0.16)] }));
  }
  return { base: merge(parts), head: merge(head), headHeight: height + 0.25, headMotion: 'aim' };
}

/** Rune-carved needle under a hovering crystal, with ice creeping up as it grows. */
function frost(tier: number): TowerModel {
  const height = 1.9 + tier * 0.6;
  const parts = [
    part(drum(0.95, 1.05, 0.4, 6), { color: STONE_DARK, top: SNOW, at: [0, 0.05, 0] }),
    part(drum(0.7, 0.84, 0.4, 4), {
      color: STONE,
      top: SNOW,
      at: [0, 0.42, 0],
      rot: [0, Math.PI / 4, 0],
    }),
    part(drum(0.27, 0.56, height, 4), {
      color: 0x6379ad,
      at: [0, 0.4 + height / 2, 0],
      rot: [0, Math.PI / 4, 0],
      shade: 0.45,
    }),
  ];
  // Runes on the four faces.
  for (const a of around(4)) {
    for (let i = 0; i < tier + 1; i++) {
      const y = 1.05 + i * 0.52;
      const out = 0.42 - ((y - 0.4) / height) * 0.2;
      parts.push(
        part(box(0.07, 0.26, 0.15), {
          color: ICE,
          at: [Math.cos(a) * out, y, Math.sin(a) * out],
          rot: [0, -a, 0.12],
          shade: 0,
        }),
      );
    }
  }
  around(3 + tier * 2, 0.3).forEach((a, i) => {
    const size = 0.5 + ((i * 5) % 4) * 0.14 + tier * 0.1;
    parts.push(
      part(new ConeGeometry(0.17, size, 5), {
        color: i % 2 === 0 ? ICE : ICE_DEEP,
        at: [Math.cos(a) * 0.82, 0.2 + size / 2, Math.sin(a) * 0.82],
        rot: [Math.sin(a) * 0.35, i, -Math.cos(a) * 0.35],
      }),
    );
  });
  if (tier === 3) {
    parts.push(
      part(drum(0.52, 0.4, 0.16, 4), {
        color: GOLD,
        at: [0, height + 0.3, 0],
        rot: [0, Math.PI / 4, 0],
      }),
    );
  }

  const size = 0.32 + tier * 0.07;
  const head = [
    part(new OctahedronGeometry(size), { color: ICE, scale: [1, 1.6, 1], shade: 0.3 }),
    ...around(tier === 1 ? 0 : tier * 2).map((a) =>
      part(new OctahedronGeometry(0.13), {
        color: 0xd9f8ff,
        at: [Math.cos(a) * (size + 0.32), 0, Math.sin(a) * (size + 0.32)],
        scale: [1, 1.8, 1],
        shade: 0,
      }),
    ),
  ];
  return {
    base: merge(parts),
    head: merge(head),
    headHeight: height + 0.75 + size,
    headMotion: 'float',
  };
}

const RECIPES: Record<string, (tier: number) => TowerModel> = { arbalest, mortar, frost };

const cache = new Map<string, TowerModel>();

/** Models are shared by the playfield, the build ghost and the portraits. */
export function towerModel(id: string, tier: number): TowerModel {
  const key = `${id}/${tier}`;
  let model = cache.get(key);
  if (!model) {
    const recipe = RECIPES[id];
    if (!recipe) throw new Error(`No model for tower "${id}"`);
    model = recipe(tier);
    cache.set(key, model);
  }
  return model;
}
