import type { MapData } from '../../data/types.ts';
import type { Picker } from '../../render/picking.ts';
import type { Simulation } from '../../sim/step.ts';
import type { Interaction } from '../../ui/interaction.ts';

/** Mouse on the playfield: selecting, building, cancelling. */
export class WorldInput {
  private pointer: { x: number; y: number } | undefined;
  private readonly picker: Picker;
  private readonly map: MapData;
  private readonly interaction: Interaction;

  constructor(
    canvas: HTMLCanvasElement,
    map: MapData,
    picker: Picker,
    interaction: Interaction,
    getSim: () => Simulation,
  ) {
    this.map = map;
    this.picker = picker;
    this.interaction = interaction;
    canvas.addEventListener('pointermove', (event) => {
      this.pointer = { x: event.clientX, y: event.clientY };
    });
    canvas.addEventListener('pointerleave', () => (this.pointer = undefined));
    canvas.addEventListener('pointerdown', (event) => {
      const { clientX: x, clientY: y } = event;
      this.pointer = { x, y };
      if (event.button === 2) interaction.cancel();
      // Alt + left drag rotates the camera.
      if (event.button !== 0 || event.altKey) return;
      const picked = interaction.building ? undefined : picker.unit(getSim().state, x, y);
      interaction.click(picked, picker.tile(map, x, y), event.shiftKey);
    });
  }

  /** Once per frame, because the ground also moves under a still cursor. */
  update(): void {
    this.interaction.hoverTile =
      this.pointer && this.picker.tile(this.map, this.pointer.x, this.pointer.y);
  }
}
