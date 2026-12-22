import {
  type ColorRepresentation,
  DataTexture,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  RedFormat,
  type Texture,
} from 'three';

/** Four light steps: hard enough to look painted, soft enough to keep volume. */
const STEPS = new Uint8Array([96, 150, 212, 255]);

let ramp: DataTexture | undefined;

function lightRamp(): DataTexture {
  if (!ramp) {
    ramp = new DataTexture(STEPS, STEPS.length, 1, RedFormat);
    ramp.minFilter = NearestFilter;
    ramp.magFilter = NearestFilter;
    ramp.needsUpdate = true;
  }
  return ramp;
}

/** Standard material for vertex-colored recipe models. */
export function toonMaterial(): MeshToonMaterial {
  return new MeshToonMaterial({ vertexColors: true, gradientMap: lightRamp() });
}

export function toonTextureMaterial(map: Texture): MeshToonMaterial {
  return new MeshToonMaterial({ map, gradientMap: lightRamp() });
}

/** Unlit, for flames, runes and lamp glass. */
export function glowMaterial(color: ColorRepresentation): MeshBasicMaterial {
  return new MeshBasicMaterial({ color, fog: false });
}
