import { test as base, expect, type Page } from '@playwright/test';

/** Every test fails on a console error or an uncaught exception. */
export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
      });
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export async function open(page: Page) {
  await page.goto('/');
  await expect(page.locator('canvas')).toBeVisible();
}

export const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });

export const speed = async (page: Page) => Number(await page.getByTestId('speed').textContent());

/** Brake held, select D, release the handbrake. */
export async function setOff(page: Page) {
  await page.keyboard.down('KeyS');
  await page.waitForTimeout(400);
  await page.keyboard.press('Digit4');
  await page.keyboard.press('Space');
  await page.keyboard.up('KeyS');
}
