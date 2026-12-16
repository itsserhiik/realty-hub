const { test, expect } = require('./test-fixtures');
const {
  extractListings,
  extractPagination,
  extractProfile,
  parseNumber,
} = require('./helpers/agent-page');

async function clickPagination(page, text, pageNumber) {
  await Promise.all([
    page.waitForURL((url) =>
      url.searchParams.get('page') === String(pageNumber),
    ),
    page.locator('ul.pagination a').filter({ hasText: text }).click(),
  ]);
  await expect(page.locator('#agent-realties')).toBeVisible();
}

test.describe('realty', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/agents/420');
    await expect(page.locator('#agent-realties')).toBeVisible();
  });

  test('navigation changes listings and preserves profile', async ({ page }) => {
    const profile = await extractProfile(page);
    const firstIds = (await extractListings(page)).map(({ id }) => id);
    const pagination = await extractPagination(page);

    expect(pagination.activePage).toBe(1);
    expect(
      pagination.controls.find(({ text }) => text === '‹')?.disabled,
    ).toBeTruthy();

    await clickPagination(page, '›', 2);
    const page2 = await extractPagination(page);
    const page2Ids = (await extractListings(page)).map(({ id }) => id);
    expect(page2.activePage).toBe(2);
    expect(page2Ids).not.toEqual(firstIds);
    expect(await extractProfile(page)).toEqual(profile);

    await clickPagination(page, /^3$/, 3);
    expect((await extractPagination(page)).activePage).toBe(3);
    await clickPagination(page, '‹', 2);
    expect((await extractPagination(page)).activePage).toBe(2);

    await clickPagination(page, '»', pagination.lastPage);
    const last = await extractPagination(page);
    expect(last.activePage).toBe(pagination.lastPage);
    expect(last.controls.find(({ text }) => text === '›')?.disabled)
      .toBeTruthy();
    expect(await extractProfile(page)).toEqual(profile);
  });

  test('direct URL and refresh preserve page', async ({ page }) => {
    await page.goto('/en/agents/420?page=2');
    await expect(page.locator('#agent-realties')).toBeVisible();
    const before = (await extractListings(page)).map(({ id }) => id);

    await page.reload();
    await expect(page.locator('#agent-realties')).toBeVisible();
    const after = (await extractListings(page)).map(({ id }) => id);

    expect((await extractPagination(page)).activePage).toBe(2);
    expect(after).toEqual(before);
  });

  test('all pages have unique listings and match the total', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const profile = await extractProfile(page);
    const pagination = await extractPagination(page);
    const total = parseNumber(profile.totalText);
    const seenIds = new Set();
    const seenUrls = new Set();
    let visibleCount = 0;

    expect(pagination.lastPage).toBeGreaterThan(1);
    for (let pageNumber = 1; pageNumber <= pagination.lastPage; pageNumber++) {
      if (pageNumber > 1) {
        await page.goto(`/en/agents/420?page=${pageNumber}`);
        await expect(page.locator('#agent-realties')).toBeVisible();
      }

      const listings = await extractListings(page);
      const ids = listings.map(({ id }) => id);
      const urls = listings.map(({ url }) => url);

      expect((await extractPagination(page)).activePage).toBe(pageNumber);
      expect(listings.length).toBeGreaterThan(0);
      expect(await extractProfile(page)).toEqual(profile);
      expect(new Set(ids).size).toBe(ids.length);
      expect(new Set(urls).size).toBe(urls.length);
      expect(ids.filter((id) => seenIds.has(id))).toEqual([]);
      expect(urls.filter((url) => seenUrls.has(url))).toEqual([]);

      ids.forEach((id) => seenIds.add(id));
      urls.forEach((url) => seenUrls.add(url));
      visibleCount += listings.length;
    }

    expect(visibleCount).toBe(total);
  });
});
