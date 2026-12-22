import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { seeStill } from './backdrop.ts';

const PITCH = MathUtils.degToRad(56);
const FOV = 35;
const MIN_DISTANCE = 26;
const MAX_DISTANCE = 78;
const START_DISTANCE = 64;
const MAX_YAW = MathUtils.degToRad(35);
/** Higher = snappier. Half the remaining distance takes ln(2) / rate seconds. */
const DAMPING = 11;

/** Tilted strategy camera. Input changes the goal, the view glides after it. */
export class RtsCamera {
  readonly camera = new PerspectiveCamera(FOV, 1, 1, 220);
  /** Point on the ground the camera looks at. */
  readonly target = new Vector3();
  private readonly goal = new Vector3();
  private distance = START_DISTANCE;
  private goalDistance = START_DISTANCE;
  private yaw = 0;
  private goalYaw = 0;
  private boundsX: number;
  private boundsZ: number;

  constructor(boundsX: number, boundsZ: number) {
    this.boundsX = boundsX;
    this.boundsZ = boundsZ;
    seeStill(this.camera);
    this.update(1);
  }

  /** `covered` is the height of the bottom panel. The target stays centered above it. */
  resize(width: number, height: number, covered: number): void {
    this.camera.aspect = width / height;
    this.camera.setViewOffset(width, height, 0, covered / 2, width, height);
  }

  /** Moves along the ground in view directions, in world units. */
  pan(right: number, forward: number): void {
    const sin = Math.sin(this.goalYaw);
    const cos = Math.cos(this.goalYaw);
    this.moveTo(
      this.goal.x + right * cos - forward * sin,
      this.goal.z - right * sin - forward * cos,
    );
  }

  /** Drags the ground by a cursor movement in CSS pixels, so it sticks to the cursor. */
  drag(dx: number, dy: number, viewportHeight: number): void {
    const units = this.unitsPerPixel(viewportHeight);
    // The tilted view squeezes depth, so vertical movement covers more ground.
    this.pan(-dx * units, (dy * units) / Math.sin(PITCH));
  }

  moveTo(x: number, z: number): void {
    this.goal.x = MathUtils.clamp(x, -this.boundsX, this.boundsX);
    this.goal.z = MathUtils.clamp(z, -this.boundsZ, this.boundsZ);
  }

  /** Positive factors zoom out. One mouse wheel notch is about 1. */
  zoom(notches: number): void {
    this.goalDistance = MathUtils.clamp(
      this.goalDistance * 1.1 ** notches,
      MIN_DISTANCE,
      MAX_DISTANCE,
    );
  }

  rotate(radians: number): void {
    this.goalYaw = MathUtils.clamp(this.goalYaw + radians, -MAX_YAW, MAX_YAW);
  }

  resetRotation(): void {
    this.goalYaw = 0;
  }

  /** Current rotation in radians and distance to the target. */
  get view(): { yaw: number; distance: number } {
    return { yaw: this.yaw, distance: this.distance };
  }

  /** Page position of a point on the ground. */
  toScreen(x: number, z: number): { x: number; y: number } {
    const v = new Vector3(x, 0, z).project(this.camera);
    return { x: ((v.x + 1) / 2) * window.innerWidth, y: ((1 - v.y) / 2) * window.innerHeight };
  }

  /** World units per CSS pixel at the target. */
  unitsPerPixel(viewportHeight: number): number {
    return (2 * this.distance * Math.tan(MathUtils.degToRad(FOV / 2))) / viewportHeight;
  }

  /** Screen size of one world unit at distance 1. */
  pixelsPerUnit(viewportHeight: number): number {
    return viewportHeight / (2 * Math.tan(MathUtils.degToRad(FOV / 2)));
  }

  update(seconds: number): void {
    const t = 1 - Math.exp(-DAMPING * seconds);
    this.target.lerp(this.goal, t);
    this.distance += (this.goalDistance - this.distance) * t;
    this.yaw += (this.goalYaw - this.yaw) * t;

    const flat = Math.cos(PITCH) * this.distance;
    this.camera.position.set(
      this.target.x + Math.sin(this.yaw) * flat,
      Math.sin(PITCH) * this.distance,
      this.target.z + Math.cos(this.yaw) * flat,
    );
    this.camera.lookAt(this.target);
  }
}
