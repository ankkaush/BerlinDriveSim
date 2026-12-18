import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { button, expect, open, test } from './helpers';

/** WCAG 2.1 A and AA rules that can be checked automatically. The 3D picture is not covered. */
async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

for (const language of ['en', 'de']) {
  test(`no detectable WCAG violations (${language})`, async ({ page }) => {
    await page.addInitScript((l) => localStorage.setItem('bds.language', l), language);
    await open(page);
    await audit(page);
    for (const name of [/^(Keys|Tasten)$/, /^(Missions|Missionen)$/, /^(Practice|Üben)$/, /^Level/]) {
      await button(page, name).first().click();
      await audit(page);
    }
    await button(page, /^(Mock exam|Probeprüfung)$/).click();
    await audit(page);
    await button(page, /^(Short drive|Kurze Fahrt)/).click();
    await audit(page);
  });
}

test('menus work with the keyboard alone and close with Escape', async ({ page }) => {
  await open(page);
  const missions = button(page, 'Missions');
  await missions.focus();
  await page.keyboard.press('Enter');
  await expect(missions).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(missions).toHaveAttribute('aria-pressed', 'false');
});
