import { type Action, CARD_ACTIONS, type CardAction, DEFAULT_KEYMAP } from '../data/keymap.ts';
import { getMap } from '../data/maps/index.ts';
import type { Speed } from '../data/speeds.ts';
import { STRINGS } from '../data/strings.ts';
import type { MapData } from '../data/types.ts';
import { GameView } from '../render/gameView.ts';
import { Picker } from '../render/picking.ts';
import { takePortraits } from '../render/portraits.ts';
import { type Quality, Renderer } from '../render/renderer.ts';
import { RtsCamera } from '../render/rtsCamera.ts';
import { MapScene } from '../render/scene/mapScene.ts';
import type { SimEvent } from '../sim/events.ts';
import { TILE_SIZE } from '../sim/path.ts';
import { isRunning } from '../sim/rules.ts';
import { Simulation } from '../sim/step.ts';
import { DebugOverlay } from '../ui/debugOverlay.ts';
import { devPanel } from '../ui/devPanel.ts';
import { Hud } from '../ui/hud.ts';
import { Interaction } from '../ui/interaction.ts';
import { FixedStep } from './fixedStep.ts';
import { FrameStats } from './frameStats.ts';
import { CameraControls } from './input/cameraControls.ts';
import { Keyboard } from './input/keyboard.ts';
import { WorldInput } from './input/worldInput.ts';
import type { LaunchOptions } from './launchOptions.ts';
import { frameGap, SlowFrames } from './quality.ts';

/** Longest frame that still counts as play time. Anything longer was a stall. */
const MAX_FRAME_SECONDS = 0.25;
/** Pause between the last event of a run and the result screen. */
const RESULT_DELAY_MS = 1600;
/** Until a new tower has popped up and its shadow can be drawn, in ms. */
const SHADOW_DELAY_MS = 450;

export type GameScreen = 'title' | 'playing' | 'menu' | 'over';

/** Connects simulation, rendering, input and UI. */
export class Game {
  readonly clock = new FixedStep();
  readonly rig: RtsCamera;
  readonly renderer: Renderer;
  readonly map: MapData;
  readonly interaction: Interaction;
  sim: Simulation;
  screen: GameScreen = 'title';
  /** Time between displayed frames and per simulated tick, in ms. */
  readonly frameTimes = new FrameStats(120);
  readonly simTimes = new FrameStats(120);
  framesRendered = 0;

