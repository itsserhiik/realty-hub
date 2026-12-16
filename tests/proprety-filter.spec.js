const { test, expect } = require('./test-fixtures');

test('submits the home-page property filter', async ({ page }) => {
  await page.goto('/en');

  const filter = page.locator('form.hm-search');
  await expect(filter).toBeVisible();

  await filter.locator('label').filter({ hasText: 'New build' }).click();
  await filter.locator('select[name="district[]"]').selectOption('3');
  await filter.locator('input[name="price_to"]').fill('80000');
  await filter
    .locator('fieldset.hm-search__rooms')
    .locator('label')
    .filter({ hasText: '2' })
    .click();

  await Promise.all([
    page.waitForURL(url => url.pathname.endsWith('/search')),
    filter.locator('button[type="submit"]').click(),
  ]);

  const searchParams = new URL(page.url()).searchParams;
  expect(searchParams.get('deal_type')).toBe('2');
  expect(searchParams.get('currency')).toBe('2');
  expect(searchParams.get('price_from')).toBe('0');
  expect(searchParams.get('price_to')).toBe('80000');
  expect(searchParams.get('type')).toBe('2');
  expect(searchParams.get('district[]')).toBe('3');
  expect(searchParams.getAll('rooms[]')).toEqual(['2']);
});
