const { test, expect } = require('./test-fixtures');

test.describe('contacts', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/contacts');
    await expect(page.locator('main')).toBeVisible();
  });

  test('shows the expected contacts page and office information', async ({
    page,
  }) => {
    await expect(page).toHaveURL(/\/en\/contacts$/);
    await expect(page).toHaveTitle(/Contacts — Metrazh real estate agency/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Contact Metrazh',
    );

    const main = page.locator('main');
    await expect(main).toContainText(
      'Head office',
    );
    await expect(main.locator('.ct-office')).toHaveCount(2);

    const kharkivOffice = main.locator('.ct-office--main');
    await expect(kharkivOffice).toContainText('Kharkiv');
    await expect(kharkivOffice).toContainText('46 Nauky Ave');
    await expect(kharkivOffice).toContainText('+38 (073) 929-55-55');
    await expect(kharkivOffice).toContainText('+38 (095) 929-55-55');
    await expect(kharkivOffice).toContainText(
      'metrazhkharkov@gmail.com',
    );

    const kyivOffice = main.locator('.ct-office--ky');
    await expect(kyivOffice).toContainText('Kyiv');
    await expect(kyivOffice).toContainText(
      '36D Yevhena Konovaltsia St',
    );
    await expect(kyivOffice).toContainText('+38 (068) 929-55-55');
    await expect(kyivOffice).toContainText('metrazh.kyiv@gmail.com');
  });

  test('shows all service options with meaningful descriptions', async ({
    page,
  }) => {
    const options = page.locator('main a.ct-need__i');
    await expect(options).toHaveCount(4);

    const optionTexts = await options.allTextContents();
    for (const text of optionTexts) {
      expect(text.trim().length).toBeGreaterThan(20);
    }

    await expect(page.locator('main')).toContainText('Buy an apartment');
    await expect(page.locator('main')).toContainText('Sell your property');
    await expect(page.locator('main')).toContainText('New buildings');
    await expect(page.locator('main')).toContainText('Our realtors');
  });
});
