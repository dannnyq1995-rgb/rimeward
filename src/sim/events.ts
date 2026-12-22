/** What happened during a tick, for VFX, audio and UI. Never read back by the sim. */
export type SimEvent = { type: 'waveStarted'; wave: number };
