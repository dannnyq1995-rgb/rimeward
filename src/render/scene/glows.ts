import {
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';

export interface Glow {
  x: number;
  y: number;
  z: number;
  size: number;
  color: number;
  /** 0 = steady, 1 = flickers like a flame. */
  flicker: number;
}

const VERTEX = /* glsl */ `
  attribute vec4 aCenterSize;
  attribute vec4 aColorFlicker;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vColor;

  void main() {
    vUv = uv * 2.0 - 1.0;
    float phase = dot(aCenterSize.xz, vec2(1.7, 2.3));
    float wave = sin(uTime * 9.0 + phase) * 0.6 + sin(uTime * 15.7 + phase * 2.0) * 0.4;
    float pulse = 1.0 + wave * 0.12 * aColorFlicker.w;
    vColor = aColorFlicker.rgb * pulse;
    vec4 view = viewMatrix * vec4(aCenterSize.xyz, 1.0);
    view.xy += position.xy * aCenterSize.w * pulse;
    gl_Position = projectionMatrix * view;
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vColor;

  void main() {
    float d = length(vUv);
    float halo = pow(max(1.0 - d, 0.0), 2.6) * 0.75;
    float core = smoothstep(0.34, 0.0, d) * 0.7;
    float a = halo + core;
    // Partly covers what is behind it: pure addition would burn out to white on snow.
    gl_FragColor = vec4(vColor * a, a * 0.75);
    #include <colorspace_fragment>
  }
`;

/** Glowing billboards that stand in for point lights. One draw call for all of them. */
export class GlowField {
  readonly mesh: Mesh;
  private readonly time = { value: 0 };

  constructor(glows: readonly Glow[]) {
    const quad = new PlaneGeometry(1, 1);
    const geometry = new InstancedBufferGeometry();
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.getAttribute('position'));
    geometry.setAttribute('uv', quad.getAttribute('uv'));
    const color = new Color();
    const centers = glows.flatMap((g) => [g.x, g.y, g.z, g.size]);
    const colors = glows.flatMap((g) => [...color.set(g.color).toArray(), g.flicker]);
    geometry.setAttribute(
      'aCenterSize',
      new InstancedBufferAttribute(new Float32Array(centers), 4),
    );
    geometry.setAttribute(
      'aColorFlicker',
      new InstancedBufferAttribute(new Float32Array(colors), 4),
    );
    geometry.instanceCount = glows.length;

    this.mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        uniforms: { uTime: this.time },
        premultipliedAlpha: true,
        depthWrite: false,
        transparent: true,
      }),
    );
    this.mesh.frustumCulled = false;
  }

  update(seconds: number): void {
    this.time.value = seconds;
  }
}
