const { test, expect } = require('./test-fixtures');

test.describe('company', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/about');
    await expect(page.locator('main')).toBeVisible();
  });

  test('shows agency information blocks', async ({ page }) => {
    await expect(page).toHaveURL(/\/about$/);
    await expect(page).toHaveTitle(/.+/);
    await expect(page.locator('main h1')).not.toBeEmpty();

    const main = page.locator('main');
    await expect(main.locator('.ab-hero')).toContainText('2004');
    await expect(main.locator('.ab-hero')).toContainText('22');
    await expect(main.locator('#standards')).toContainText('24676653');
    await expect(main.locator('#documents a.ab-doc')).toHaveCount(4);
    await expect(main.locator('#office')).toContainText('46');
    await expect(main.locator('h2')).toHaveCount(5);
  });

  test('main images resolve', async ({ page, request }) => {
    const images = page.locator('main img');
    const sources = await images.evaluateAll((elements) =>
      elements.map((element) => element.src),
    );
    expect(sources.length).toBeGreaterThan(0);

    for (const source of sources) {
      expect(source).toMatch(/^https:\/\/m-metrazh\.ua\/.+/);
      const response = await request.get(source);
      expect(response.ok(), source).toBeTruthy();
    }
  });
});
