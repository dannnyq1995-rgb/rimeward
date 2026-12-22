import type { MapData } from '../data/types.ts';
import { getMap } from '../data/maps/index.ts';
import { TILE_SIZE } from '../sim/path.ts';
import { Simulation } from '../sim/step.ts';
import { Renderer } from '../render/renderer.ts';
import { RtsCamera } from '../render/rtsCamera.ts';
import { MapScene } from '../render/scene/mapScene.ts';
import { DebugOverlay } from '../ui/debugOverlay.ts';
import { Hud } from '../ui/hud.ts';
import type { Speed } from '../data/speeds.ts';
import { FixedStep } from './fixedStep.ts';
import { FrameStats } from './frameStats.ts';
import { CameraControls } from './input/cameraControls.ts';
import { Keyboard } from './input/keyboard.ts';
import { type Action, DEFAULT_KEYMAP } from './input/keymap.ts';
import type { LaunchOptions } from './launchOptions.ts';

/** Longest frame that still counts as play time. Anything longer was a stall. */
const MAX_FRAME_SECONDS = 0.25;

/** Connects simulation, rendering, input and UI. */
export class Game {
  readonly clock = new FixedStep();
  readonly rig: RtsCamera;
  readonly renderer: Renderer;
  readonly map: MapData;
  sim: Simulation;
  /** Time between displayed frames, in ms. */
  readonly frameTimes = new FrameStats(120);
  framesRendered = 0;

  private readonly simTimes = new FrameStats(120);
  private readonly mapScene: MapScene;
  private readonly controls: CameraControls;
  private readonly hud: Hud;
  private readonly overlay: DebugOverlay;
  private lastFrame: number | undefined;

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement, options: LaunchOptions) {
    this.renderer = new Renderer(canvas, {
      resolutionScale: options.resolutionScale,
      shadows: true,
      preserveDrawingBuffer: options.test,
    });
    this.map = getMap('frostmere');
    this.sim = new Simulation(this.map.id, 1);
    this.mapScene = new MapScene(this.map);
    this.rig = new RtsCamera(
      (this.map.cols * TILE_SIZE) / 2 - 8,
      (this.map.rows * TILE_SIZE) / 2 - 4,
    );
    this.hud = new Hud(ui, this.map, this.mapScene.minimapImage, {
      setSpeed: (speed) => this.setSpeed(speed),
      togglePause: () => this.togglePause(),
    });
    this.overlay = new DebugOverlay(ui);
    this.controls = new CameraControls(
      canvas,
      this.rig,
      new Keyboard(DEFAULT_KEYMAP, (action) => this.onAction(action)),
    );
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  start(): void {
    const frame = (now: number) => {
      requestAnimationFrame(frame);
      this.frame(now);
    };
    requestAnimationFrame(frame);
  }

  startRun(mapId: string, seed: number): void {
    if (getMap(mapId) !== this.map) throw new Error('Switching maps is not supported yet.');
    this.sim = new Simulation(mapId, seed);
  }

  setSpeed(speed: Speed): void {
    this.clock.speed = speed;
    this.clock.paused = false;
  }

  togglePause(): void {
    this.clock.paused = !this.clock.paused;
  }

  private frame(now: number): void {
    const elapsed = this.lastFrame === undefined ? 0 : now - this.lastFrame;
    this.lastFrame = now;
    if (elapsed > 0) this.frameTimes.add(elapsed);
    const seconds = Math.min(elapsed / 1000, MAX_FRAME_SECONDS);

    const steps = this.clock.advance(seconds);
    const simStart = performance.now();
    for (let i = 0; i < steps; i++) this.sim.step();
    if (steps > 0) this.simTimes.add((performance.now() - simStart) / steps);
    this.sim.drainEvents();

    this.controls.update(seconds);
    this.rig.update(seconds);
    this.mapScene.update(
      now / 1000,
      this.rig.target,
      this.rig.pixelsPerUnit(window.innerHeight * this.renderer.pixelRatio),
    );
    this.renderer.render(this.mapScene.scene, this.rig.camera);
    this.framesRendered++;

    this.hud.update({
      wave: this.sim.state.wave,
      speed: this.clock.speed,
      paused: this.clock.paused,
    });
    this.overlay.update(now, () => ({
      ...this.renderer.stats,
      frameMs: this.frameTimes.average,
      simMs: this.simTimes.average,
      entities: 0,
    }));
  }

  private onAction(action: Action): void {
    switch (action) {
      case 'speed1':
        return this.setSpeed(1);
      case 'speed2':
        return this.setSpeed(2);
      case 'speed3':
        return this.setSpeed(3);
      case 'togglePause':
        return this.togglePause();
      case 'toggleDebug':
        return this.overlay.toggle();
      case 'resetRotation':
        return this.rig.resetRotation();
      default:
        return; // Panning is polled while the key is held.
    }
  }

  private resize(): void {
    this.renderer.resize(window.innerWidth, window.innerHeight);
    this.rig.resize(window.innerWidth, window.innerHeight, this.hud.panelHeight);
  }
}
