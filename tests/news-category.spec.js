const { test, expect } = require('./test-fixtures');

test.describe('news category', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/news');
    await expect(page.locator('#bl-grid')).toBeVisible();
  });

  test('category counts match the actual article cards', async ({ page }) => {
    const cards = page.locator('#bl-grid article.bl-card');
    const cardCounts = await cards.evaluateAll((elements) =>
      elements.reduce((counts, element) => {
        const category = element.dataset.cat;
        counts[category] = (counts[category] || 0) + 1;
        return counts;
      }, {}),
    );

    const expectedCounts = {
      all: 40,
      taxes: 3,
      docs: 9,
      buy: 8,
      sell: 8,
      areas: 5,
      tips: 7,
    };

    expect(Object.values(cardCounts).reduce((sum, count) => sum + count, 0))
      .toBe(expectedCounts.all);
    for (const [category, count] of Object.entries(expectedCounts)) {
      if (category === 'all') {
        continue;
      }
      expect(cardCounts[category]).toBe(count);
    }
  });

  test('each category filter changes the visible cards and URL hash', async ({
    page,
  }) => {
    const filters = [
      ['all', 40],
      ['taxes', 3],
      ['docs', 9],
      ['buy', 8],
      ['sell', 8],
      ['areas', 5],
      ['tips', 7],
    ];

    for (const [category, expectedCount] of filters) {
      const chip = page.locator(
        `button.lci-chip[data-cat="${category}"]`,
      );
      await chip.click();
      await expect(chip).toHaveClass(/is-active/);
      if (category === 'all') {
        await expect(page).toHaveURL(/\/en\/news$/);
      } else {
        await expect(page).toHaveURL(new RegExp(`#${category}$`));
      }
      await expect(
        page.locator('#bl-grid article.bl-card:visible'),
      ).toHaveCount(expectedCount);
      await expect(page.locator('.lci-empty')).not.toBeVisible();
    }
  });

  test('direct category URL loads the matching filter', async ({ page }) => {
    await page.goto('/en/about');
    await page.goto('/en/news#docs');
    await expect(page.locator('button.lci-chip[data-cat="docs"]')).toHaveClass(
      /is-active/,
    );
    await expect(page.locator('#bl-grid article.bl-card:visible')).toHaveCount(
      9,
    );

    await page.reload();
    await expect(page.locator('button.lci-chip[data-cat="docs"]')).toHaveClass(
      /is-active/,
    );
    await expect(page.locator('#bl-grid article.bl-card:visible')).toHaveCount(
      9,
    );
  });
});
