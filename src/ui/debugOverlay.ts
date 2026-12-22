import { el } from './dom.ts';

export interface DebugStats {
  frameMs: number;
  simMs: number;
  drawCalls: number;
  triangles: number;
  entities: number;
  quality: string;
  device: string;
}

const REFRESH_MS = 250;

/** Developer readout, toggled with F9. */
export class DebugOverlay {
  private readonly node = el('pre', 'debug-overlay');
  private lastRefresh = -Infinity;

  constructor(root: HTMLElement) {
    this.node.hidden = true;
    root.append(this.node);
  }

  toggle(): void {
    this.node.hidden = !this.node.hidden;
    this.lastRefresh = -Infinity;
  }

  update(now: number, read: () => DebugStats): void {
    if (this.node.hidden || now - this.lastRefresh < REFRESH_MS) return;
    this.lastRefresh = now;
    const s = read();
    const fps = s.frameMs > 0 ? 1000 / s.frameMs : 0;
    this.node.textContent = [
      `fps        ${fps.toFixed(0)}`,
      `frame      ${s.frameMs.toFixed(1)} ms`,
      `sim tick   ${s.simMs.toFixed(3)} ms`,
      `draw calls ${s.drawCalls}`,
      `triangles  ${s.triangles.toLocaleString('en')}`,
      `entities   ${s.entities}`,
      `heap       ${heapMegabytes()}`,
      `quality    ${s.quality}`,
      `device     ${s.device}`,
    ].join('\n');
  }
}

/** Only Chromium reports this. */
function heapMegabytes(): string {
  const { memory } = performance as Performance & { memory?: { usedJSHeapSize: number } };
  return memory ? `${(memory.usedJSHeapSize / 1048576).toFixed(0)} MB` : 'n/a';
}
