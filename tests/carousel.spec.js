const { test, expect } = require('./test-fixtures');

test.describe('carousel', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/kyiv/realty/2311');
    await expect(page.locator('#m-house_car')).toBeVisible();
  });

  test('moves between carousel images with next and previous controls', async ({
    page,
  }) => {
    const carousel = page.locator('#m-house_car');
    const originalSlides = carousel.locator(
      '.slick-slide:not(.slick-cloned)',
    );
    await expect(originalSlides).toHaveCount(32);
    await carousel.evaluate((element) =>
      window.jQuery(element).slick('slickPause'),
    );

    const activeSlide = carousel.locator('.slick-current');
    await expect(activeSlide).toHaveAttribute('data-slick-index', '0');
    await expect(activeSlide.locator('img')).toHaveAttribute(
      'alt',
      /photo 1$/,
    );
    const initialTransform = await carousel
      .locator('.slick-track')
      .evaluate((track) => getComputedStyle(track).transform);
    await expect
      .poll(() =>
        activeSlide.locator('img').evaluate((image) =>
          Boolean(image.complete && image.naturalWidth > 0),
        ),
      )
      .toBeTruthy();

    const firstImageUrl = await activeSlide.locator('img').getAttribute('src');
    await carousel.locator('.slick-next').click({ force: true });
    await expect(activeSlide).toHaveAttribute('data-slick-index', '1');
    await expect(activeSlide.locator('img')).toHaveAttribute(
      'alt',
      /photo 2$/,
    );
    const secondImageUrl = await activeSlide.locator('img').getAttribute('src');
    expect(secondImageUrl).not.toBe(firstImageUrl);
    await expect
      .poll(() =>
        activeSlide.locator('img').evaluate((image) =>
          Boolean(image.complete && image.naturalWidth > 0),
        ),
      )
      .toBeTruthy();
    await expect
      .poll(() =>
        carousel
          .locator('.slick-track')
          .evaluate((track) => getComputedStyle(track).transform),
      )
      .not.toBe(initialTransform);
    await page.waitForFunction(
      () => !window.jQuery('#m-house_car').slick('getSlick').animating,
    );

    await carousel.locator('.slick-prev').click({ force: true });
    await expect(activeSlide).toHaveAttribute('data-slick-index', '0');
    await expect(activeSlide.locator('img')).toHaveAttribute(
      'alt',
      /photo 1$/,
    );
  });

  test('carousel image sources are unique and resolve', async ({
    page,
    request,
  }) => {
    const originalSlides = page.locator(
      '#m-house_car .slick-slide:not(.slick-cloned)',
    );
    const imageSources = await originalSlides.evaluateAll((slides) =>
      slides.map((slide) => {
        const image = slide.querySelector('img');
        return image?.dataset.src || image?.src || '';
      }),
    );

    expect(imageSources).toHaveLength(32);
    expect(imageSources.every((source) => source.startsWith('https://')))
      .toBeTruthy();
    expect(new Set(imageSources).size).toBe(imageSources.length);

    for (const source of imageSources) {
      const response = await request.get(source);
      expect(
        response.ok(),
        `Carousel image ${source} returned ${response.status()}`,
      ).toBeTruthy();
    }
  });
});
