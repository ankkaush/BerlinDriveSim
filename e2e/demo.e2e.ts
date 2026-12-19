import { expect, test } from '@playwright/test';

test('the self-driving tour says on screen that it is a scripted demonstration', async ({ page }) => {
  await page.goto('/?demo');
  const notice = page.getByText('Not an example of correct exam driving');
  await expect(notice).toBeVisible();
  await page.getByRole('button', { name: 'Start the city tour' }).click();
  await expect(notice).toBeVisible();
});
