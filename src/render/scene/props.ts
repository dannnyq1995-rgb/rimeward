import { type BufferGeometry, Color, Euler, Group, InstancedMesh, Matrix4, Mesh } from 'three';
import { Quaternion, Vector3 } from 'three';
import type { MapData } from '../../data/types.ts';
import { type LanePath, type PathPoint, TILE_SIZE } from '../../sim/path.ts';
import {
  bastionGate,
  brazier,
  peak,
  pine,
  riftShards,
  rock,
  ruin,
  woodPile,
} from '../geometry/scenery.ts';
import { toonMaterial } from '../materials.ts';
import { valueNoise, VisualRandom } from '../noise.ts';
import type { Glow } from './glows.ts';
import type { Terrain } from './ground.ts';

interface Placement {
  x: number;
  y: number;
  z: number;
  turn: number;
  scale: number | readonly [number, number, number];
}

const material = toonMaterial();

function instanced(geometry: BufferGeometry, places: Placement[], tint: VisualRandom) {
  const mesh = new InstancedMesh(geometry, material, places.length);
  const matrix = new Matrix4();
  const color = new Color();
  places.forEach((p, i) => {
    const scale = typeof p.scale === 'number' ? ([p.scale, p.scale, p.scale] as const) : p.scale;
    matrix.compose(
      new Vector3(p.x, p.y, p.z),
      new Quaternion().setFromEuler(new Euler(0, p.turn, 0)),
      new Vector3(...scale),
    );
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, color.setScalar(tint.range(0.86, 1.06)));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

/** Splits placements over several model variants, one instanced mesh each. */
function variants(
  count: number,
  build: (variant: number) => BufferGeometry,
  places: Placement[],
  tint: VisualRandom,
): InstancedMesh[] {
  return Array.from({ length: count }, (_, v) => {
    const own = places.filter((_, i) => i % count === v);
    return instanced(build(v), own, tint);
  }).filter((mesh) => mesh.count > 0);
}

/** Everything that stands on the ground but does not take part in the game. */
export function createProps(map: MapData, path: LanePath, terrain: Terrain) {
  const group = new Group();
  const glows: Glow[] = [];
  const random = new VisualRandom(map.scenerySeed, 'props');
  const { palette } = map;
  const halfW = (map.cols * TILE_SIZE) / 2;
  const halfD = (map.rows * TILE_SIZE) / 2;

  const place = (x: number, z: number, scale: number, sink = 0.1): Placement => ({
    x,
    y: terrain.heightAt(x, z) - sink,
    z,
    turn: random.range(0, Math.PI * 2),
    scale,
  });
  /** How far a point lies outside the build grid, 0 inside. */
  const outside = (x: number, z: number) => Math.max(Math.abs(x) - halfW, Math.abs(z) - halfD, 0);

  const pines: Placement[] = [];
  const rocks: Placement[] = [];
  for (let i = 0; i < 2600; i++) {
    const x = random.range(-terrain.width / 2 + 1, terrain.width / 2 - 1);
    const z = random.range(-terrain.depth / 2 + 1, terrain.depth / 2 - 1);
    const chance = random.range(0, 1);
    const scale = random.range(0.75, 1.35);
    const away = outside(x, z);
    // Forest hugs the rim. The build area stays open except for its outermost edge.
    if (away < 0.8 || path.distanceTo(x, z) < 4.5) continue;
    const grove = valueNoise(x * 0.13, z * 0.13, map.scenerySeed + 5);
    if (chance < 0.42 * grove) pines.push(place(x, z, scale));
    else if (chance > 0.982) rocks.push(place(x, z, scale * 1.1, 0.2));
  }
  group.add(...variants(4, (v) => pine(palette, v), pines, random));
  group.add(...variants(3, (v) => rock(palette, v), rocks, random));

  const ruins = [
    place(-halfW - 1.5, 3, 1.1),
    place(halfW + 1.2, -6, 1.2),
    place(2, -halfD - 1.4, 1.1),
    place(-14, halfD + 1.5, 1),
  ];
  group.add(...variants(2, ruin, ruins, random));
  group.add(instanced(woodPile(), [place(halfW + 1, 12, 1), place(-6, -halfD - 1, 1)], random));

  addPeaks(group, map, path, terrain, random);

  const p: PathPoint = { x: 0, z: 0, dx: 1, dz: 0 };
  const braziers: Placement[] = [];
  for (let d = 9, side = 1; d < path.length - 9; d += 13, side = -side) {
    path.sample(d, p);
    // On the curb: towers start right behind it.
    const offset = side * (map.roadWidth / 2 - 0.2);
    const spot = place(p.x - p.dz * offset, p.z + p.dx * offset, 0.78, 0);
    braziers.push(spot);
    glows.push(
      { x: spot.x, y: spot.y + 1.45, z: spot.z, size: 2.9, color: 0xff8420, flicker: 1 },
      { x: spot.x, y: spot.y + 1.36, z: spot.z, size: 1.05, color: 0xffd98a, flicker: 1 },
    );
  }
  group.add(instanced(brazier(), braziers, random));

  addLandmarks(group, map, path, glows);
  return { group, glows };
}

function addPeaks(
  group: Group,
  map: MapData,
  path: LanePath,
  terrain: Terrain,
  random: VisualRandom,
): void {
  const peaks: Placement[] = [];
  const addPeak = (x: number, z: number, radius: number, height: number) => {
    // Keep the road's entrance and exit open.
    if (path.distanceTo(x, z) < radius * 0.8 + 4) return;
    peaks.push({
      x,
      y: -1,
      z,
      turn: random.range(0, 6),
      scale: [radius, height, radius * random.range(0.8, 1.1)],
    });
  };
  const w = terrain.width / 2;
  const d = terrain.depth / 2;
  for (let x = -w - 6; x <= w + 6; x += 7) {
    addPeak(x + random.range(-2, 2), -d + 1, random.range(6, 9), random.range(9, 15));
    addPeak(x + random.range(-2, 2), -d - 10, random.range(9, 13), random.range(17, 27));
    // The near side stays low so it never hides the playfield.
    addPeak(x + random.range(-2, 2), d + 3, random.range(5, 7), random.range(4, 6));
  }
  for (let z = -d; z <= d; z += 7) {
    for (const side of [-1, 1]) {
      addPeak(side * (w - 1) + random.range(-1, 1), z, random.range(5, 8), random.range(7, 12));
      addPeak(side * (w + 9), z, random.range(8, 12), random.range(13, 20));
    }
  }
  group.add(...variants(4, (v) => peak(map.palette, v), peaks, random));
}

/** The rift at the lane's start and the bastion gate at its end. */
function addLandmarks(group: Group, map: MapData, path: LanePath, glows: Glow[]): void {
  const p: PathPoint = { x: 0, z: 0, dx: 1, dz: 0 };
  const landmark = (geometry: BufferGeometry, distance: number) => {
    path.sample(distance, p);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(p.x, 0, p.z);
    mesh.rotation.y = -Math.atan2(p.dz, p.dx);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  landmark(bastionGate(), path.length - map.gate.fromEnd);
  glows.push({ x: p.x, y: 2, z: p.z, size: 5, color: 0x9a5a1c, flicker: 0.4 });
  landmark(riftShards(), map.rift.fromStart);
  glows.push(
    { x: p.x, y: 1.3, z: p.z, size: 9, color: 0x3d6fe0, flicker: 0.5 },
    { x: p.x, y: 1.1, z: p.z, size: 4.5, color: 0x7fe9ff, flicker: 0.8 },
  );
}
