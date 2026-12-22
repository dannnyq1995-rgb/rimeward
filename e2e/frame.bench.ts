import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

test('benchmark route reports frame times', async ({ page }) => {
  const report = page.waitForEvent('console', {
    predicate: (message) => message.text().startsWith('BENCH '),
    timeout: 80_000,
  });
  await page.goto('/?bench=1&secs=10&quality=high');
  const result = JSON.parse((await report).text().slice('BENCH '.length));
  expect(result.frames).toBeGreaterThan(0);
  mkdirSync('artifacts/bench', { recursive: true });
  writeFileSync('artifacts/bench/latest.json', JSON.stringify(result, null, 2) + '\n');
  console.log(result);
});
