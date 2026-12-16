const { test, expect } = require('./test-fixtures');

test.describe('services', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/services');
    await expect(page.locator('main')).toBeVisible();
  });

  test('shows the expected service catalog content', async ({ page }) => {
    await expect(page).toHaveURL(/\/en\/services$/);
    await expect(page).toHaveTitle('Service Catalog | Метраж');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Service Catalog',
    );

    const main = page.locator('main');
    const headings = [
      'REAL ESTATE MANAGEMENT',
      'FOR OWNERS',
      'DEVELOPMENT',
      'AGENCY SERVICES',
      'Buyer/Tenant:',
      'Owner:',
    ];

    for (const heading of headings) {
      await expect(main.getByRole('heading', { name: heading })).toBeVisible();
    }

    await expect(main).toContainText(
      'full range of services',
    );
    await expect(main).toContainText(
      'find a buyer/tenant faster',
    );
    await expect(main).toContainText(
      'We provide full-cycle services',
    );
  });

  test('service items contain meaningful text and valid image sources', async ({
    page,
    request,
  }) => {
    const main = page.locator('main');
    const itemHeadings = main.locator('h4');
    const itemCount = await itemHeadings.count();

    expect(itemCount).toBeGreaterThan(0);
    const itemTexts = await itemHeadings.allTextContents();
    expect(itemTexts.every((text) => text.trim().length > 10)).toBeTruthy();

    const images = main.locator('img');
    const imageCount = await images.count();
    expect(imageCount).toBeGreaterThan(0);

    const imageData = await images.evaluateAll((elements) =>
      elements.map((element) => ({
        src: element.src,
        alt: element.alt,
      })),
    );

    for (const image of imageData) {
      expect(image.src).toMatch(/^https:\/\/m-metrazh\.ua\/.+/);
      expect(image.alt.trim()).not.toBe('');
      const response = await request.get(image.src);
      expect(
        response.ok(),
        `Image ${image.src} returned ${response.status()}`,
      ).toBeTruthy();
    }
  });
});
