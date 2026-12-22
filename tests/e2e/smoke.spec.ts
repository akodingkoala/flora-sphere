import { expect, test } from '@playwright/test';

const state = (page: import('@playwright/test').Page) => page.locator('body');

test('the core loop runs: menu, arrange, finish, observe', async ({ page }) => {
  await page.goto('/');
  await expect(state(page)).toHaveAttribute('data-state', 'menu', { timeout: 20_000 });
  await expect(page.locator('canvas')).toBeVisible();
  await expect(state(page)).toHaveAttribute('data-backend', /webgpu|webgl2/);

  await page.getByTestId('start').click();
  await expect(state(page)).toHaveAttribute('data-state', 'arranging');
  await page.getByTestId('category-showstopper').click();
  await page.getByTestId('add-rose').click(); // opens its colors
  await page.getByTestId('add-rose').click(); // adds it
  await page.getByTestId('height-tall').click();
  await page.getByTestId('category-greenery').click();
  await page.getByTestId('add-fern').click();
  await expect(page.locator('.guidance')).not.toBeEmpty(); // read aloud only
  await page.getByTestId('vase-tab').click();
  await expect(page.locator('.vase-item')).toHaveCount(2);
  await page.getByTestId('remove-fern-0-tall').click();
  await expect(page.locator('.vase-item')).toHaveCount(1);
  await page.getByTestId('undo').click();
  await expect(page.locator('.vase-item')).toHaveCount(2);
  await expect(page.locator('.finishing-banner')).not.toBeVisible(); // hidden while arranging

  await expect(page.locator('.turn-hint')).toBeVisible();
  const box = (await page.locator('canvas').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5, { steps: 5 });
  await page.mouse.up();
  await expect(page.locator('.turn-hint')).not.toBeVisible(); // the player knows how now

  await page.getByTestId('category-showstopper').click();
  await page.getByTestId('add-tulip').click();
  await page.getByTestId('color-2').hover();
  await expect(page.locator('.color-preview canvas')).toBeVisible();
  await page.getByTestId('color-2').click();
  await page.getByTestId('add-tulip').click();
  await page.getByTestId('restart').click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.getByTestId('cancel-restart').click();
  await expect(page.getByTestId('undo')).toBeEnabled(); // nothing was lost

  await page.getByTestId('finish').click();
  await expect(state(page)).toHaveAttribute('data-state', 'finishing');
  await expect(page.locator('.finishing-banner')).toBeVisible();
  await expect(state(page)).toHaveAttribute('data-state', 'observing', { timeout: 10_000 });

  await page.getByTestId('keep-arranging').click();
  await expect(state(page)).toHaveAttribute('data-state', 'arranging');
});

test('settings open, close with Escape, and give focus back', async ({ page }) => {
  await page.goto('/');
  await expect(state(page)).toHaveAttribute('data-state', 'menu', { timeout: 20_000 });
  const open = page.getByTestId('open-settings');
  await open.focus();
  await open.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(open).toBeFocused();
});

test('the page never scrolls sideways and the canvas fills the screen', async ({ page }) => {
  await page.goto('/');
  await expect(state(page)).toHaveAttribute('data-state', 'menu', { timeout: 20_000 });
  const { scrollW, clientW } = await page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }));
  expect(scrollW).toBeLessThanOrEqual(clientW);
  const box = await page.locator('canvas').boundingBox();
  expect(box?.width ?? 0).toBeGreaterThan(200);
});
