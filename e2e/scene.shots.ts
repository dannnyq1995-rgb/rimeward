import { type Page, test } from '@playwright/test';
import {
  DEFENSE,
  giveGold,
  nextFrames,
  openRun,
  openTitle,
  placeTowers,
  shoot,
} from './helpers.ts';

const tile = (page: Page, col: number, row: number) =>
  page.evaluate(([c, r]) => window.__rimeward!.tileOnScreen(c!, r!), [col, row]);

test('title and build mode', async ({ page }) => {
  await openTitle(page);
  await shoot(page, 'm1-title');

  await openRun(page);
  await giveGold(page, 1000);
  await page.keyboard.press('p');
  await placeTowers(page, DEFENSE.slice(0, 4));
  await page.keyboard.press('q');
  const spot = await tile(page, 20, 8);
  await page.mouse.move(spot.x, spot.y);
  await nextFrames(page, 6);
  await shoot(page, 'm1-build');
});

const ARMY = [...DEFENSE, ['mortar', 6, 14], ['frost', 7, 11], ['arbalest', 11, 13]] as const;

/** Fast-forwards into the middle of wave 14, with every kind of enemy on the road. */
async function fight(page: Page, kills: number, query?: string): Promise<void> {
  await openRun(page, query);
  await giveGold(page, 9000);
  await placeTowers(page, ARMY);
  await page.evaluate(() => {
    const api = window.__rimeward!;
    api.getState().towers.forEach((t, i) => {
      for (let n = 0; n < i % 3; n++) api.upgradeTower(t.uid);
    });
    api.skipToWave(14);
    api.callWave();
    api.setSpeed(3);
  });
  await page.waitForFunction((n) => window.__rimeward!.getState().stats.kills >= n, kills);
  await page.evaluate(() => window.__rimeward!.setSpeed(0.5));
}

test('combat', async ({ page }) => {
  await fight(page, 3);
  await nextFrames(page, 3);
  await shoot(page, 'm1-combat');
});

test('combat without a graphics card', async ({ page }) => {
  await fight(page, 3, 'test=1&quality=low');
  // Long enough for the sharp picture of the scenery.
  await nextFrames(page, 20);
  await shoot(page, 'm1-combat-low');
});

test('close-up with a selected tower and its upgrade tooltip', async ({ page }) => {
  await fight(page, 2);
  await page.keyboard.press('p');
  const spot = await tile(page, 11, 8);
  await page.mouse.click(spot.x, spot.y);
  await page.mouse.move(700, 330);
  for (let i = 0; i < 5; i++) await page.mouse.wheel(0, -100);
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__rimeward!.getView().x < -8);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.press('p');
  await page.mouse.move(1385, 745);
  await nextFrames(page, 6);
  await shoot(page, 'm1-closeup');
});

test('every enemy up close', async ({ page }) => {
  await openRun(page);
  await page.mouse.move(800, 330);
  for (let i = 0; i < 9; i++) await page.mouse.wheel(0, -100);
  await page.evaluate(() => {
    const api = window.__rimeward!;
    for (const enemy of ['frostling_runner', 'bone_shambler', 'ironhide_brute', 'rimeguard_knight'])
      api.cheat({ type: 'spawn', enemy, count: 2 });
    api.setSpeed(0.5);
  });
  // Follow them out of the rift.
  await page.keyboard.down('ArrowLeft');
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.__rimeward!.getView().z < -7);
  await page.keyboard.up('ArrowUp');
  await page.waitForFunction(() => window.__rimeward!.getView().x < -17);
  await page.keyboard.up('ArrowLeft');
  await page.waitForFunction(() => {
    const { enemies } = window.__rimeward!.getState();
    return enemies.distance[4]! > 12;
  });
  await nextFrames(page, 2);
  await shoot(page, 'm1-enemies');
});

test('result screen after a lost run', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await openRun(page, 'test=1&res=0.5&quality=high');
  await giveGold(page, 1000);
  await placeTowers(page, DEFENSE.slice(0, 4));
  await page.evaluate(() => {
    const api = window.__rimeward!;
    api.skipToWave(15);
    api.callWave();
    api.setSpeed(3);
  });
  await page.getByRole('heading', { name: 'The gate has fallen' }).waitFor({ timeout: 80_000 });
  await shoot(page, 'm1-result');
});
