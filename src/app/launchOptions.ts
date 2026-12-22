import type { Quality } from '../render/renderer.ts';

/** Developer switches from the page URL. */
export interface LaunchOptions {
  /** ?test=1: exposes window.__rimeward and keeps the canvas readable. */
  test: boolean;
  /** ?dev=1: cheat buttons. */
  dev: boolean;
  /** ?bench=1: measures frame times. `&secs=` sets the duration. */
  bench: boolean;
  benchSeconds: number;
  /** ?res=0.5: render resolution, for slow software rendering. */
  resolutionScale: number;
  /** ?quality=high or low. Otherwise the game decides. */
  quality: Quality | undefined;
}

function numberIn(text: string | null, fallback: number, min: number, max: number): number {
  const n = text === null ? NaN : Number(text);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : fallback;
}

export function parseLaunchOptions(search: string): LaunchOptions {
  const params = new URLSearchParams(search);
  const quality = params.get('quality');
  return {
    test: params.get('test') === '1',
    dev: params.get('dev') === '1',
    bench: params.get('bench') === '1',
    benchSeconds: numberIn(params.get('secs'), 20, 1, 300),
    resolutionScale: numberIn(params.get('res'), 1, 0.25, 2),
    quality: quality === 'high' || quality === 'low' ? quality : undefined,
  };
}
