const { test, expect } = require('./test-fixtures');

test.describe('feedback', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/reviews');
    await expect(page.locator('#rv-grid')).toBeVisible();
  });

  test('agent filter counts match the actual review blocks', async ({
    page,
  }) => {
    const cards = page.locator('#rv-grid .rv-card');
    const cardCounts = await cards.evaluateAll((elements) =>
      elements.reduce((counts, element) => {
        const agentId = element.dataset.agent;
        counts[agentId] = (counts[agentId] || 0) + 1;
        return counts;
      }, {}),
    );

    expect(Object.values(cardCounts).reduce((sum, count) => sum + count, 0))
      .toBe(75);
    const chips = page.locator('button.lci-chip');
    await expect(chips).toHaveCount(17);

    for (const chip of await chips.all()) {
      const agentId = await chip.getAttribute('data-agent');
      if (agentId === 'all') {
        continue;
      }
      const expectedCount = cardCounts[agentId];
      expect(expectedCount).toBeGreaterThan(0);
      await expect(chip.locator('span')).toHaveText(String(expectedCount));
    }
  });

  test('agent filters show only reviews belonging to the selected agent', async ({
    page,
  }) => {
    const filters = [
      ['273', 34],
      ['380', 9],
      ['373', 5],
      ['32', 5],
      ['419', 4],
    ];

    for (const [agentId, expectedCount] of filters) {
      const chip = page.locator(
        `button.lci-chip[data-agent="${agentId}"]`,
      );
      await chip.click();
      await expect(chip).toHaveClass(/is-active/);
      await expect(
        page.locator('#rv-grid .rv-card:visible'),
      ).toHaveCount(expectedCount);

      const visibleAgentIds = await page
        .locator('#rv-grid .rv-card:visible')
        .evaluateAll((elements) =>
          elements.map((element) => element.dataset.agent),
        );
      expect(visibleAgentIds.every((id) => id === agentId)).toBeTruthy();
    }

    await page.locator('button.lci-chip[data-agent="all"]').click();
    await expect(page.locator('#rv-grid .rv-card:visible')).toHaveCount(18);
  });

  test('load more reveals all review blocks and hides the action', async ({
    page,
  }) => {
    await expect(page.locator('#rv-grid .rv-card:visible')).toHaveCount(18);

    const loadMore = page.locator('#rv-more');
    await expect(loadMore).toBeVisible();
    await loadMore.click();

    await expect(page.locator('#rv-grid .rv-card:visible')).toHaveCount(75);
    await expect(loadMore).not.toBeVisible();
  });
});
