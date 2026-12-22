import {
  BoxGeometry,
  type BufferGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  SphereGeometry,
} from 'three';
import { merge, part, type PartOptions } from './recipe.ts';

/** All enemies face +X and stand on y = 0. */
const STILL = [0, 0] as const;

const body = (geometry: BufferGeometry, options: PartOptions) =>
  part(geometry, { limb: STILL, ...options });

const box = (x: number, y: number, z: number) => new BoxGeometry(x, y, z);
const SIDES = [-1, 1] as const;

/** Small, hunched, all ears and claws. Reads as "fast" by its forward lean. */
function frostling(): BufferGeometry {
  const skin = 0x59b9e8;
  const dark = 0x2c6fb0;
  const ice = 0xd8f6ff;
  const parts = [
    body(new IcosahedronGeometry(0.36, 1), {
      color: skin,
      at: [0, 0.62, 0],
      scale: [1.25, 0.95, 0.95],
      rot: [0, 0, -0.35],
      jitter: 0.04,
    }),
    body(new IcosahedronGeometry(0.3, 1), { color: skin, at: [0.45, 0.88, 0], shade: 0.2 }),
    body(new ConeGeometry(0.1, 0.26, 5), {
      color: dark,
      at: [0.74, 0.84, 0],
      rot: [0, 0, -Math.PI / 2],
    }),
    // Ridge of ice spikes along the back.
    ...[0, 1, 2].map((i) =>
      body(new ConeGeometry(0.11, 0.42 - i * 0.07, 4), {
        color: ice,
        at: [0.12 - i * 0.24, 1.02 - i * 0.12, 0],
        rot: [0, 0, 0.55 + i * 0.2],
        shade: 0.1,
      }),
    ),
  ];
  for (const s of SIDES) {
    parts.push(
      body(new ConeGeometry(0.13, 0.62, 4), {
        color: skin,
        at: [0.3, 1.12, s * 0.34],
        rot: [s * 1.05, 0, 0.5],
      }),
      body(new SphereGeometry(0.075, 5, 4), {
        color: 0xfff3a0,
        at: [0.68, 0.98, s * 0.13],
        shade: 0,
      }),
      body(new CapsuleGeometry(0.09, 0.34, 2, 5), {
        color: dark,
        at: [-0.05, 0.26, s * 0.2],
        limb: [s, 0.5],
      }),
      body(box(0.28, 0.09, 0.18), { color: ice, at: [0.03, 0.05, s * 0.2], limb: [s, 0.5] }),
      body(new CapsuleGeometry(0.07, 0.36, 2, 5), {
        color: dark,
        at: [0.34, 0.48, s * 0.36],
        rot: [0, 0, 0.5],
        limb: [-s * 0.8, 0.75],
      }),
    );
  }
  return merge(parts);
}

/** Lopsided skeleton in rags. Reads as "walking dead" by its slack arms. */
function shambler(): BufferGeometry {
  const bone = 0xe9dfc3;
  const shadow = 0x6d5f56;
  const rag = 0x6b4a6d;
  const parts = [
    body(box(0.42, 0.24, 0.52), { color: shadow, at: [0, 0.78, 0] }),
    body(new CylinderGeometry(0.4, 0.26, 0.62, 7), {
      color: bone,
      at: [0.06, 1.2, 0],
      rot: [0.1, 0, -0.22],
      scale: [0.8, 1, 1.15],
    }),
    // Dark gaps between the ribs.
    ...[1.02, 1.2, 1.38].map((y) =>
      body(box(0.7, 0.06, 0.78), { color: shadow, at: [0.07, y, 0], rot: [0.1, 0, -0.22] }),
    ),
    body(new IcosahedronGeometry(0.31, 1), {
      color: bone,
      at: [0.32, 1.78, 0.05],
      scale: [1.05, 1.1, 0.92],
      rot: [0.2, 0, -0.2],
      shade: 0.15,
    }),
    body(box(0.26, 0.14, 0.3), { color: bone, at: [0.46, 1.53, 0.04], rot: [0.2, 0, -0.1] }),
    body(new ConeGeometry(0.46, 0.75, 6, 1, true), {
      color: rag,
      at: [-0.02, 0.72, 0],
      shade: 0.6,
    }),
    body(new ConeGeometry(0.17, 0.5, 5), {
      color: 0x9fdcff,
      at: [-0.12, 1.66, -0.44],
      rot: [-0.6, 0, 0.3],
      shade: 0.1,
    }),
    body(new ConeGeometry(0.12, 0.36, 5), {
      color: 0xcdeeff,
      at: [0.06, 1.6, -0.5],
      rot: [-0.8, 0, -0.2],
      shade: 0.1,
    }),
  ];
  for (const s of SIDES) {
    parts.push(
      body(new SphereGeometry(0.075, 5, 4), {
        color: 0x63e3ff,
        at: [0.59, 1.82, 0.05 + s * 0.13],
        shade: 0,
      }),
      body(new CapsuleGeometry(0.085, 0.55, 2, 5), {
        color: bone,
        at: [0, 0.36, s * 0.18],
        limb: [s * 0.8, 0.75],
      }),
      body(box(0.32, 0.1, 0.2), {
        color: shadow,
        at: [0.08, 0.05, s * 0.18],
        limb: [s * 0.8, 0.75],
      }),
      body(new CapsuleGeometry(0.075, 0.72, 2, 5), {
        color: bone,
        at: [0.3, 1, s * 0.52],
        rot: [s * 0.12, 0, 0.5 + s * 0.15],
        limb: [-s * 0.45, 1.4],
      }),
    );
  }
  return merge(parts);
}

