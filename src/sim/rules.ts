import { getTower } from '../data/towers.ts';
import { upgradeCost } from './economy.ts';
import type { BuildGrid } from './grid.ts';
import type { RunState, Tower } from './state.ts';

export type RejectReason = 'blocked' | 'occupied' | 'gold' | 'maxTier' | 'notNow' | 'unknown';

export const isRunning = (state: RunState) => state.phase === 'build' || state.phase === 'wave';

export const findTower = (state: RunState, uid: number): Tower | undefined =>
  state.towers.find((t) => t.uid === uid);

export const towerAt = (state: RunState, col: number, row: number): Tower | undefined =>
  state.towers.find((t) => t.col === col && t.row === row);

/** Why a tower cannot go here, or undefined if it can. The UI and the sim share this check. */
export function whyNotBuild(
  state: RunState,
  grid: BuildGrid,
  tower: string,
  col: number,
  row: number,
): RejectReason | undefined {
  if (!isRunning(state)) return 'notNow';
  if (!grid.isOpen(col, row)) return 'blocked';
  if (towerAt(state, col, row)) return 'occupied';
  if (state.gold < getTower(tower).cost) return 'gold';
  return undefined;
}

export function whyNotUpgrade(state: RunState, tower: Tower): RejectReason | undefined {
  if (!isRunning(state)) return 'notNow';
  const cost = upgradeCost(tower.type, tower.tier);
  if (cost === undefined) return 'maxTier';
  if (state.gold < cost) return 'gold';
  return undefined;
}
