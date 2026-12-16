const { test, expect } = require('./test-fixtures');

test.describe('details', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/about');
    await expect(page.locator('main')).toBeVisible();
  });

  test('service links lead to the correct destination pages', async ({
    page,
  }) => {
    const services = page.locator('main a.ab-service');
    await expect(services).toHaveCount(4);

    const expectedPaths = [
      '/en/kupit-kvartiru',
      '/en/lived-complex',
      '/en/owner',
      '/en/kupit-dom-harkov',
    ];
    const hrefs = await services.evaluateAll((links) =>
      links.map((link) => link.href),
    );

    expect(hrefs).toHaveLength(expectedPaths.length);
    for (let index = 0; index < expectedPaths.length; index += 1) {
      expect(new URL(hrefs[index]).pathname).toBe(expectedPaths[index]);
    }

    for (const path of expectedPaths) {
      await page.goto('/en/about');
      await page.locator(`main a.ab-service[href="${path}"]`).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.locator('main')).toBeVisible();
    }
  });

  test('document, phone, email, and map links have valid destinations', async ({
    page,
  }) => {
    const documentLinks = page.locator('main a.ab-doc');
    await expect(documentLinks).toHaveCount(4);
    const documentHrefs = await documentLinks.evaluateAll((links) =>
      links.map((link) => link.href),
    );
    for (const href of documentHrefs) {
      expect(href).toMatch(
        /^https:\/\/m-metrazh\.ua\/upload_img\/about\/doc-.+\.(jpg|jpeg|png|webp)$/i,
      );
    }

    const phoneLinks = page.locator('main a[href^="tel:"]');
    await expect(phoneLinks).toHaveCount(4);
    const phoneHrefs = await phoneLinks.evaluateAll((links) =>
      links.map((link) => link.href),
    );
    expect(phoneHrefs).toEqual([
      'tel:+380739295555',
      'tel:+380739295555',
      'tel:+380959295555',
      'tel:+380689295555',
    ]);

    await expect(
      page.locator('main a[href^="mailto:"]'),
    ).toHaveAttribute('href', 'mailto:metrazhkharkov@gmail.com');

    const mapLinks = page.locator('main a.ab-office__route');
    await expect(mapLinks).toHaveCount(2);
    const mapHrefs = await mapLinks.evaluateAll((links) =>
      links.map((link) => link.href),
    );
    for (const href of mapHrefs) {
      expect(href).toMatch(/^https:\/\/share\.google\/.+/);
    }
  });
});
