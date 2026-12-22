import { mkdirSync } from 'node:fs';
import { expect, type Page } from '@playwright/test';

export const SHOTS_DIR = 'artifacts/shots';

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

/** Opens the game in test mode and waits until it has drawn a few frames. */
export async function openGame(page: Page, query = 'test=1', base = '/'): Promise<void> {
  await page.goto(`${base}?${query}`);
  await page.waitForFunction(() => (window.__rimeward?.getStats().frames ?? 0) > 3);
  await page.evaluate(() => document.fonts.ready);
}

/** Runs a query against the test hooks. */
export async function readView(page: Page) {
  return page.evaluate(() => window.__rimeward!.getView());
}

export async function shoot(page: Page, name: string): Promise<void> {
  mkdirSync(SHOTS_DIR, { recursive: true });
  await page.screenshot({ path: `${SHOTS_DIR}/${name}.png` });
}

/** Share of sampled canvas pixels that differ from the top-left one. Near 0 = blank. */
export async function canvasVariety(page: Page): Promise<number> {
  const variety = await page.evaluate(() => {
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
  expect(variety).toBeGreaterThanOrEqual(0);
  return variety;
}
