import { DirectionalLight, Group, HemisphereLight } from 'three';
import type { MapPalette } from '../../data/types.ts';
import type { Terrain } from './ground.ts';

/** One warm key light with shadows plus a cool fill from the sky. */
export function createLights(palette: MapPalette, terrain: Terrain): Group {
  const group = new Group();
  const key = new DirectionalLight(palette.keyLight, 2.35);
  key.position.set(-30, 46, 22);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.05;
  const view = key.shadow.camera;
  const reach = terrain.width / 2;
  view.left = -reach;
  view.right = reach;
  view.top = reach * 0.85;
  view.bottom = -reach * 0.85;
  view.near = 5;
  view.far = 120;
  group.add(key, key.target);
  group.add(new HemisphereLight(palette.skyLight, palette.bounceLight, 1.15));
  return group;
}
