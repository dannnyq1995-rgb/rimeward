import { Color, Fog, type Mesh, Scene, type Vector3 } from 'three';
import type { MapData } from '../../data/types.ts';
import { LanePath, TILE_SIZE } from '../../sim/path.ts';
import { markEverywhere, markStill } from '../backdrop.ts';
import { GROUND_LAYER } from '../bakedGround.ts';
import { paintGround } from '../textures/groundPainter.ts';
import { GlowField } from './glows.ts';
import { createGround, createTerrain, type Terrain } from './ground.ts';
import { createLights } from './lights.ts';
import { createProps } from './props.ts';
import { Snowfall } from './snowfall.ts';

/** The static world of one map plus its ambient effects. */
export class MapScene {
  readonly scene = new Scene();
  readonly terrain: Terrain;
  readonly ground: Mesh;
  /** The build grid seen from above, for the minimap. */
  readonly minimapImage: HTMLCanvasElement;
  private readonly glows: GlowField;
  private readonly snow = new Snowfall(900);

  /** `anisotropy` keeps the ground sharp at an angle. Expensive without a graphics card. */
  constructor(map: MapData, anisotropy: number) {
    const path = new LanePath(map);
    this.terrain = createTerrain(map, path);
    const painted = paintGround(map, path, this.terrain, 3072);
    this.minimapImage = cropToGrid(painted, map, this.terrain);
    const props = createProps(map, path, this.terrain);
    this.glows = new GlowField(props.glows);

    this.scene.background = new Color(map.palette.fog);
    this.scene.fog = new Fog(map.palette.fog, 62, 135);
    const lights = createLights(map.palette, this.terrain);
    this.ground = createGround(this.terrain, painted, anisotropy);
    markEverywhere(lights);
    markStill(this.ground, props.group);
    this.ground.layers.enable(GROUND_LAYER);
    this.scene.add(lights, this.ground);
    this.scene.add(props.group, this.glows.mesh, this.snow.points);
  }

  update(seconds: number, cameraTarget: Vector3, pixelsPerUnit: number): void {
    this.glows.update(seconds);
    this.snow.update(seconds, cameraTarget, pixelsPerUnit);
  }
}

const MINIMAP_WIDTH = 384;

/** Cuts off the margin around the grid, so grid positions map linearly onto the minimap. */
function cropToGrid(ground: HTMLCanvasElement, map: MapData, terrain: Terrain): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = MINIMAP_WIDTH;
  canvas.height = Math.round((MINIMAP_WIDTH * map.rows) / map.cols);
  const pixelsPerUnit = ground.width / terrain.width;
  const width = map.cols * TILE_SIZE * pixelsPerUnit;
  const height = map.rows * TILE_SIZE * pixelsPerUnit;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    ground,
    (ground.width - width) / 2,
    (ground.height - height) / 2,
    width,
    height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvas;
}
