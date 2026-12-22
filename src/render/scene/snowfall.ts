import { BufferGeometry, Float32BufferAttribute, Points, ShaderMaterial, Vector3 } from 'three';
import { VisualRandom } from '../noise.ts';

const BOX = new Vector3(60, 22, 50);

const VERTEX = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform vec3 uCenter;
  uniform vec3 uBox;
  uniform float uPixels;
  varying float vAlpha;

  void main() {
    vec3 p = position * uBox;
    p.y -= uTime * (1.6 + aSeed * 1.4);
    p.x += uTime * (0.9 + aSeed * 0.5) + sin(uTime * 0.8 + aSeed * 40.0) * 0.5;
    p.z += sin(uTime * 0.6 + aSeed * 70.0) * 0.4;
    // Wrap around the camera target, so the same few flakes always fill the view.
    vec3 corner = uCenter - uBox * vec3(0.5, 0.0, 0.5);
    p = corner + mod(p - corner, uBox);
    vec4 view = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = max((0.08 + 0.1 * aSeed) * uPixels / -view.z, 1.5);
    vAlpha = 0.35 + 0.5 * aSeed;
  }
`;

const FRAGMENT = /* glsl */ `
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vec3(1.0), smoothstep(0.5, 0.2, d) * vAlpha);
  }
`;

export class Snowfall {
  readonly points: Points;
  private readonly uniforms = {
    uTime: { value: 0 },
    uCenter: { value: new Vector3() },
    uBox: { value: BOX },
    uPixels: { value: 1000 },
  };

  constructor(count: number) {
    const random = new VisualRandom(3, 'snow');
    const positions = Array.from({ length: count * 3 }, () => random.range(0, 1));
    const seeds = Array.from({ length: count }, () => random.range(0, 1));
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aSeed', new Float32BufferAttribute(seeds, 1));
    this.points = new Points(
      geometry,
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: this.uniforms,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.points.frustumCulled = false;
  }

  /** `pixelsPerUnit` is the size of one world unit at distance 1, in device pixels. */
  update(seconds: number, center: Vector3, pixelsPerUnit: number): void {
    this.uniforms.uTime.value = seconds;
    this.uniforms.uCenter.value.set(center.x, 0, center.z);
    this.uniforms.uPixels.value = pixelsPerUnit;
  }
}
