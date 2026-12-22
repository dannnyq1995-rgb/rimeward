import { Group, Mesh, MeshBasicMaterial } from 'three';
import { getTower } from '../data/towers.ts';
import type { MapData } from '../data/types.ts';
import type { BuildGrid } from '../sim/grid.ts';
import { TILE_SIZE, tileToWorld } from '../sim/path.ts';
import type { RunState } from '../sim/state.ts';
import { premultiplied, QuadBatch } from './fx/billboards.ts';
import type { Rings } from './fx/rings.ts';
import { towerModel } from './geometry/towers.ts';
import type { Terrain } from './scene/ground.ts';

export interface BuildGhost {
  tower: string;
  /** Tile under the cursor, if the cursor is on the map. */
  tile: { col: number; row: number } | undefined;
  /** Whether the tower may be placed there. */
  valid: boolean;
}

const VALID = 0x59e36f;
const INVALID = 0xff4a3d;

const VERTEX = /* glsl */ `
  attribute vec4 aPlace; // xyz, state: 0 = free, 1 = valid target, 2 = invalid target
  varying vec2 vUv;
  varying float vState;

  void main() {
    vUv = uv * 2.0 - 1.0;
    vState = aPlace.w;
    vec3 world = aPlace.xyz + vec3(position.x, 0.0, -position.y) * ${TILE_SIZE}.0;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying float vState;

  void main() {
    float edge = max(abs(vUv.x), abs(vUv.y));
    if (edge > 0.95) discard;
    float line = smoothstep(0.84, 0.88, edge);
    vec3 color = vec3(0.16, 0.36, 0.72);
    float a = line * 0.42 + 0.05;
    if (vState > 0.5) {
      color = vState < 1.5 ? vec3(0.1, 0.75, 0.16) : vec3(1.0, 0.07, 0.04);
      a = line * 0.9 + 0.4;
    }
    ${premultiplied('color', 'a')}
  }
`;

/** Tile grid, see-through tower and range ring while the player picks a spot. */
export class BuildPreview {
  readonly group = new Group();
  private readonly tiles: QuadBatch;
  private readonly material = new MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
  });
  private readonly base = new Mesh(undefined, this.material);
  private readonly head = new Mesh(undefined, this.material);
  private readonly map: MapData;
  private readonly terrain: Terrain;

  constructor(map: MapData, terrain: Terrain) {
    this.map = map;
    this.terrain = terrain;
    this.tiles = new QuadBatch({
      capacity: map.cols * map.rows,
      attributes: ['aPlace'],
      vertex: VERTEX,
      fragment: FRAGMENT,
    });
    this.group.add(this.tiles.mesh, this.base, this.head);
    this.group.visible = false;
  }

  update(ghost: BuildGhost | undefined, state: RunState, grid: BuildGrid, rings: Rings): void {
    this.group.visible = ghost !== undefined;
    if (!ghost) return;
    this.drawTiles(ghost, state, grid);

    const shown = ghost.tile !== undefined;
    this.base.visible = this.head.visible = shown;
    if (!ghost.tile) return;
    const { x, z } = tileToWorld(this.map, [ghost.tile.col, ghost.tile.row]);
    const y = this.terrain.heightAt(x, z);
    const model = towerModel(ghost.tower, 1);
    this.base.geometry = model.base;
    this.head.geometry = model.head;
    this.base.position.set(x, y, z);
    this.head.position.set(x, y + model.headHeight, z);
    this.material.color.set(ghost.valid ? 0xc4ffcb : 0xff8d84);

    const { tiers, minRange } = getTower(ghost.tower);
    const color = ghost.valid ? VALID : INVALID;
    rings.add(x, z, tiers[0]!.range, color, 0.9, 0.12, 0.1);
    if (minRange > 0) rings.add(x, z, minRange, INVALID, 0.7, 0.1, 0.1);
  }

  private drawTiles(ghost: BuildGhost, state: RunState, grid: BuildGrid): void {
    const taken = new Set(state.towers.map((t) => t.row * this.map.cols + t.col));
    this.tiles.begin();
    for (let row = 0; row < this.map.rows; row++) {
      for (let col = 0; col < this.map.cols; col++) {
        const target = ghost.tile?.col === col && ghost.tile.row === row;
        const free = grid.isOpen(col, row) && !taken.has(row * this.map.cols + col);
        if (!target && !free) continue;
        const { x, z } = tileToWorld(this.map, [col, row]);
        const quad = this.tiles.next();
        this.tiles.set(0, quad, x, 0.32, z, target ? (ghost.valid ? 1 : 2) : 0);
      }
    }
    this.tiles.end();
  }
}
