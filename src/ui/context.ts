import type { Interaction } from './interaction.ts';
import type { Speed } from '../data/speeds.ts';
import type { World } from '../sim/world.ts';

/** What the interface reads every frame. */
export interface UiContext {
  world: World;
  interaction: Interaction;
  speed: Speed;
  paused: boolean;
}

/** What the interface can ask the game to do. */
export interface UiActions {
  start(): void;
  restart(): void;
  toTitle(): void;
  openMenu(): void;
  closeMenu(): void;
  setSpeed(speed: Speed): void;
  toggleQuality(): void;
  togglePause(): void;
  callWave(): void;
  moveCamera(x: number, z: number): void;
}

/** Unit pictures by name, see src/render/portraits.ts. */
export type Portraits = ReadonlyMap<string, string>;
