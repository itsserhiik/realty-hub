const { test, expect } = require('./test-fixtures');

async function openSearchFilter(page) {
  await page.goto('/en/search');

  const filter = page.locator('#search_form');
  await expect(filter).toBeVisible();
  return filter;
}

async function submitFilter(page, filter) {
  await Promise.all([
    page.waitForURL(url => url.pathname.endsWith('/search')),
    filter.locator('button.search_button').click(),
  ]);
}

test('applies valid search filter values', async ({ page }) => {
  const filter = await openSearchFilter(page);

  await filter.locator('select[name="deal_type"]').selectOption('2');
  await filter.locator('select[name="type"]').selectOption('1');
  await filter.locator('select[name="district[]"]').selectOption('3');
  await filter.locator('#price_from').fill('30000');
  await filter.locator('#price_to').fill('80000');
  await filter.locator('label.checkbox').filter({ hasText: '2' }).click();

  await submitFilter(page, filter);

  const searchParams = new URL(page.url()).searchParams;
  expect(searchParams.get('deal_type')).toBe('2');
  expect(searchParams.get('type')).toBe('1');
  expect(searchParams.get('district[]')).toBe('3');
  expect(searchParams.getAll('rooms[]')).toEqual(['2']);
  expect(searchParams.get('price_from')).toBe('30000');
  expect(searchParams.get('price_to')).toBe('80000');

  await expect(page.getByText(/\d+\s+adverts/)).toBeVisible();
  await expect(page.getByText('No real estate found')).not.toBeVisible();
});

test('shows no results for an invalid price range', async ({ page }) => {
  const filter = await openSearchFilter(page);

  await filter.locator('#price_from').fill('100000');
  await filter.locator('#price_to').fill('50000');

  await submitFilter(page, filter);

  const searchParams = new URL(page.url()).searchParams;
  expect(searchParams.get('price_from')).toBe('100000');
  expect(searchParams.get('price_to')).toBe('50000');

  await expect(page.getByText('0 adverts')).toBeVisible();
  await expect(page.getByText('No real estate found')).toBeVisible();
});
