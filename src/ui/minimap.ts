import { STRINGS } from '../data/strings.ts';
import type { MapData } from '../data/types.ts';
import { TILE_SIZE } from '../sim/path.ts';
import type { UiContext } from './context.ts';
import { el } from './dom.ts';

type Point = { x: number; z: number };

const REFRESH_MS = 80;

/** Overview of the map. Click or drag to move the camera. */
export class Minimap {
  readonly node: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly image: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly unitsX: number;
  private readonly unitsZ: number;
  private lastDraw = -Infinity;

  constructor(map: MapData, image: HTMLCanvasElement, onMove: (x: number, z: number) => void) {
    this.image = image;
    this.unitsX = map.cols * TILE_SIZE;
    this.unitsZ = map.rows * TILE_SIZE;
    this.canvas = el('canvas');
    this.canvas.width = image.width;
    this.canvas.height = image.height;
    this.canvas.setAttribute('role', 'img');
    this.canvas.ariaLabel = STRINGS.minimap;
    this.ctx = this.canvas.getContext('2d')!;
    this.node = el('div', 'minimap inset', this.canvas);
    this.node.style.aspectRatio = `${map.cols} / ${map.rows}`;

    const move = (event: PointerEvent) => {
      const box = this.canvas.getBoundingClientRect();
      onMove(
        ((event.clientX - box.left) / box.width - 0.5) * this.unitsX,
        ((event.clientY - box.top) / box.height - 0.5) * this.unitsZ,
      );
    };
    this.canvas.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      this.canvas.setPointerCapture(event.pointerId);
      move(event);
    });
    this.canvas.addEventListener('pointermove', (event) => {
      if (this.canvas.hasPointerCapture(event.pointerId)) move(event);
    });
  }

  /** `view` is the visible part of the ground, corner by corner. */
  update(now: number, { world }: UiContext, view: readonly Point[]): void {
    if (now - this.lastDraw < REFRESH_MS) return;
    this.lastDraw = now;
    const { ctx } = this;
    const { towers, enemies } = world.state;
    ctx.drawImage(this.image, 0, 0);

    for (const { x, z } of towers) this.square(x, z, 13, '#1c2c55', '#7fb4ff');
    for (let i = 0; i < enemies.end; i++) {
      if (enemies.alive[i]) this.dot(enemies.x[i]!, enemies.z[i]!, 5.5, '#e8281c');
    }
    const gate = world.path.sample(world.gateAt, { x: 0, z: 0, dx: 0, dz: 0 });
    this.square(gate.x, gate.z, 19, '#5a3a08', '#ffd35c');

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    view.forEach((p) => ctx.lineTo(this.px(p.x), this.pz(p.z)));
    ctx.closePath();
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 4;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  private px(x: number): number {
    return (x / this.unitsX + 0.5) * this.canvas.width;
  }

  private pz(z: number): number {
    return (z / this.unitsZ + 0.5) * this.canvas.height;
  }

  private square(x: number, z: number, size: number, border: string, fill: string): void {
    const { ctx } = this;
    ctx.fillStyle = border;
    ctx.fillRect(this.px(x) - size / 2 - 2, this.pz(z) - size / 2 - 2, size + 4, size + 4);
    ctx.fillStyle = fill;
    ctx.fillRect(this.px(x) - size / 2, this.pz(z) - size / 2, size, size);
  }

  private dot(x: number, z: number, radius: number, fill: string): void {
    const { ctx } = this;
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#2a0503';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.px(x), this.pz(z), radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
