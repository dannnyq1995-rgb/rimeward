import {
  type Mesh,
  PCFShadowMap,
  type PerspectiveCamera,
  type Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';
import { Backdrop } from './backdrop.ts';
import { BakedGround } from './bakedGround.ts';

/** Low: reuses one picture of the scenery, and only things that stand still cast shadows. */
export type Quality = 'high' | 'low';

/** Full HD: what low quality spends on sharpness on screens with small pixels. */
const LOW_PIXELS = 1920 * 1080;

export interface RenderOptions {
  /** 1 = native resolution. */
  resolutionScale: number;
  /** Needed for reading the canvas back in tests. Costs performance, so off by default. */
  preserveDrawingBuffer: boolean;
}

export interface RenderStats {
  drawCalls: number;
  triangles: number;
}

const isSoftware = (device: string) =>
  /swiftshader|llvmpipe|softpipe|software|basic render/i.test(device);

/** Asks a throwaway context, if none is given. */
function deviceName(context?: WebGLRenderingContext | WebGL2RenderingContext): string {
  const gl = context ?? document.createElement('canvas').getContext('webgl2');
  if (!gl) return '';
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (!context) gl.getExtension('WEBGL_lose_context')?.loseContext();
  return name;
}

/** Only this file and its low quality helpers touch the WebGL renderer. */
export class Renderer {
  private readonly gl: WebGLRenderer;
  private readonly options: RenderOptions;
  private backdrop: Backdrop | undefined;
  private level: Quality = 'high';

  constructor(canvas: HTMLCanvasElement, options: RenderOptions) {
    this.options = options;
    this.gl = new WebGLRenderer({
      canvas,
      // Smooth edges cost the processor too much. The scenery in `Backdrop` has them anyway.
      antialias: !isSoftware(deviceName()),
      powerPreference: 'high-performance',
      preserveDrawingBuffer: options.preserveDrawingBuffer,
    });
    this.gl.outputColorSpace = SRGBColorSpace;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = PCFShadowMap;
  }

  /** Name of the graphics driver, as far as the browser tells. */
  get device(): string {
    return deviceName(this.gl.getContext());
  }

  /** Whether the processor has to do the graphics card's work. */
  get isSoftware(): boolean {
    return isSoftware(this.device);
  }

  get quality(): Quality {
    return this.level;
  }

  /** Call `resize` afterwards. */
  set quality(value: Quality) {
    this.level = value;
    this.gl.shadowMap.autoUpdate = value === 'high';
    this.backdrop?.reset();
  }

  /** Needed before low quality can be used. */
  set ground(mesh: Mesh) {
    this.backdrop = new Backdrop(this.gl, new BakedGround(mesh));
  }

  /** In low quality, shadows are only redrawn on request. */
  refreshShadows(): void {
    this.backdrop?.refreshShadows();
  }

  /** Device pixels per CSS pixel actually rendered. */
  get pixelRatio(): number {
    const { resolutionScale } = this.options;
    const native = Math.min(window.devicePixelRatio, 2);
    if (this.level === 'high') return native * resolutionScale;
    // As sharp as the screen, as long as the processor can fill it.
    const affordable = Math.sqrt(LOW_PIXELS / (window.innerWidth * window.innerHeight));
    return Math.min(native, Math.max(affordable, 1)) * resolutionScale;
  }

  resize(width: number, height: number): void {
    this.gl.setPixelRatio(this.pixelRatio);
    this.gl.setSize(width, height, false);
    this.backdrop?.reset();
  }

  render(scene: Scene, camera: PerspectiveCamera, now: number): void {
    if (this.level === 'low' && this.backdrop) this.backdrop.render(scene, camera, now);
    else this.gl.render(scene, camera);
  }

  /** Renders a small square picture and returns it as a data URL. Draws over the canvas. */
  snapshot(scene: Scene, camera: PerspectiveCamera, size: number): string {
    const pixels = size / this.gl.getPixelRatio();
    this.gl.setViewport(0, 0, pixels, pixels);
    this.gl.setScissor(0, 0, pixels, pixels);
    this.gl.setScissorTest(true);
    this.gl.render(scene, camera);
    this.gl.setScissorTest(false);
    const source = this.gl.domElement;
    this.gl.setViewport(0, 0, source.width / this.pixelRatio, source.height / this.pixelRatio);
    const copy = document.createElement('canvas');
    copy.width = copy.height = size;
    // Copy before the browser shows the frame, while the drawing buffer is still intact.
    copy.getContext('2d')!.drawImage(source, 0, source.height - size, size, size, 0, 0, size, size);
    return copy.toDataURL();
  }

  get stats(): RenderStats {
    return { drawCalls: this.gl.info.render.calls, triangles: this.gl.info.render.triangles };
  }
}
