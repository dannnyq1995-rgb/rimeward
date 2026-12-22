import { createReadStream, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize } from 'node:path';
import { expect, test } from '@playwright/test';
import { canvasVariety, nextFrames, openRun, openTitle, readView, watchErrors } from './helpers.ts';

const LOW_RES = 'test=1&res=0.5';

test('boots to the title screen, draws a scene and starts a run', async ({ page }) => {
  const errors = watchErrors(page);
  await openTitle(page, `${LOW_RES}&quality=high`);
  expect(await canvasVariety(page)).toBeGreaterThan(0.2);
  await expect(page.getByRole('heading', { name: 'Rimeward' })).toBeVisible();
  await page.getByRole('button', { name: 'Defend the pass' }).click();
  await expect(page.getByRole('heading', { name: 'Frostmere Pass' })).toBeVisible();
  expect(await page.evaluate(() => document.fonts.check('700 16px Cinzel'))).toBe(true);
  expect(errors).toEqual([]);
});

test('without a graphics card the game says so and saves effort', async ({ page }) => {
  await openRun(page, 'test=1');
  await page.keyboard.press('F9');
  await expect(page.locator('.debug-overlay')).toContainText(/quality +low\ndevice .*SwiftShader/);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Graphics: low' }).click();
  await page.getByRole('button', { name: 'Graphics: high' }).click();
  await expect(page.getByRole('button', { name: 'Graphics: low' })).toBeVisible();
  await page.getByRole('button', { name: 'Leave the pass' }).click();
  await expect(page.getByText('turn on hardware acceleration')).toBeVisible();
});

test('low quality also works on a screen with smoothed edges', async ({ page }) => {
  // What a slow graphics card gets. The game itself never asks for this in software.
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext as (...a: unknown[]) => unknown;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      options?: object,
    ) {
      return original.call(this, type, { ...options, antialias: true });
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  const errors = watchErrors(page);
  await openRun(page, `${LOW_RES}&quality=low`);
  await nextFrames(page, 20);
  expect(await canvasVariety(page)).toBeGreaterThan(0.2);
  expect(errors).toEqual([]);
});

test('F9 toggles the debug overlay', async ({ page }) => {
  await openRun(page, LOW_RES);
  const overlay = page.locator('.debug-overlay');
  await expect(overlay).toBeHidden();
  await page.keyboard.press('F9');
  await expect(overlay).toContainText(/draw calls [1-9]\d*/);
  await expect(overlay).toContainText(/triangles +[1-9]/);
  await page.keyboard.press('F9');
  await expect(overlay).toBeHidden();
});

test('speed keys, buttons and pause control the simulation clock', async ({ page }) => {
  await openRun(page, LOW_RES);
  await page.keyboard.press('F3');
  expect((await readView(page)).speed).toBe(3);
  await page.getByRole('button', { name: '0.5x' }).click();
  expect((await readView(page)).speed).toBe(0.5);

  // The clock stands still until the first wave is called.
  await page.keyboard.press('n');
  const tick = () => page.evaluate(() => window.__rimeward!.getState().tick);
  const before = await tick();
  await expect.poll(tick).toBeGreaterThan(before);

  await page.keyboard.press('p');
  expect((await readView(page)).paused).toBe(true);
  const frozen = await tick();
  await page.waitForTimeout(400);
  expect(await tick()).toBe(frozen);
});

test('arrow keys and middle-mouse drag pan the camera', async ({ page }) => {
  await openRun(page, LOW_RES);
  await page.mouse.move(640, 300);
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => (await readView(page)).x).toBeGreaterThan(2);
  await page.keyboard.up('ArrowRight');

  const before = (await readView(page)).z;
  await page.mouse.down({ button: 'middle' });
  await page.mouse.move(640, 480, { steps: 5 });
  await page.mouse.up({ button: 'middle' });
  // Dragging the ground down moves the view up the map.
  await expect.poll(async () => (await readView(page)).z).toBeLessThan(before - 2);
});

test('wheel zooms, alt-drag rotates up to 35 degrees, Home resets', async ({ page }) => {
  await openRun(page, LOW_RES);
  await page.mouse.move(640, 300);
  const start = (await readView(page)).distance;
  await page.mouse.wheel(0, -300);
  await expect.poll(async () => (await readView(page)).distance).toBeLessThan(start * 0.8);

  await page.keyboard.down('Alt');
  await page.mouse.down();
  await page.mouse.move(40, 300, { steps: 5 });
  await page.mouse.up();
  // Alt+Left is "Back" in most browsers. Here it must only pan.
  const url = page.url();
  await page.keyboard.down('ArrowLeft');
  await expect.poll(async () => (await readView(page)).x).toBeLessThan(-1);
  await page.keyboard.up('ArrowLeft');
  expect(page.url()).toBe(url);
  await page.keyboard.up('Alt');
  const limit = (35 * Math.PI) / 180;
  await expect.poll(async () => (await readView(page)).yaw).toBeCloseTo(limit, 2);

  await page.keyboard.press('Home');
  await expect.poll(async () => (await readView(page)).yaw).toBeCloseTo(0, 2);
});

test('the build runs from a subfolder of any static host', async ({ page }) => {
  const prefix = '/games/rimeward/';
  const types: Record<string, string> = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.woff2': 'font/woff2',
  };
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname;
    const name = normalize(path.slice(prefix.length) || 'index.html');
    const file = join('dist', name);
    if (!path.startsWith(prefix) || name.startsWith('..') || !existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'content-type': types[extname(file)] ?? 'text/plain' });
    createReadStream(file).pipe(response);
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  try {
    const errors = watchErrors(page);
    const { port } = server.address() as AddressInfo;
    await openTitle(page, LOW_RES, `http://localhost:${port}${prefix}`);
    expect(await page.evaluate(() => document.fonts.check('700 16px Cinzel'))).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
