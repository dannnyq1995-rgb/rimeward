import {
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  type IUniform,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';

/**
 * GLSL for a premultiplied output color. Converts to sRGB before multiplying: the other way
 * round, faint overlays turn into bright ones. `cover` is how much of the background is hidden.
 */
export const premultiplied = (rgb: string, light: string, cover = light): string => `
    gl_FragColor = vec4(${rgb}, 1.0);
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * ${light}, ${cover});
`;

/** One draw call of camera-facing or custom quads, refilled every frame. */
export class QuadBatch {
  readonly mesh: Mesh;
  private readonly geometry = new InstancedBufferGeometry();
  private readonly attributes: InstancedBufferAttribute[];
  private readonly capacity: number;
  private count = 0;

  constructor(options: {
    capacity: number;
    /** Attribute names, four components each. */
    attributes: readonly string[];
    vertex: string;
    fragment: string;
    uniforms?: Record<string, IUniform>;
    depthTest?: boolean;
  }) {
    this.capacity = options.capacity;
    const quad = new PlaneGeometry(1, 1);
    this.geometry.index = quad.index;
    this.geometry.setAttribute('position', quad.getAttribute('position'));
    this.geometry.setAttribute('uv', quad.getAttribute('uv'));
    this.attributes = options.attributes.map((name) => {
      const attribute = new InstancedBufferAttribute(new Float32Array(options.capacity * 4), 4);
      attribute.setUsage(DynamicDrawUsage);
      this.geometry.setAttribute(name, attribute);
      return attribute;
    });
    this.mesh = new Mesh(
      this.geometry,
      new ShaderMaterial({
        vertexShader: options.vertex,
        fragmentShader: options.fragment,
        uniforms: options.uniforms ?? {},
        transparent: true,
        premultipliedAlpha: true,
        depthWrite: false,
        depthTest: options.depthTest ?? true,
      }),
    );
    this.mesh.frustumCulled = false;
  }

  begin(): void {
    this.count = 0;
  }

  /** Starts the next quad and returns its index, or -1 when full. */
  next(): number {
    return this.count === this.capacity ? -1 : this.count++;
  }

  set(attribute: number, index: number, x: number, y: number, z: number, w: number): void {
    const { array } = this.attributes[attribute]!;
    array[index * 4] = x;
    array[index * 4 + 1] = y;
    array[index * 4 + 2] = z;
    array[index * 4 + 3] = w;
  }

  end(): void {
    this.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count === 0) return;
    for (const attribute of this.attributes) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, this.count * 4);
      attribute.needsUpdate = true;
    }
  }
}
