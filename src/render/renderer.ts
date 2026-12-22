import {
  PCFShadowMap,
  type PerspectiveCamera,
  type Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';

/** Low: smaller picture, shadows only for things that stand still. */
export type Quality = 'high' | 'low';

const LOW_RESOLUTION = 0.5;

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

/** The only place that creates or touches the WebGL renderer. */
export class Renderer {
  private readonly gl: WebGLRenderer;
  private readonly options: RenderOptions;
  private level: Quality = 'high';

  constructor(canvas: HTMLCanvasElement, options: RenderOptions) {
    this.options = options;
    this.gl = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: options.preserveDrawingBuffer,
    });
    this.gl.outputColorSpace = SRGBColorSpace;
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = PCFShadowMap;
  }

  /** Name of the graphics driver, as far as the browser tells. */
  get device(): string {
    const gl = this.gl.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  }

  /** Whether the processor has to do the graphics card's work. */
  get isSoftware(): boolean {
    return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(this.device);
  }

  get quality(): Quality {
    return this.level;
  }

  /** Call `resize` afterwards. */
  set quality(value: Quality) {
    this.level = value;
    this.gl.shadowMap.autoUpdate = value === 'high';
    this.gl.shadowMap.needsUpdate = true;
  }

  /** In low quality, shadows are only redrawn on request. */
  refreshShadows(): void {
    this.gl.shadowMap.needsUpdate = true;
  }

  /** Device pixels per CSS pixel actually rendered. */
  get pixelRatio(): number {
    const { resolutionScale } = this.options;
    if (this.level === 'low') return LOW_RESOLUTION * resolutionScale;
    return Math.min(window.devicePixelRatio, 2) * resolutionScale;
  }

  resize(width: number, height: number): void {
    this.gl.setPixelRatio(this.pixelRatio);
    this.gl.setSize(width, height, false);
  }

  render(scene: Scene, camera: PerspectiveCamera): void {
    this.gl.render(scene, camera);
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
