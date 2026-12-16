const { test, expect } = require('./test-fixtures');

test.describe('reviews', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/reviews');
    await expect(page.locator('#rv-grid')).toBeVisible();
  });

  test('shows the expected reviews page and summary statistics', async ({
    page,
  }) => {
    await expect(page).toHaveURL(/\/en\/reviews$/);
    await expect(page).toHaveTitle(
      'Client reviews of Metrazh real estate agency in Kharkiv | Метраж',
    );
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Metrazh agency reviews',
    );

    const main = page.locator('main');
    await expect(main).toContainText('75');
    await expect(main).toContainText('client reviews');
    await expect(main).toContainText('16');
    await expect(main).toContainText('realtors with reviews');
    await expect(main).toContainText('2018');
    await expect(main).toContainText('collecting reviews');
  });

  test('every review block contains complete and consistent details', async ({
    page,
  }) => {
    const cards = page.locator('#rv-grid .rv-card');
    const cardCount = await cards.count();
    expect(cardCount).toBe(75);

    const reviewData = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const text = element.querySelector('.rv-card__text');
        const agent = element.querySelector('.rv-card__agent');
        const agentName = element.querySelector('.rv-card__name');
        const date = element.querySelector('.rv-card__date');
        const image = element.querySelector('.rv-card__ava img');

        return {
          agentId: element.dataset.agent || '',
          agentName: agentName?.textContent.trim() || '',
          agentUrl: agent ? new URL(agent.href).href : '',
          date: date?.textContent.trim() || '',
          dateTime: date?.getAttribute('datetime') || '',
          imageUrl: image ? new URL(image.src).href : '',
          text: text?.textContent.trim() || '',
        };
      }),
    );

    const reviewTexts = new Set();
    for (const review of reviewData) {
      expect(review.text.length).toBeGreaterThan(20);
      expect(review.agentId).toMatch(/^\d+$/);
      expect(review.agentName).not.toBe('');
      expect(review.agentUrl).toMatch(
        new RegExp(`/agents/${review.agentId}$`),
      );
      expect(review.date).toMatch(/^\d{2}\.\d{2}\.\d{4}$/);
      expect(review.dateTime).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(review.imageUrl).toMatch(
        /^https:\/\/m-metrazh\.ua\/upload_img\/agent\/th\/.+/,
      );
      expect(
        reviewTexts.has(review.text),
        `duplicate review text: ${review.text}`,
      ).toBeFalsy();
      reviewTexts.add(review.text);
    }
  });

  test('review agent links and avatar sources resolve', async ({
    page,
    request,
  }) => {
    const cards = page.locator('#rv-grid .rv-card');
    const resources = await cards.evaluateAll((elements) =>
      elements.map((element) => ({
        agentUrl: element.querySelector('.rv-card__agent')?.href || '',
        imageUrl: element.querySelector('.rv-card__ava img')?.src || '',
      })),
    );

    const agentUrls = [...new Set(resources.map(({ agentUrl }) => agentUrl))];
    const imageUrls = [...new Set(resources.map(({ imageUrl }) => imageUrl))];
    const responses = await Promise.all([
      ...agentUrls.map(async (url) => ({
        type: 'Agent',
        url,
        response: await request.get(url),
      })),
      ...imageUrls.map(async (url) => ({
        type: 'Avatar',
        url,
        response: await request.get(url),
      })),
    ]);

    for (const { type, url, response } of responses) {
      expect(
        response.ok(),
        `${type} ${url} returned ${response.status()}`,
      ).toBeTruthy();
    }
  });
});