/** Wall of muscle with plates grown into the hide. Reads as "slow" by its bulk. */
function brute(): BufferGeometry {
  const hide = 0x8a6a9c;
  const plate = 0x3f4658;
  const tusk = 0xf1e4c0;
  const parts = [
    body(new IcosahedronGeometry(0.85, 1), {
      color: hide,
      at: [-0.05, 1.45, 0],
      scale: [0.95, 1, 1.15],
      jitter: 0.06,
      shade: 0.5,
    }),
    body(new IcosahedronGeometry(0.62, 1), { color: 0xb08fb8, at: [0.3, 1.15, 0], shade: 0.4 }),
    // Overlapping iron plates over the shoulders and back.
    ...[0, 1, 2].map((i) =>
      body(new CylinderGeometry(0.78 - i * 0.12, 0.95 - i * 0.12, 0.3, 7), {
        color: plate,
        top: 0xb9d6ea,
        topAt: 0.8,
        at: [-0.32 - i * 0.07, 1.95 + i * 0.17, 0],
        rot: [0, 0, 0.5],
        scale: [0.8, 1, 1.15],
      }),
    ),
    body(new IcosahedronGeometry(0.36, 1), { color: hide, at: [0.72, 1.82, 0], shade: 0.25 }),
    body(box(0.3, 0.2, 0.5), { color: 0x6d4f80, at: [0.95, 1.66, 0] }),
    // Tree trunk club in the right fist.
    body(new CylinderGeometry(0.26, 0.13, 1.7, 7), {
      color: 0x5e4130,
      at: [0.85, 0.95, 1.2],
      rot: [0.15, 0, -1.05],
      limb: [0.25, 1.7],
    }),
    body(new CylinderGeometry(0.3, 0.3, 0.2, 7), {
      color: plate,
      at: [1.32, 1.22, 1.24],
      rot: [0.15, 0, -1.05],
      limb: [0.25, 1.7],
    }),
  ];
  for (const s of SIDES) {
    parts.push(
      body(new ConeGeometry(0.08, 0.36, 5), {
        color: tusk,
        at: [1.08, 1.84, s * 0.2],
        rot: [s * 0.25, 0, -0.35],
        shade: 0,
      }),
      body(new SphereGeometry(0.06, 5, 4), {
        color: 0xff8f4a,
        at: [1.03, 1.95, s * 0.15],
        shade: 0,
      }),
      body(new CapsuleGeometry(0.27, 0.8, 2, 7), {
        color: hide,
        at: [0.35, 1.05, s * 1.02],
        rot: [s * 0.18, 0, 0.35],
        limb: [s * 0.25, 1.7],
        shade: 0.5,
      }),
      body(new CylinderGeometry(0.34, 0.3, 0.32, 7), {
        color: plate,
        at: [0.5, 0.72, s * 1.08],
        rot: [0, 0, 0.35],
        limb: [s * 0.25, 1.7],
      }),
      body(new CylinderGeometry(0.28, 0.36, 0.8, 7), {
        color: 0x6d4f80,
        at: [0, 0.4, s * 0.42],
        limb: [-s * 0.45, 0.9],
      }),
    );
  }
  return merge(parts);
}

