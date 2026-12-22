import { mkdirSync } from 'node:fs';
import type { Page } from '@playwright/test';

/** The container has no graphics card and would fall back to low quality. */
const HIGH = 'test=1&quality=high';

export const SHOTS_DIR = 'artifacts/shots';

/** A defense that holds the first waves: tower, column, row. */
export const DEFENSE = [
  ['arbalest', 7, 7],
  ['mortar', 11, 8],
  ['arbalest', 18, 9],
  ['frost', 12, 11],
  ['arbalest', 13, 15],
  ['mortar', 18, 6],
] as const;

/** Collects console errors, uncaught exceptions and failed requests of a page. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('requestfailed', (request) => errors.push(`failed request: ${request.url()}`));
  return errors;
}

/** Opens the title screen in test mode and waits until it has drawn a few frames. */
export async function openTitle(page: Page, query = HIGH, base = '/'): Promise<void> {
  await page.goto(`${base}?${query}`);
  await page.waitForFunction(() => (window.__rimeward?.getStats().frames ?? 0) > 3);
  await page.evaluate(() => document.fonts.ready);
}

/** Opens the game and starts a seeded run. */
export async function openRun(page: Page, query = HIGH, seed = 1): Promise<void> {
  await openTitle(page, query);
  // A cursor that was never placed counts as (0, 0) and would scroll the map at its corner.
  await page.mouse.move(640, 300);
  await page.evaluate((s) => window.__rimeward!.startRun('frostmere', s), seed);
  await nextFrames(page);
}

/** Waits until the game has drawn `count` more frames. */
export async function nextFrames(page: Page, count = 2): Promise<void> {
  const target = (await page.evaluate(() => window.__rimeward!.getStats().frames)) + count;
  await page.waitForFunction((n) => window.__rimeward!.getStats().frames >= n, target);
}

export const readView = (page: Page) => page.evaluate(() => window.__rimeward!.getView());
export const readState = (page: Page) =>
  page.evaluate(() => {
    const { tick, phase, wave, gold, lives, towers, stats } = window.__rimeward!.getState();
    return { tick, phase, wave, gold, lives, towers, stats };
  });

/** Builds towers through the test hooks. */
export async function placeTowers(
  page: Page,
  towers: readonly (readonly [string, number, number])[],
): Promise<void> {
  await page.evaluate((list) => {
    for (const [id, col, row] of list) {
      window.__rimeward!.placeTower(id, (col - 15.5) * 2, (row - 10.5) * 2);
    }
  }, towers);
  await nextFrames(page);
}

export const giveGold = (page: Page, amount: number) =>
  page.evaluate((n) => window.__rimeward!.cheat({ type: 'gold', amount: n }), amount);

export async function shoot(page: Page, name: string): Promise<void> {
  mkdirSync(SHOTS_DIR, { recursive: true });
  await page.screenshot({ path: `${SHOTS_DIR}/${name}.png` });
}

/** Share of sampled canvas pixels that differ from the top-left one. Near 0 = blank. */
export function canvasVariety(page: Page): Promise<number> {
  return page.evaluate(() => {
    const source = document.querySelector<HTMLCanvasElement>('#world')!;
    const copy = document.createElement('canvas');
    copy.width = 64;
    copy.height = 36;
    const ctx = copy.getContext('2d')!;
    ctx.drawImage(source, 0, 0, 64, 36);
    const { data } = ctx.getImageData(0, 0, 64, 36);
    let different = 0;
    for (let i = 4; i < data.length; i += 4) {
      const delta = [0, 1, 2].reduce((sum, c) => sum + Math.abs(data[i + c]! - data[c]!), 0);
      if (delta > 24) different++;
    }
    return different / (64 * 36);
  });
}
