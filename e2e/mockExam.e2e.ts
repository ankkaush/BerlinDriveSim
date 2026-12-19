import AxeBuilder from '@axe-core/playwright';
import { button, expect, open, setOff, test } from './helpers';

test('the examiner speaks German and the exam can be abandoned', async ({ page }) => {
  await open(page);
  await button(page, 'Mock exam').click();
  await button(page, /^Short drive/).click();
  await expect(page.getByRole('alert')).toHaveAttribute('lang', 'de');
  await expect(button(page, /Driving log/)).toHaveCount(0);
  await page.keyboard.press('Backspace'); // no restarting during an exam
  await expect(page.getByRole('alert')).toBeVisible();
  await button(page, 'Abandon exam').click();
  await expect(button(page, /Driving log/)).toBeVisible();
});

test('a critical error stops the exam, and the report declares no result', async ({ page }) => {
  await open(page);
  await button(page, 'Mock exam').click();
  await button(page, /^Short drive/).click();
  // Driving blindly straight on must end in a critical error before long.
  await setOff(page);
  await page.keyboard.down('KeyW');
  const report = page.getByRole('status').filter({ hasText: 'Report' });
  await expect(report).toContainText('Mock exam ended — critical error', { timeout: 90_000 });
  await page.keyboard.up('KeyW');
  await expect(report).toContainText('This is not an examination result');
  await expect(report).toContainText('Not assessed');
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(audit.violations.map((v) => v.id)).toEqual([]);
  await expect(page.locator('body')).not.toContainText(/\b(passed|failed)\b/i);

  await button(page, 'Practice').click();
  await expect(report).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(report).toBeVisible();

  await button(page, /^de$/i).click();
  const bericht = page.getByRole('status').filter({ hasText: 'Bericht' });
  await expect(bericht).toContainText('Probeprüfung beendet – kritischer Fehler');
  await expect(page.locator('body')).not.toContainText(/bestanden|durchgefallen/i);
});
