import { expect, type Page, test } from '@playwright/test';
import { giveGold, nextFrames, openRun, placeTowers, readState, readView } from './helpers.ts';

const LOW_RES = 'test=1&res=0.4';

const tile = (page: Page, col: number, row: number) =>
  page.evaluate(([c, r]) => window.__rimeward!.tileOnScreen(c!, r!), [col, row]);
const towers = async (page: Page) => (await readState(page)).towers;

async function clickTile(page: Page, col: number, row: number): Promise<void> {
  const { x, y } = await tile(page, col, row);
  await page.mouse.click(x, y);
  await nextFrames(page);
}

test('build with the mouse, then select, upgrade and sell', async ({ page }) => {
  await openRun(page, LOW_RES);
  await giveGold(page, 1000);
  await nextFrames(page);
  const { gold } = await readState(page);

  // The road is refused, an open tile is accepted.
  await page.keyboard.press('q');
  await clickTile(page, 10, 8);
  await expect(page.getByText('You cannot build here')).toBeVisible();
  expect(await towers(page)).toHaveLength(0);
  await clickTile(page, 7, 7);
  expect(await towers(page)).toMatchObject([{ type: 'arbalest', tier: 1, col: 7, row: 7 }]);
  expect((await readState(page)).gold).toBe(gold - 70);

  await clickTile(page, 7, 7);
  await expect(page.getByRole('heading', { name: /Arbalest/ })).toBeVisible();
  await page.keyboard.press('u');
  await expect.poll(async () => (await towers(page))[0]?.tier).toBe(2);
  await page.getByRole('button', { name: /Upgrade .* to tier 3/ }).click();
  await expect.poll(async () => (await towers(page))[0]?.tier).toBe(3);
  await page.keyboard.press('Delete');
  await expect.poll(async () => (await towers(page)).length).toBe(0);
  // Sold in the same build phase: everything comes back.
  expect((await readState(page)).gold).toBe(gold);
});

test('Shift keeps building, right click and Escape cancel, also while paused', async ({ page }) => {
  await openRun(page, LOW_RES);
  await giveGold(page, 1000);
  await page.keyboard.press('p');
  await page.keyboard.press('e');
  await page.keyboard.down('Shift');
  await clickTile(page, 6, 8);
  await clickTile(page, 6, 9);
  await page.keyboard.up('Shift');
  expect(await towers(page)).toHaveLength(2);

  const { x, y } = await tile(page, 6, 10);
  await page.mouse.click(x, y, { button: 'right' });
  await clickTile(page, 6, 10);
  expect(await towers(page)).toHaveLength(2);

  await page.keyboard.press('w');
  await page.keyboard.press('Escape');
  expect((await readView(page)).screen).toBe('playing');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await page.keyboard.press('Escape');
  expect((await readView(page)).screen).toBe('playing');
});

test('Tab cycles towers and the minimap moves the camera', async ({ page }) => {
  await openRun(page, LOW_RES);
  await giveGold(page, 1000);
  await placeTowers(page, [
    ['mortar', 11, 8],
    ['frost', 12, 11],
  ]);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('heading', { name: /Siege Mortar/ })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('heading', { name: /Frost Obelisk/ })).toBeVisible();

  await page.getByRole('img', { name: 'Minimap' }).click({ position: { x: 30, y: 30 } });
  await expect.poll(async () => (await readView(page)).x).toBeLessThan(-10);
});
