import {
  type Material,
  type Mesh,
  OrthographicCamera,
  type Scene,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  type WebGLRenderer,
} from 'three';
import { pictureTarget } from './pictureTarget.ts';

/** Layer that holds the ground and the lights, but nothing standing on it. */
export const GROUND_LAYER = 2;
/** Pixels per world unit. Matches the half resolution of a moving camera. */
const DENSITY = 16;
const STRIPS = 4;
/** Below the start of the fog, which belongs into the view and not into the picture. */
const HEIGHT = 40;

const VERTEX = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const FRAGMENT = /* glsl */ `
  #include <fog_pars_fragment>
  uniform sampler2D uLit;
  varying vec2 vUv;
  void main() {
    gl_FragColor = vec4(texture2D(uLit, vUv).rgb, 1.0);
    #include <fog_fragment>
  }
`;

/**
 * Picture of the ground from above with light and shadows already in it. Drawing it takes a
 * fraction of the time that lighting every pixel anew does.
 */
export class BakedGround {
  private readonly mesh: Mesh;
  private readonly target = pictureTarget(0);
  private readonly camera: OrthographicCamera;
  private readonly lit: Material | Material[];
  private readonly baked: ShaderMaterial;
  private nextStrip = 0;

  constructor(mesh: Mesh) {
    this.mesh = mesh;
    this.lit = mesh.material;
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox!;
    this.camera = new OrthographicCamera(min.x, max.x, -min.z, -max.z, 1, 2 * HEIGHT);
    this.camera.position.y = HEIGHT;
    this.camera.rotation.x = -Math.PI / 2;
    this.camera.layers.set(GROUND_LAYER);
    this.target.setSize(
      Math.round((max.x - min.x) * DENSITY),
      Math.round((max.z - min.z) * DENSITY),
    );
    this.baked = new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: UniformsUtils.merge([UniformsLib.fog, { uLit: { value: null } }]),
      fog: true,
    });
    this.baked.uniforms.uLit!.value = this.target.texture;
  }

  get finished(): boolean {
    return this.nextStrip === STRIPS;
  }

  /** The old picture stays in use until it is painted over. */
  restart(): void {
    this.nextStrip = 0;
  }

  /** Lights the next part of the ground. Needs current shadows. */
  bakeStrip(renderer: WebGLRenderer, scene: Scene): void {
    const { target } = this;
    const height = Math.ceil(target.height / STRIPS);
    target.scissorTest = true;
    target.scissor.set(0, this.nextStrip++ * height, target.width, height);
    renderer.setRenderTarget(target);
    renderer.render(scene, this.camera);
  }

  /** Runs `draw` with the picture in place of the lit ground. */
  during(draw: () => void): void {
    this.mesh.material = this.baked;
    draw();
    this.mesh.material = this.lit;
  }
}
