import {
  type Matrix4,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import type { BakedGround } from './bakedGround.ts';
import { pictureTarget } from './pictureTarget.ts';
import { ScreenQuad } from './screenQuad.ts';

/** Layer of everything that never moves. All other objects stay on layer 0. */
const STILL = 1;
/** Resolution of the scenery while the camera moves. */
const MOVING_SCALE = 0.5;
/** Rest after which the scenery is drawn sharp again, in ms. */
const SETTLE_MS = 100;
/** Camera change that counts as movement, as a matrix difference. */
const TOLERANCE = 0.01;
/** The sharp picture is drawn in this many strips, one per frame, so the game never stalls. */
const STRIPS = 8;

/** For the main camera. */
export function seeStill(camera: PerspectiveCamera): void {
  camera.layers.enable(STILL);
}

export function markStill(...objects: Object3D[]): void {
  for (const root of objects) root.traverse((object) => object.layers.set(STILL));
}

/** For lights, which must shine on every layer. */
export function markEverywhere(root: Object3D): void {
  root.traverse((object) => object.layers.enableAll());
}

/**
 * Draws the scenery once and reuses the picture, with its depth, until the camera or a shadow
 * changes. Without a graphics card this saves almost all of the work.
 */
export class Backdrop {
  private readonly renderer: WebGLRenderer;
  private readonly gl: WebGL2RenderingContext;
  private readonly ground: BakedGround;
  /** Full scenery at screen resolution. */
  private readonly sharp = pictureTarget(0);
  /** Quick version for a moving camera. */
  private readonly rough = pictureTarget(0);
  /** One strip of the sharp picture, with smoothed edges. */
  private readonly strip = pictureTarget(4);
  /** Scenery plus moving units, before it goes to the screen. */
  private readonly frame = pictureTarget(0);
  /** Tiny target for updating shadows without drawing a picture. */
  private readonly speck = new WebGLRenderTarget(1, 1);
  private readonly size = new Vector2();
  private readonly quad: ScreenQuad | undefined;
  private readonly drawnView = new Float32Array(32);
  private shown: WebGLRenderTarget | undefined;
  private movedAt = -Infinity;
  private shadowsStale = true;
  /** Next strip of the sharp picture. STRIPS = finished. */
  private nextStrip = 0;

  constructor(renderer: WebGLRenderer, ground: BakedGround) {
    this.renderer = renderer;
    this.ground = ground;
    this.gl = renderer.getContext() as WebGL2RenderingContext;
    if (this.gl.getContextAttributes()?.antialias) this.quad = new ScreenQuad();
  }

  /** Call when the size or the quality changed. */
  reset(): void {
    this.shown = undefined;
    this.shadowsStale = true;
    this.nextStrip = 0;
  }

  /** The old picture stays visible until the new one with the new shadows is ready. */
  refreshShadows(): void {
    this.shadowsStale = true;
    this.nextStrip = 0;
  }

  render(scene: Scene, camera: PerspectiveCamera, now: number): void {
    const { renderer, size } = this;
    renderer.getDrawingBufferSize(size);
    camera.updateMatrixWorld();
    if (this.shadowsStale) this.updateShadows(scene, camera);
    // All at once before the first picture, step by step later on.
    do {
      if (!this.ground.finished) this.ground.bakeStrip(renderer, scene);
    } while (!this.shown && !this.ground.finished);

    if (!this.shown || this.hasMoved(camera)) {
      if (this.shown) this.movedAt = now;
      this.rememberView(camera);
      this.rough.setSize(Math.ceil(size.x * MOVING_SCALE), Math.ceil(size.y * MOVING_SCALE));
      this.ground.during(() => this.drawStill(scene, camera, this.rough));
      this.shown = this.rough;
      this.nextStrip = 0;
    } else if (this.ground.finished && this.nextStrip < STRIPS && now - this.movedAt > SETTLE_MS) {
      this.drawStrip(scene, camera, this.nextStrip++);
      if (this.nextStrip === STRIPS) this.shown = this.sharp;
    }

    this.frame.setSize(size.x, size.y);
    this.copy(this.shown, this.frame, 0);
    const { background } = scene;
    scene.background = null;
    renderer.autoClear = false;
    renderer.setRenderTarget(this.frame);
    camera.layers.set(0);
    renderer.render(scene, camera);
    camera.layers.enable(STILL);
    renderer.autoClear = true;
    scene.background = background;
    if (this.quad) {
      this.quad.show(renderer, this.frame.texture);
    } else {
      renderer.setRenderTarget(null);
      this.copy(this.frame, undefined, 0);
    }
  }

  private drawStill(scene: Scene, camera: PerspectiveCamera, target: WebGLRenderTarget): void {
    this.renderer.setRenderTarget(target);
    camera.layers.set(STILL);
    this.renderer.render(scene, camera);
    camera.layers.enable(0);
  }

  private drawStrip(scene: Scene, camera: PerspectiveCamera, index: number): void {
    const { size, sharp, strip } = this;
    sharp.setSize(size.x, size.y);
    const height = Math.ceil(size.y / STRIPS);
    strip.setSize(size.x, height);
    // Look through a slit. Strips count from the top.
    const view = { ...camera.view! };
    const unit = view.fullHeight / size.y;
    const top = view.offsetY + index * height * unit;
    camera.setViewOffset(view.fullWidth, view.fullHeight, 0, top, view.width, height * unit);
    this.drawStill(scene, camera, strip);
    camera.setViewOffset(
      view.fullWidth,
      view.fullHeight,
      view.offsetX,
      view.offsetY,
      view.width,
      view.height,
    );
    this.copy(strip, sharp, size.y - (index + 1) * height);
  }

  /** Copies color and depth, stretched to full width. No target means the screen. */
  private copy(from: WebGLRenderTarget, to: WebGLRenderTarget | undefined, bottom: number): void {
    const { gl, renderer, size } = this;
    if (to) renderer.initRenderTarget(to);
    renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, this.handle(from));
    renderer.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to ? this.handle(to) : null);
    renderer.state.disable(gl.SCISSOR_TEST);
    const height = from === this.strip ? from.height : size.y;
    const area = [0, 0, from.width, from.height, 0, bottom, size.x, bottom + height] as const;
    if (from.width === size.x) {
      const depth = to ? gl.DEPTH_BUFFER_BIT : 0;
      gl.blitFramebuffer(...area, gl.COLOR_BUFFER_BIT | depth, gl.NEAREST);
    } else {
      gl.blitFramebuffer(...area, gl.COLOR_BUFFER_BIT, gl.LINEAR);
      gl.blitFramebuffer(...area, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    }
  }

  private handle(target: WebGLRenderTarget): WebGLFramebuffer {
    const { properties } = this.renderer;
    return (properties.get(target) as { __webglFramebuffer: WebGLFramebuffer }).__webglFramebuffer;
  }

  private updateShadows(scene: Scene, camera: PerspectiveCamera): void {
    this.shadowsStale = false;
    this.ground.restart();
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.setRenderTarget(this.speck);
    this.renderer.render(scene, camera);
  }

  private hasMoved(camera: PerspectiveCamera): boolean {
    const differs = (matrix: Matrix4, offset: number) =>
      matrix.elements.some((v, i) => Math.abs(v - this.drawnView[offset + i]!) > TOLERANCE);
    return differs(camera.matrixWorld, 0) || differs(camera.projectionMatrix, 16);
  }

  private rememberView(camera: PerspectiveCamera): void {
    this.drawnView.set(camera.matrixWorld.elements, 0);
    this.drawnView.set(camera.projectionMatrix.elements, 16);
  }
}
