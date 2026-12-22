export const TICKS_PER_SECOND = 30;
export const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Duration in whole ticks, at least one. */
export const toTicks = (seconds: number) => Math.max(1, Math.round(seconds * TICKS_PER_SECOND));
