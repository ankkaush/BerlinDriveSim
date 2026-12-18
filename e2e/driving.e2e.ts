import { button, expect, open, setOff, speed, test } from './helpers';

test('drives with the keyboard and stops again', async ({ page }) => {
  await open(page);
  await setOff(page);
  await page.keyboard.down('KeyW');
  await expect.poll(() => speed(page)).toBeGreaterThan(5);
  await page.keyboard.up('KeyW');
  await page.keyboard.down('KeyS');
  await expect.poll(() => speed(page)).toBe(0);
  await page.keyboard.up('KeyS');
});

test('remembers the interface language', async ({ page }) => {
  await open(page);
  await button(page, /^de$/i).click();
  await page.reload();
  await expect(button(page, 'Probeprüfung')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
});

test('starts a practice manoeuvre and shows its result', async ({ page }) => {
  await open(page);
  await button(page, 'Practice').click();
  await button(page, /parallel parking/i).click();
  await button(page, 'Finish and check').click();
  await expect(page.getByText(/Reversed fully into the gap/)).toBeVisible();
});

test('starts a mission in learning mode', async ({ page }) => {
  await open(page);
  await button(page, 'Missions').click();
  await button(page, 'Learning').click();
  await button(page, /^Lights and a STOP sign/).click();
  await expect(page.getByRole('status').filter({ hasText: 'Examiner' })).toContainText('Bitte');
});
