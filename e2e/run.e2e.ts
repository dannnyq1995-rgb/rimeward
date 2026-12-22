import { expect, test } from '@playwright/test';
import {
  DEFENSE,
  giveGold,
  nextFrames,
  openRun,
  placeTowers,
  readState,
  watchErrors,
} from './helpers.ts';

const LOW_RES = 'test=1&res=0.4';

test('a seeded run with towers survives five waves at 3x', async ({ page }) => {
  test.setTimeout(240_000);
  const errors = watchErrors(page);
  await openRun(page, LOW_RES, 7);
  await giveGold(page, 1000);
  await placeTowers(page, DEFENSE);
  expect((await readState(page)).towers).toHaveLength(DEFENSE.length);

  await page.evaluate(() => {
    const api = window.__rimeward!;
    api.setSpeed(3);
    // Call every wave as soon as the last one is over.
    setInterval(() => {
      const { phase, wave } = api.getState();
      if (phase === 'build' && wave < 5) api.callWave();
    }, 100);
  });
  await page.waitForFunction(
    () => {
      const { phase, wave } = window.__rimeward!.getState();
      return (phase === 'build' && wave === 5) || phase === 'lost';
    },
    undefined,
    { timeout: 220_000 },
  );
  const { phase, lives, stats } = await readState(page);
  expect(phase).toBe('build');
  expect(lives).toBeGreaterThan(0);
  expect(stats.kills).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});

test('without towers the gate falls and the player can try again', async ({ page }) => {
  const errors = watchErrors(page);
  await openRun(page, LOW_RES);
  await page.evaluate(() => {
    const api = window.__rimeward!;
    api.setSpeed(3);
    api.skipToWave(12);
    api.callWave();
    // Reach for the menu in the short moment between defeat and result screen.
    const timer = setInterval(() => {
      if (api.getView().screen !== 'over') return;
      clearInterval(timer);
      document.querySelector<HTMLButtonElement>('button[title="Menu"]')!.click();
    }, 20);
  });
  const result = page.getByRole('heading', { name: 'The gate has fallen' });
  await expect(result).toBeVisible({ timeout: 80_000 });
  await page.keyboard.press('Escape');
  await nextFrames(page);
  await expect(result).toBeVisible();
  await page.getByRole('button', { name: 'Defend again' }).click();
  await expect.poll(async () => (await readState(page)).lives).toBe(20);
  expect((await readState(page)).wave).toBe(0);
  expect(errors).toEqual([]);
});
