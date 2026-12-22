import {
  type BufferGeometry,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  type Matrix4,
} from 'three';

/**
 * An instanced mesh that is refilled every frame: begin(), add() per object, end().
 * `extras` are additional per-instance shader attributes with their component counts.
 */
export class InstanceBatch<Extra extends string = never> {
  readonly mesh: InstancedMesh;
  private readonly extras = new Map<string, InstancedBufferAttribute>();
  private readonly capacity: number;
  private count = 0;

  constructor(
    geometry: BufferGeometry,
    material: Material,
    capacity: number,
    extras: Partial<Record<Extra, number>> = {},
  ) {
    this.capacity = capacity;
    this.mesh = new InstancedMesh(geometry, material, capacity);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    for (const [name, size] of Object.entries(extras) as [string, number][]) {
      const attribute = new InstancedBufferAttribute(new Float32Array(capacity * size), size);
      attribute.setUsage(DynamicDrawUsage);
      geometry.setAttribute(name, attribute);
      this.extras.set(name, attribute);
    }
  }

  begin(): void {
    this.count = 0;
  }

  /** Returns the instance index, or -1 when full. */
  add(matrix: Matrix4): number {
    if (this.count === this.capacity) return -1;
    matrix.toArray(this.mesh.instanceMatrix.array, this.count * 16);
    return this.count++;
  }

  set(name: Extra, index: number, x: number, y = 0, z = 0, w = 0): void {
    const attribute = this.extras.get(name)!;
    const at = index * attribute.itemSize;
    const values = [x, y, z, w];
    for (let i = 0; i < attribute.itemSize; i++) attribute.array[at + i] = values[i]!;
  }

  end(): void {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    if (this.count === 0) return;
    for (const attribute of [this.mesh.instanceMatrix, ...this.extras.values()]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, this.count * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }
}
