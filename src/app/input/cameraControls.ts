import type { RtsCamera } from '../../render/rtsCamera.ts';
import type { Keyboard } from './keyboard.ts';

const EDGE_PIXELS = 6;
/** Pan speed in screen heights per second. */
const PAN_SPEED = 0.95;
const ROTATE_PER_PIXEL = 0.005;

type Drag = 'pan' | 'rotate';

/** Arrow keys, screen edges, middle-mouse drag, alt-drag and wheel. */
export class CameraControls {
  /** The settings screen will expose this. */
  edgeScroll = true;
  private readonly rig: RtsCamera;
  private readonly keyboard: Keyboard;
  private drag: Drag | undefined;
  private pointer: { x: number; y: number } | undefined;

  constructor(canvas: HTMLCanvasElement, rig: RtsCamera, keyboard: Keyboard) {
    this.rig = rig;
    this.keyboard = keyboard;

    canvas.addEventListener('pointerdown', (event) => {
      if (event.button === 1) this.drag = 'pan';
      else if (event.button === 0 && event.altKey) this.drag = 'rotate';
      else return;
      event.preventDefault();
      canvas.setPointerCapture(event.pointerId);
    });
    const endDrag = () => (this.drag = undefined);
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    canvas.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 33 : 1;
        rig.zoom((event.deltaY * pixels) / 100);
      },
      { passive: false },
    );
    window.addEventListener('pointermove', (event) => {
      this.pointer = { x: event.clientX, y: event.clientY };
      if (this.drag === 'pan') {
        rig.drag(event.movementX, event.movementY, window.innerHeight);
      } else if (this.drag === 'rotate') {
        rig.rotate(-event.movementX * ROTATE_PER_PIXEL);
      }
    });
    document.documentElement.addEventListener('pointerleave', () => (this.pointer = undefined));
  }

  update(seconds: number): void {
    let right = this.axis('panRight', 'panLeft');
    let forward = this.axis('panUp', 'panDown');
    if (this.edgeScroll && this.pointer && !this.drag) {
      const { x, y } = this.pointer;
      if (x <= EDGE_PIXELS) right -= 1;
      if (x >= window.innerWidth - 1 - EDGE_PIXELS) right += 1;
      if (y <= EDGE_PIXELS) forward += 1;
      if (y >= window.innerHeight - 1 - EDGE_PIXELS) forward -= 1;
    }
    if (right === 0 && forward === 0) return;
    const reach = this.rig.unitsPerPixel(1) * PAN_SPEED * seconds;
    this.rig.pan(Math.sign(right) * reach, Math.sign(forward) * reach);
  }

  private axis(positive: 'panRight' | 'panUp', negative: 'panLeft' | 'panDown'): number {
    return Number(this.keyboard.isHeld(positive)) - Number(this.keyboard.isHeld(negative));
  }
}
