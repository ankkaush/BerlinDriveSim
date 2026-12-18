import { expect, open, test } from './helpers';

/**
 * A budget on work per frame. Frame rate depends on the machine, the number of draw calls
 * (the main view and three mirrors) does not, much. About 540 at the start; the houses and
 * street furniture are merged into a few meshes, which keeps it there as the district grows.
 */
test('stays within the draw-call budget', async ({ page }) => {
  await page.addInitScript(() => {
    const counter = window as unknown as { draws: number };
    counter.draws = 0;
    const gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: unknown[]) => void>;
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const draw = gl[name]!;
      gl[name] = function (this: unknown, ...args: unknown[]) {
        counter.draws++;
        draw.apply(this, args);
      };
    }
  });
  await open(page);
  await page.waitForTimeout(1500);
  const perFrame = await page.evaluate(async () => {
    const counter = window as unknown as { draws: number };
    counter.draws = 0;
    for (let i = 0; i < 60; i++) await new Promise(requestAnimationFrame);
    return counter.draws / 60;
  });
  expect(perFrame).toBeGreaterThan(50);
  expect(perFrame).toBeLessThan(650);
});
