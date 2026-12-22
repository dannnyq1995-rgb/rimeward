import type { MeshToonMaterial } from 'three';
import { toonMaterial } from '../materials.ts';

/**
 * Toon material with a procedural walk cycle, rim light, hit flash and frost tint.
 * Per instance `aState`: x = walk phase in radians, y = flash 0..1, z = frost 0..1.
 */
export function enemyMaterial(): MeshToonMaterial {
  const material = toonMaterial();
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `#include <common>
        attribute vec2 limb;
        attribute vec4 aState;
        varying vec2 vState;`,
      )
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        vec3 transformed = position;
        // Swing arms and legs around their joint.
        float angle = sin(aState.x) * limb.x * 0.7;
        float reach = transformed.y - limb.y;
        transformed.xy = vec2(
          transformed.x * cos(angle) - reach * sin(angle),
          transformed.x * sin(angle) + reach * cos(angle) + limb.y
        );
        // Bob twice per stride and waddle from side to side.
        transformed.y += abs(cos(aState.x)) * 0.09;
        transformed.z += sin(aState.x) * 0.06 * transformed.y;
        vState = aState.yz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vState;')
      .replace(
        '#include <opaque_fragment>',
        /* glsl */ `
        float facing = saturate(dot(normalize(vViewPosition), normal));
        outgoingLight += vec3(0.5, 0.68, 1.0) * pow(1.0 - facing, 2.5) * 0.5;
        outgoingLight = mix(outgoingLight, outgoingLight * vec3(0.55, 0.85, 1.1) + vec3(0.0, 0.05, 0.13), vState.y);
        outgoingLight = mix(outgoingLight, vec3(1.0), vState.x);
        #include <opaque_fragment>`,
      );
  };
  return material;
}
