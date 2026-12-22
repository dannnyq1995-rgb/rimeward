import { CanvasTexture, Mesh, PlaneGeometry, SRGBColorSpace } from 'three';
import type { MapData } from '../../data/types.ts';
import { type LanePath, TILE_SIZE } from '../../sim/path.ts';
import { toonTextureMaterial } from '../materials.ts';
import { smoothstep, valueNoise } from '../noise.ts';

/** Painted ground beyond the build grid, in world units per side. */
export const GROUND_MARGIN = 14;

export interface Terrain {
  width: number;
  depth: number;
  heightAt(x: number, z: number): number;
}

/** Nearly flat inside the build grid, rising into banks outside, with the road cut through. */
export function createTerrain(map: MapData, path: LanePath): Terrain {
  const halfW = (map.cols * TILE_SIZE) / 2;
  const halfD = (map.rows * TILE_SIZE) / 2;
  const seed = map.scenerySeed;
  return {
    width: 2 * (halfW + GROUND_MARGIN),
    depth: 2 * (halfD + GROUND_MARGIN),
    heightAt(x, z) {
      const offRoad = smoothstep(map.roadWidth * 0.55, map.roadWidth * 1.5, path.distanceTo(x, z));
      const outside = Math.hypot(
        Math.max(Math.abs(x) - halfW, 0),
        Math.max(Math.abs(z) - halfD, 0),
      );
      const ripple = valueNoise(x * 0.35, z * 0.35, seed) * 0.28;
      const bank =
        smoothstep(0, 13, outside) * (2.5 + 4 * valueNoise(x * 0.16, z * 0.16, seed + 1));
      return offRoad * (ripple + bank) - (1 - offRoad) * 0.1;
    },
  };
}

export function createGround(
  terrain: Terrain,
  painted: HTMLCanvasElement,
  anisotropy: number,
): Mesh {
  const geometry = new PlaneGeometry(
    terrain.width,
    terrain.depth,
    Math.round(terrain.width),
    Math.round(terrain.depth),
  );
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    position.setY(i, terrain.heightAt(position.getX(i), position.getZ(i)));
  }
  geometry.computeVertexNormals();

  const texture = new CanvasTexture(painted);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = anisotropy;
  const mesh = new Mesh(geometry, toonTextureMaterial(texture));
  mesh.receiveShadow = true;
  return mesh;
}
