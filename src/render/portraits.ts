import { Color, DirectionalLight, HemisphereLight, Mesh, PerspectiveCamera, Scene } from 'three';
import { Box3, Vector3 } from 'three';
import { ENEMIES } from '../data/enemies.ts';
import { TOWERS } from '../data/towers.ts';
import { enemyGeometry } from './geometry/enemies.ts';
import { towerModel } from './geometry/towers.ts';
import { toonMaterial } from './materials.ts';
import type { Renderer } from './renderer.ts';

const SIZE = 192;

export const towerPortrait = (id: string, tier: number) => `tower/${id}/${tier}`;
export const enemyPortrait = (id: string) => `enemy/${id}`;

/** Photographs every unit once at startup. The UI uses the pictures as icons. */
export function takePortraits(renderer: Renderer): Map<string, string> {
  const scene = new Scene();
  const key = new DirectionalLight(0xffecd0, 2.6);
  key.position.set(-3, 5, 4);
  scene.add(key, new HemisphereLight(0x9cc4ff, 0x4a4468, 1.5));
  const camera = new PerspectiveCamera(26, 1, 0.1, 60);
  const material = toonMaterial();
  const pictures = new Map<string, string>();

  const shoot = (name: string, meshes: Mesh[], background: number) => {
    scene.background = new Color(background);
    scene.add(...meshes);
    const bounds = new Box3();
    meshes.forEach((mesh) => {
      mesh.updateMatrixWorld();
      bounds.expandByObject(mesh);
    });
    const center = bounds.getCenter(new Vector3());
    const reach = bounds.getSize(new Vector3()).length() / 2;
    const distance = (reach * 0.86) / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.copy(center).add(new Vector3(0.62, 0.42, 0.66).setLength(distance));
    camera.lookAt(center);
    pictures.set(name, renderer.snapshot(scene, camera, SIZE));
    scene.remove(...meshes);
  };

  for (const { id, tiers } of TOWERS) {
    tiers.forEach((_, i) => {
      const model = towerModel(id, i + 1);
      const head = new Mesh(model.head, material);
      head.position.y = model.headHeight;
      shoot(towerPortrait(id, i + 1), [new Mesh(model.base, material), head], 0x24407a);
    });
  }
  for (const { id } of ENEMIES) {
    const geometry = enemyGeometry(id);
    shoot(enemyPortrait(id), [new Mesh(geometry, material)], 0x5c2440);
    geometry.dispose();
  }
  return pictures;
}