  private readonly mapScene: MapScene;
  private readonly view: GameView;
  private readonly picker: Picker;
  private readonly controls: CameraControls;
  private readonly worldInput: WorldInput;
  private readonly hud: Hud;
  private readonly overlay: DebugOverlay;
  private lastFrame: number | undefined;
  private lastAlert: { x: number; z: number } | undefined;
  private resultAt: number | undefined;
  private shadowsDueAt: number | undefined;
  /** Undefined once the quality is settled. */
  private slowFrames: SlowFrames | undefined;

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement, options: LaunchOptions) {
    this.renderer = new Renderer(canvas, {
      resolutionScale: options.resolutionScale,
      preserveDrawingBuffer: options.test,
    });
    this.map = getMap('frostmere');
    this.sim = new Simulation(this.map.id, 1);
    this.mapScene = new MapScene(this.map, this.renderer.isSoftware ? 1 : 8);
    this.renderer.ground = this.mapScene.ground;
    this.view = new GameView(this.map, this.mapScene);
    this.rig = new RtsCamera(
      (this.map.cols * TILE_SIZE) / 2 - 8,
      (this.map.rows * TILE_SIZE) / 2 - 4,
    );
    this.picker = new Picker(this.rig.camera);
    this.interaction = new Interaction(
      () => this.sim,
      (reason) => this.hud.handle({ type: 'rejected', reason }),
      (refund) => this.hud.messages.notify(STRINGS.confirmSell(refund)),
    );

    this.renderer.resize(window.innerWidth, window.innerHeight);
    const portraits = takePortraits(this.renderer);
    const { isSoftware } = this.renderer;
    this.hud = new Hud(ui, this.map, this.mapScene.minimapImage, portraits, isSoftware, {
      start: () => this.startRun(this.map.id, randomSeed()),
      restart: () => this.startRun(this.map.id, randomSeed()),
      toTitle: () => this.showTitle(),
      openMenu: () => this.openMenu(),
      closeMenu: () => this.closeMenu(),
      setSpeed: (speed) => this.setSpeed(speed),
      toggleQuality: () => this.toggleQuality(),
      togglePause: () => this.togglePause(),
      callWave: () => this.sim.send({ type: 'callWave' }),
      moveCamera: (x, z) => this.rig.moveTo(x, z),
    });
    this.overlay = new DebugOverlay(ui);
    if (options.dev) {
      const cheat = devPanel(
        (command) => this.sim.send({ type: 'cheat', cheat: command }),
        () => this.sim.state.wave,
      );
      ui.append(cheat);
    }
    const keyboard = new Keyboard(DEFAULT_KEYMAP, (action) => this.onAction(action));
    this.controls = new CameraControls(canvas, this.rig, keyboard);
    this.worldInput = new WorldInput(
      canvas,
      this.map,
      this.picker,
      this.interaction,
      () => this.sim,
    );
    window.addEventListener('resize', () => this.resize());
    this.setQuality(options.quality ?? (isSoftware ? 'low' : 'high'));
    if (!options.quality && !isSoftware && !options.bench) this.slowFrames = new SlowFrames();
    this.showTitle();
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
    this.resetRun(new Simulation(mapId, seed));
    this.screen = 'playing';
    this.hud.playing = true;
    this.hud.screens.hide();
    this.resize();
  }

  showTitle(): void {
    this.resetRun(new Simulation(this.map.id, 1));
    this.screen = 'title';
    this.hud.playing = false;
    this.hud.screens.showTitle();
    this.resize();
  }

  setSpeed(speed: Speed): void {
    this.clock.speed = speed;
    this.clock.paused = false;
  }

  setQuality(quality: Quality): void {
    this.renderer.quality = quality;
    this.view.unitShadows = quality === 'high';
    this.resize();
  }

  togglePause(): void {
    this.clock.paused = !this.clock.paused;
  }

  private toggleQuality(): void {
    this.slowFrames = undefined; // The player decided.
    this.setQuality(this.renderer.quality === 'high' ? 'low' : 'high');
    this.hud.screens.showMenu(this.renderer.quality);
  }

  private resetRun(sim: Simulation): void {
    this.sim = sim;
    this.renderer.refreshShadows();
    this.clock.paused = false;
    this.interaction.reset();
    this.view.reset();
    this.hud.messages.clear();
    this.lastAlert = undefined;
    this.resultAt = undefined;
  }

  private openMenu(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'menu';
    this.hud.screens.showMenu(this.renderer.quality);
  }

  private closeMenu(): void {
    this.screen = 'playing';
    this.hud.screens.hide();
  }

  private frame(now: number): void {
    const elapsed = this.lastFrame === undefined ? 0 : now - this.lastFrame;
    const gap = frameGap(this.renderer.quality, this.screen === 'playing');
    if (this.lastFrame !== undefined && elapsed < gap) return;
    this.lastFrame = now;
    if (elapsed > 0) this.frameTimes.add(elapsed);
    if (this.screen === 'playing' && this.slowFrames?.add(elapsed)) this.easeLoad();
    const seconds = Math.min(elapsed / 1000, MAX_FRAME_SECONDS);
    const live = this.screen === 'playing' || this.screen === 'over';

    if (this.screen === 'playing') this.simulate(seconds);
    for (const event of this.sim.drainEvents()) this.onEvent(event, now);
    this.interaction.prune();
    if (this.resultAt !== undefined && now >= this.resultAt) this.showResult();

    if (live) this.controls.update(seconds);
    this.rig.update(seconds);
    this.worldInput.update();
    this.draw(now, live ? seconds : 0);
  }

  private easeLoad(): void {
    this.slowFrames = undefined;
    this.setQuality('low');
    this.hud.messages.notify(STRINGS.qualityLowered);
  }

  private simulate(seconds: number): void {
    // Commands also apply while paused, so the player can plan in peace.
    this.sim.applyCommands();
    const steps = this.clock.advance(seconds);
    if (steps === 0) return;
    const start = performance.now();
    for (let i = 0; i < steps; i++) this.sim.step();
    this.simTimes.add((performance.now() - start) / steps);
  }

  private draw(now: number, seconds: number): void {
    const { rig, sim, clock, interaction } = this;
    const pixels = rig.pixelsPerUnit(window.innerHeight * this.renderer.pixelRatio);
    this.mapScene.update(now / 1000, rig.target, pixels);
    const { selection, ghost } = interaction;
    const alpha = isRunning(sim.state) ? clock.alpha : 1;
    // Effects keep running while paused, because building does too.
    const effects = seconds * (clock.paused ? 1 : clock.speed);
    const moving = seconds > 0 && !clock.paused;
    this.view.update(sim.world, { selection, ghost, moving }, alpha, effects, now / 1000);
    if (this.shadowsDueAt !== undefined && now >= this.shadowsDueAt) {
      this.shadowsDueAt = undefined;
      this.renderer.refreshShadows();
    }
    this.renderer.render(this.mapScene.scene, rig.camera, now);
    this.framesRendered++;

    if (this.screen !== 'title') {
      const { speed, paused } = clock;
      this.hud.update(now, { world: sim.world, interaction, speed, paused }, this.visibleGround());
    }
    this.overlay.update(now, () => ({
      ...this.renderer.stats,
      quality: this.renderer.quality,
      device: this.renderer.device,
      frameMs: this.frameTimes.average,
      simMs: this.simTimes.average,
      entities: sim.state.enemies.end + sim.state.projectiles.end + sim.state.towers.length,
    }));
  }

  private onEvent(event: SimEvent, now: number): void {
    this.view.handle(event);
    this.hud.handle(event);
    if (event.type === 'built' || event.type === 'upgraded' || event.type === 'sold') {
      this.shadowsDueAt = now + SHADOW_DELAY_MS;
    }
    if (event.type === 'leaked') this.lastAlert = { x: event.x, z: event.z };
    if (event.type === 'runEnded') {
      this.screen = 'over';
      this.interaction.reset();
      this.resultAt = now + RESULT_DELAY_MS;
    }
  }

  private showResult(): void {
    this.resultAt = undefined;
    this.screen = 'over';
    this.hud.screens.showResult(this.sim.state);
  }

  /** Returns whether the action applies on the current screen. */
  private onAction(action: Action): boolean {
    if (action === 'toggleDebug') {
      this.overlay.toggle();
      return true;
    }
    if (this.screen === 'menu' && action === 'cancel') {
      this.closeMenu();
      return true;
    }
    if (this.screen !== 'playing') return false;
    switch (action) {
      case 'speed1':
        this.setSpeed(1);
        break;
      case 'speed2':
        this.setSpeed(2);
        break;
      case 'speed3':
        this.setSpeed(3);
        break;
      case 'togglePause':
        this.togglePause();
        break;
      case 'cancel':
        if (!this.interaction.cancel()) this.openMenu();
        break;
      case 'callWave':
        if (this.sim.state.phase === 'build') this.sim.send({ type: 'callWave' });
        break;
      case 'upgrade':
        this.interaction.upgradeSelected();
        break;
      case 'sell':
        this.interaction.sellSelected();
        break;
      case 'nextTower':
        this.interaction.selectNextTower();
        break;
      case 'jumpToAlert':
        if (this.lastAlert) this.rig.moveTo(this.lastAlert.x, this.lastAlert.z);
        break;
      case 'resetRotation':
        this.rig.resetRotation();
        break;
      case 'panLeft':
      case 'panRight':
      case 'panUp':
      case 'panDown':
        break; // Polled while the key is held.
      default:
        this.hud.card.use(CARD_ACTIONS.indexOf(action satisfies CardAction));
    }
    return true;
  }

  /** Corners of the ground visible above the bottom panel, for the minimap. */
  private visibleGround(): { x: number; z: number }[] {
    const right = window.innerWidth;
    const bottom = window.innerHeight - this.hud.panelHeight;
    const corners = [
      [0, 0],
      [right, 0],
      [right, bottom],
      [0, bottom],
    ] as const;
    return corners.flatMap(([x, y]) => this.picker.ground(x, y) ?? []);
  }

  private resize(): void {
    this.renderer.resize(window.innerWidth, window.innerHeight);
    this.rig.resize(window.innerWidth, window.innerHeight, this.hud.panelHeight);
  }
}

const randomSeed = () => Math.floor(Math.random() * 2 ** 31);
