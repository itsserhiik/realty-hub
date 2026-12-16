const { test, expect } = require('./test-fixtures');

test.describe('communication', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/contacts');
    await expect(page.locator('main')).toBeVisible();
  });

  test('phone, email, and route links have valid destinations', async ({
    page,
  }) => {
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

    const emailLinks = page.locator('main a[href^="mailto:"]');
    await expect(emailLinks).toHaveCount(3);
    const emailHrefs = await emailLinks.evaluateAll((links) =>
      links.map((link) => link.href),
    );
    expect(emailHrefs).toEqual([
      'mailto:metrazhkharkov@gmail.com',
      'mailto:metrazhkharkov@gmail.com',
      'mailto:metrazh.kyiv@gmail.com',
    ]);

    const routeLinks = page.locator('main a.ct-route');
    await expect(routeLinks).toHaveCount(2);
    const routeHrefs = await routeLinks.evaluateAll((links) =>
      links.map((link) => link.href),
    );
    for (const href of routeHrefs) {
      expect(href).toMatch(/^https:\/\/share\.google\/.+/);
    }
  });

  test('service links lead to the correct destination pages', async ({
    page,
  }) => {
    const links = page.locator('main a.ct-need__i');
    const expectedPaths = [
      '/en/kupit-kvartiru',
      '/en/owner',
      '/en/lived-complex',
      '/en/agents',
    ];
    const hrefs = await links.evaluateAll((elements) =>
      elements.map((element) => element.href),
    );

    expect(hrefs).toHaveLength(expectedPaths.length);
    for (let index = 0; index < expectedPaths.length; index += 1) {
      expect(new URL(hrefs[index]).pathname).toBe(expectedPaths[index]);
    }

    await page.goto('/en/contacts');
    await page.locator('main a.ct-need__i[href="/en/agents"]').click();
    await expect(page).toHaveURL(/\/en\/agents$/);
    await expect(page.locator('main')).toBeVisible();
  });

  test('callback action opens and closes the correct form', async ({ page }) => {
    const action = page.locator(
      'button[data-izimodal-open="#modal_callback"]',
    );
    await expect(action).toBeVisible();
    await action.click();

    const modal = page.locator('#modal_callback');
    await expect(modal).toBeVisible();
    await expect(modal.locator('#m-form-callback')).toBeVisible();
    await expect(modal.locator('input[name="contacts"]')).toBeVisible();
    await expect(modal.locator('input[name="fullname"]')).toBeVisible();

    await modal.locator('.m-dlg_close').click();
    await expect(modal).not.toBeVisible();
  });
});