/** Upright and armored, with a tall rune banner that marks it as the priority target. */
function knight(): BufferGeometry {
  const steel = 0x7f9ac0;
  const dark = 0x35425f;
  const trim = 0xd9b45a;
  const rune = 0x7df0ff;
  const cloth = 0x3b3a86;
  const parts = [
    body(new CylinderGeometry(0.5, 0.36, 0.85, 8), {
      color: steel,
      at: [0, 1.3, 0],
      scale: [0.8, 1, 1.1],
    }),
    body(new CylinderGeometry(0.44, 0.56, 0.5, 8), { color: cloth, at: [0, 0.75, 0], shade: 0.55 }),
    body(new CylinderGeometry(0.45, 0.45, 0.12, 8), { color: trim, at: [0, 0.96, 0] }),
    body(new CylinderGeometry(0.29, 0.33, 0.46, 8), {
      color: steel,
      at: [0.03, 1.98, 0],
      shade: 0.2,
    }),
    body(new ConeGeometry(0.31, 0.28, 8), { color: steel, at: [0.03, 2.34, 0], shade: 0.1 }),
    body(box(0.1, 0.09, 0.42), { color: rune, at: [0.31, 2.02, 0], shade: 0 }),
    body(box(0.09, 0.4, 0.09), { color: trim, at: [0.31, 1.98, 0] }),
    // Banner on the back.
    body(new CylinderGeometry(0.05, 0.05, 2.5, 5), { color: 0x5b4032, at: [-0.48, 2.05, 0] }),
    body(box(0.07, 1.05, 0.8), { color: cloth, at: [-0.5, 2.72, 0], shade: 0.3 }),
    body(box(0.11, 0.1, 1), { color: trim, at: [-0.49, 3.28, 0] }),
    body(box(0.12, 0.44, 0.44), {
      color: rune,
      at: [-0.5, 2.78, 0],
      rot: [Math.PI / 4, 0, 0],
      shade: 0,
    }),
    // Kite shield on the left, ice blade on the right.
    body(new CylinderGeometry(0.48, 0.3, 0.12, 6), {
      color: dark,
      at: [0.34, 1.16, -0.66],
      rot: [0, 0, -Math.PI / 2],
      scale: [1, 1, 0.85],
      limb: [0.15, 1.6],
    }),
    body(new ConeGeometry(0.16, 0.14, 4), {
      color: rune,
      at: [0.45, 1.16, -0.66],
      rot: [0, 0, -Math.PI / 2],
      shade: 0,
      limb: [0.15, 1.6],
    }),
    body(box(0.09, 1.25, 0.2), {
      color: 0xbfeeff,
      at: [0.72, 1.45, 0.66],
      rot: [0, 0, -0.5],
      shade: 0,
      limb: [0.3, 1.6],
    }),
    body(box(0.12, 0.1, 0.46), {
      color: trim,
      at: [0.4, 0.95, 0.66],
      rot: [0, 0, -0.5],
      limb: [0.3, 1.6],
    }),
  ];
  for (const s of SIDES) {
    parts.push(
      body(new IcosahedronGeometry(0.29, 1), { color: steel, at: [0, 1.68, s * 0.58], shade: 0.4 }),
      body(new ConeGeometry(0.1, 0.34, 5), {
        color: 0xcdeeff,
        at: [0, 1.98, s * 0.64],
        rot: [s * 0.3, 0, 0],
      }),
      body(new CapsuleGeometry(0.12, 0.42, 2, 6), {
        color: dark,
        at: [0.12, 1.25, s * 0.64],
        rot: [0, 0, 0.5],
        limb: [s * 0.2, 1.6],
      }),
      body(new CylinderGeometry(0.17, 0.2, 0.6, 7), {
        color: dark,
        at: [0, 0.3, s * 0.23],
        limb: [s * 0.6, 0.75],
      }),
    );
  }
  return merge(parts);
}

const RECIPES: Record<string, () => BufferGeometry> = {
  frostling_runner: frostling,
  bone_shambler: shambler,
  ironhide_brute: brute,
  rimeguard_knight: knight,
};

export function enemyGeometry(id: string): BufferGeometry {
  const recipe = RECIPES[id];
  if (!recipe) throw new Error(`No model for enemy "${id}"`);
  return recipe();
}
