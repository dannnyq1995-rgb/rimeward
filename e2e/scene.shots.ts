import { test } from '@playwright/test';
import { openGame, shoot } from './helpers.ts';

test('M0 overview and overlay', async ({ page }) => {
  await openGame(page);
  await shoot(page, 'm0-overview');
  await page.keyboard.press('F9');
  await page.waitForFunction(() => /fps/.test(document.querySelector('pre')?.textContent ?? ''));
  await shoot(page, 'm0-overlay');
});

test('M0 close-up of the gate', async ({ page }) => {
  await openGame(page);
  await page.mouse.move(800, 400);
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, -100);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.__rimeward!.getView().x > 23);
  await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(800);
  await shoot(page, 'm0-gate');
});
