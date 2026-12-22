import {
  type Camera,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  type Texture,
  type WebGLRenderer,
} from 'three';

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uPicture;
  varying vec2 vUv;
  void main() {
    gl_FragColor = vec4(texture2D(uPicture, vUv).rgb, 1.0);
  }
`;

/** Shows a finished picture on a screen with smoothed edges, where copying is not allowed. */
export class ScreenQuad {
  private readonly scene = new Scene();
  private readonly camera: Camera = new OrthographicCamera();
  private readonly material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { uPicture: { value: null } },
    depthTest: false,
    depthWrite: false,
  });

  constructor() {
    const mesh = new Mesh(new PlaneGeometry(2, 2), this.material);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
  }

  show(renderer: WebGLRenderer, picture: Texture): void {
    this.material.uniforms.uPicture!.value = picture;
    renderer.setRenderTarget(null);
    renderer.render(this.scene, this.camera);
  }
}
