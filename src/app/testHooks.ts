import type { Speed } from '../data/speeds.ts';
import type { RenderStats } from '../render/renderer.ts';
import type { Cheat } from '../sim/commands.ts';
import { hashState } from '../sim/hash.ts';
import { tileToWorld, worldToTile } from '../sim/path.ts';
import type { RunState } from '../sim/state.ts';
import type { Game, GameScreen } from './game.ts';

interface View {
  x: number;
  z: number;
  yaw: number;
  distance: number;
  paused: boolean;
  speed: Speed;
  screen: GameScreen;
}

/** What browser tests may see and do. Only present with ?test=1. */
export interface TestApi {
  /** A copy, so tests cannot change the running game by accident. */
  getState(): RunState;
  getHash(): string;
  getStats(): RenderStats & { frames: number; simMs: number };
  getView(): View;
  startRun(mapId: string, seed: number): void;
  /** Builds on the tile under a world position. */
  placeTower(id: string, x: number, z: number): void;
  upgradeTower(uid: number): void;
  callWave(): void;
  setSpeed(speed: Speed): void;
  skipToWave(wave: number): void;
  cheat(cheat: Cheat): void;
  /** Page position of a tile's center on the ground. */
  tileOnScreen(col: number, row: number): { x: number; y: number };
}

declare global {
  interface Window {
    __rimeward?: TestApi;
  }
}

export function installTestHooks(game: Game): void {
  const cheat = (c: Cheat) => game.sim.send({ type: 'cheat', cheat: c });
  window.__rimeward = {
    getState: () => structuredClone(game.sim.state),
    getHash: () => hashState(game.sim.state),
    getStats: () => ({
      ...game.renderer.stats,
      frames: game.framesRendered,
      simMs: game.simTimes.average,
    }),
    getView: () => ({
      x: game.rig.target.x,
      z: game.rig.target.z,
      ...game.rig.view,
      paused: game.clock.paused,
      speed: game.clock.speed,
      screen: game.screen,
    }),
    startRun: (mapId, seed) => game.startRun(mapId, seed),
    placeTower: (tower, x, z) =>
      game.sim.send({ type: 'build', tower, ...worldToTile(game.map, x, z) }),
    upgradeTower: (tower) => game.sim.send({ type: 'upgrade', tower }),
    callWave: () => game.sim.send({ type: 'callWave' }),
    setSpeed: (speed) => game.setSpeed(speed),
    skipToWave: (wave) => cheat({ type: 'skipToWave', wave }),
    cheat,
    tileOnScreen: (col, row) => {
      const { x, z } = tileToWorld(game.map, [col, row]);
      return game.rig.toScreen(x, z);
    },
  };
}
