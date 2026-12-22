import type { RejectReason } from './rules.ts';

/** What happened during a tick, for VFX, audio and UI. Never read back by the sim. */
export type SimEvent =
  | { type: 'waveStarted'; wave: number; bonus: number }
  | { type: 'waveCleared'; wave: number; bonus: number }
  | { type: 'built'; tower: number; x: number; z: number }
  | { type: 'upgraded'; tower: number; x: number; z: number }
  | { type: 'sold'; x: number; z: number; refund: number }
  | { type: 'rejected'; reason: RejectReason }
  | { type: 'shot'; tower: number }
  | { type: 'impact'; kind: string; x: number; z: number; radius: number }
  | { type: 'hit'; x: number; z: number; enemy: number; amount: number }
  | { type: 'killed'; x: number; z: number; enemy: number; bounty: number }
  | { type: 'leaked'; x: number; z: number; enemy: number; lives: number }
  | { type: 'runEnded'; won: boolean };
