const { test, expect } = require('./test-fixtures');
const {
  extractListings,
  extractProfile,
  parseListingFacts,
  parseNumber,
} = require('./helpers/agent-page');

test.describe('agent', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/agents/420');
    await expect(page.locator('#agent-realties')).toBeVisible();
  });

  test('validates profile details', async ({ page }) => {
    const profile = await extractProfile(page);
    const total = parseNumber(profile.totalText);

    expect(profile.name.trim()).not.toBe('');
    expect(profile.phone.replace(/\D/g, '').length).toBeGreaterThanOrEqual(10);
    expect(profile.phoneHref).toMatch(/^tel:\+\d{10,15}$/);
    expect(Number.isInteger(total)).toBeTruthy();
    expect(total).toBeGreaterThan(0);
    expect(profile.imageAlt).toContain(profile.name);
  });

  test('validates listing fields and relationships', async ({ page }) => {
    const listings = await extractListings(page);
    const seenIds = new Set();
    const seenUrls = new Set();

    expect(listings.length).toBeGreaterThan(0);
    for (const listing of listings) {
      const facts = parseListingFacts(listing.factsText);
      const price = parseNumber(listing.priceText);
      const ppm = parseNumber(listing.ppmText);

      expect(listing.address.trim()).not.toBe('');
      expect(listing.url).toMatch(/^https:\/\/m-metrazh\.ua\/en\/realty\/\d+$/);
      expect(listing.id).toMatch(/^\d+$/);
      expect(seenIds.has(listing.id)).toBeFalsy();
      expect(seenUrls.has(listing.url)).toBeFalsy();
      seenIds.add(listing.id);
      seenUrls.add(listing.url);

      expect(price).toBeGreaterThan(0);
      expect(ppm).toBeGreaterThan(0);
      expect(facts.area).toBeGreaterThan(0);
      expect(Math.abs(ppm - price / facts.area)).toBeLessThanOrEqual(1);
      expect(listing.locationText.trim()).not.toBe('');
      expect(listing.metro || listing.neighborhood).not.toBe('');
      expect(listing.imageUrl).toMatch(/^https:\/\/m-metrazh\.ua\/.+/);
      expect(listing.imageAlt.trim()).not.toBe('');

      if (facts.hasRoomInfo) {
        expect(facts.roomCount).toBeGreaterThan(0);
      }
      if (facts.hasFloorInfo) {
        expect(facts.floor).toBeGreaterThan(0);
        expect(facts.totalFloors).toBeGreaterThan(0);
        expect(facts.floor).toBeLessThanOrEqual(facts.totalFloors);
      }
    }
  });

  test('listing and image resources resolve', async ({ page, request }) => {
    const listings = await extractListings(page);
    for (const listing of listings) {
      expect((await request.get(listing.url)).ok(), listing.url).toBeTruthy();
      expect((await request.get(listing.imageUrl)).ok(), listing.imageUrl)
        .toBeTruthy();
    }
  });
});
