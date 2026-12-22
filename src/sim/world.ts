import { getMap } from '../data/maps/index.ts';
import type { MapData } from '../data/types.ts';
import type { SimEvent } from './events.ts';
import { BuildGrid } from './grid.ts';
import { LanePath, TILE_SIZE } from './path.ts';
import { SpatialHash } from './spatialHash.ts';
import { createRunState, type RunState } from './state.ts';

/** What the systems work on: the run state plus everything that can be derived from it. */
export interface World {
  readonly state: RunState;
  readonly map: MapData;
  readonly path: LanePath;
  readonly grid: BuildGrid;
  readonly hash: SpatialHash;
  /** Lane distances where enemies appear and where they reach the gate. */
  readonly spawnAt: number;
  readonly gateAt: number;
  emit(event: SimEvent): void;
}

export function createWorld(mapId: string, seed: number, emit: World['emit']): World {
  const map = getMap(mapId);
  const path = new LanePath(map);
  return {
    state: createRunState(mapId, seed),
    map,
    path,
    grid: new BuildGrid(map, path),
    hash: new SpatialHash(map.cols * TILE_SIZE, map.rows * TILE_SIZE),
    spawnAt: map.rift.fromStart,
    gateAt: path.length - map.gate.fromEnd,
    emit,
  };
}
