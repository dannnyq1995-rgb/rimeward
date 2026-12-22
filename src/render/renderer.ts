import {
  PCFShadowMap,
  type PerspectiveCamera,
  type Scene,
  SRGBColorSpace,
  WebGLRenderer,
} from 'three';

export interface RenderOptions {
  /** 1 = native resolution. */
  resolutionScale: number;
  shadows: boolean;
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

  constructor(canvas: HTMLCanvasElement, options: RenderOptions) {
    this.options = options;
    this.gl = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: options.preserveDrawingBuffer,
    });
    this.gl.outputColorSpace = SRGBColorSpace;
    this.gl.shadowMap.enabled = options.shadows;
    this.gl.shadowMap.type = PCFShadowMap;
  }

  /** Device pixels per CSS pixel actually rendered. */
  get pixelRatio(): number {
    return Math.min(window.devicePixelRatio, 2) * this.options.resolutionScale;
  }

  resize(width: number, height: number): void {
    this.gl.setPixelRatio(this.pixelRatio);
    this.gl.setSize(width, height, false);
  }

  render(scene: Scene, camera: PerspectiveCamera): void {
    this.gl.render(scene, camera);
  }

  get stats(): RenderStats {
    return { drawCalls: this.gl.info.render.calls, triangles: this.gl.info.render.triangles };
  }
}
