const { test, expect } = require('./test-fixtures');

const links = [
  { name: 'Buy', path: '/en/kupit' },
  { name: 'Rent', path: '/en/arenda' },
  { name: 'For owners', path: '/en/owner' },
  { name: 'Agency', path: '/en/about' },
];

test.describe('navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en');
    await expect(page.getByRole('banner')).toBeVisible();
  });

  test('header links open their destination pages', async ({ page }) => {
    const navigation = page.getByRole('navigation').first();

    for (const { name, path } of links) {
      await navigation.getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path}/?$`));
      await expect(page.locator('main')).toBeVisible();
      await page.goto('/en');
    }
  });
});
