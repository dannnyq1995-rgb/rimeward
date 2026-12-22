import type { RenderStats } from '../render/renderer.ts';
import { hashState } from '../sim/hash.ts';
import type { RunState } from '../sim/state.ts';
import type { Speed } from '../data/speeds.ts';
import type { Game } from './game.ts';

/** What browser tests may see and do. Only present with ?test=1. */
export interface TestApi {
  /** A copy, so tests cannot change the running game by accident. */
  getState(): RunState;
  getHash(): string;
  getStats(): RenderStats & { frames: number };
  getView(): { x: number; z: number; yaw: number; distance: number; paused: boolean; speed: Speed };
  startRun(mapId: string, seed: number): void;
  callWave(): void;
  setSpeed(speed: Speed): void;
}

declare global {
  interface Window {
    __rimeward?: TestApi;
  }
}

export function installTestHooks(game: Game): void {
  window.__rimeward = {
    getState: () => structuredClone(game.sim.state),
    getHash: () => hashState(game.sim.state),
    getStats: () => ({ ...game.renderer.stats, frames: game.framesRendered }),
    getView: () => ({
      x: game.rig.target.x,
      z: game.rig.target.z,
      ...game.rig.view,
      paused: game.clock.paused,
      speed: game.clock.speed,
    }),
    startRun: (mapId, seed) => game.startRun(mapId, seed),
    callWave: () => game.sim.send({ type: 'callWave' }),
    setSpeed: (speed) => game.setSpeed(speed),
  };
}
