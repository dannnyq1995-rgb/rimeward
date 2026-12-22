export const SPEEDS = [0.5, 1, 2, 3] as const;
export type Speed = (typeof SPEEDS)[number];
