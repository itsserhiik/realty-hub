const { test, expect } = require('./test-fixtures');

test.describe('news', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/news');
    await expect(page.locator('#bl-grid')).toBeVisible();
  });

  test('shows the expected news page and main content', async ({ page }) => {
    await expect(page).toHaveURL(/\/en\/news$/);
    await expect(page).toHaveTitle(
      'Real estate guide: buying, selling, documents and taxes | Метраж',
    );
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Real estate guide',
    );

    const main = page.locator('main');
    await expect(main).toContainText(
      'Practical advice from our realtors',
    );
    await expect(main).toContainText('Most read');
    await expect(main.locator('.bl-pop__list a')).toHaveCount(4);
    await expect(main.locator('.lci-chips button')).toHaveCount(7);
  });

  test('every article card contains complete and unique content', async ({
    page,
  }) => {
    const cards = page.locator('#bl-grid article.bl-card');
    const cardCount = await cards.count();

    expect(cardCount).toBeGreaterThan(0);
    const data = await cards.evaluateAll((elements) =>
      elements.map((element) => {
        const title = element.querySelector('.bl-card__t a');
        const category = element.querySelector('.bl-cat');
        const date = element.querySelector('.bl-card__meta span:nth-child(2)');
        const readTime = element.querySelector(
          '.bl-card__meta span:nth-child(3)',
        );
        const summary = element.querySelector('.bl-card__x');
        const image = element.querySelector('img');

        return {
          category: category?.textContent.trim() || '',
          categoryCode: element.dataset.cat || '',
          date: date?.textContent.trim() || '',
          readTime: readTime?.textContent.trim() || '',
          summary: summary?.textContent.trim() || '',
          title: title?.textContent.trim() || '',
          url: title ? new URL(title.href).href : '',
          imageUrl: image ? new URL(image.src).href : '',
        };
      }),
    );

    const urls = new Set();
    const titles = new Set();
    for (const article of data) {
      expect(article.title).not.toBe('');
      expect(article.category).not.toBe('');
      expect(article.categoryCode).toMatch(/^[a-z]+$/);
      expect(article.date).toMatch(/^\d{2}\.\d{2}\.\d{4}$/);
      expect(article.readTime).toMatch(/^·\s*\d+\s+min read$/);
      expect(article.summary.length).toBeGreaterThan(20);
      expect(article.url).toMatch(/^https:\/\/m-metrazh\.ua\/en\/news\/\d+$/);
      expect(article.imageUrl).toMatch(
        /^https:\/\/m-metrazh\.ua\/upload_img\/news\/.+/,
      );
      expect(urls.has(article.url), `duplicate URL ${article.url}`).toBeFalsy();
      expect(titles.has(article.title), `duplicate title ${article.title}`)
        .toBeFalsy();
      urls.add(article.url);
      titles.add(article.title);
    }
  });

  test('article links and images resolve to real resources', async ({
    page,
    request,
  }) => {
    const cards = page.locator('#bl-grid article.bl-card');
    const resources = await cards.evaluateAll((elements) =>
      elements.map((element) => ({
        url: element.querySelector('.bl-card__t a')?.href || '',
        image: element.querySelector('img')?.src || '',
      })),
    );

    for (const resource of resources) {
      const articleResponse = await request.get(resource.url);
      expect(
        articleResponse.ok(),
        `Article ${resource.url} returned ${articleResponse.status()}`,
      ).toBeTruthy();

      const imageResponse = await request.get(resource.image);
      expect(
        imageResponse.ok(),
        `Image ${resource.image} returned ${imageResponse.status()}`,
      ).toBeTruthy();
    }
  });
});
