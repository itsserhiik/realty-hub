const { test, expect } = require('./test-fixtures');

test.describe('question submission form', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en/services');
    await expect(page.locator('#form-question')).toBeVisible();
  });

  test('shows the expected question form fields', async ({ page }) => {
    const form = page.locator('#form-question');

    await expect(form).toHaveAttribute('action', '/api/callback');
    await expect(form.locator('input[name="subject"]')).toHaveValue('Question');
    await expect(form.locator('input[name="fullname"]')).toHaveAttribute(
      'required',
      '',
    );
    await expect(form.locator('input[name="phone"]')).toHaveAttribute(
      'required',
      '',
    );
    await expect(form.locator('input[name="text"]')).toHaveAttribute(
      'required',
      '',
    );
    await expect(
      form.getByRole('button', { name: 'Send' }),
    ).toBeVisible();
  });

  test('empty required fields block submission', async ({ page }) => {
    let requestCount = 0;
    await page.route('**/api/callback', async (route) => {
      requestCount += 1;
      await route.abort();
    });

    await page.locator('#form-question button[type="submit"]').click();

    await expect(
      page.locator('#form-question input[name="fullname"]'),
    ).toHaveJSProperty('validity.valueMissing', true);
    await expect(
      page.locator('#form-question input[name="phone"]'),
    ).toHaveJSProperty('validity.valueMissing', true);
    await expect(
      page.locator('#form-question input[name="text"]'),
    ).toHaveJSProperty('validity.valueMissing', true);
    expect(requestCount, 'empty form must not send a request').toBe(0);
  });

  test('blocks unmocked write requests', async ({ page }) => {
    const result = await page.evaluate(async () => {
      try {
        await fetch('/api/playwright-safety-check', {
          method: 'POST',
          body: 'test',
        });
        return 'sent';
      } catch {
        return 'blocked';
      }
    });

    expect(result).toBe('blocked');
  });

  test('valid form data sends the expected callback request', async ({
    page,
  }) => {
    let requestCount = 0;
    let submittedParams;

    await page.route('**/api/callback', async (route) => {
      requestCount += 1;
      submittedParams = new URLSearchParams(route.request().postData() || '');
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await page.locator('#form-question input[name="fullname"]').fill(
      'Alex Kovalenko',
    );
    await page.locator('#form-question input[name="phone"]').fill(
      '+380501234567',
    );
    await page.locator('#form-question input[name="text"]').fill(
      'Playwright services form test',
    );

    const dialogPromise = page.waitForEvent('dialog');
    const submitPromise = page
      .locator('#form-question button[type="submit"]')
      .click();
    const dialog = await dialogPromise;
    await dialog.accept();
    await submitPromise;

    expect(requestCount, 'valid form must send one request').toBe(1);
    expect(submittedParams.get('subject')).toBe('Question');
    expect(submittedParams.get('fullname')).toBe('Alex Kovalenko');
    expect(submittedParams.get('phone')).toBe('+380 (50) 12 345 67');
    expect(submittedParams.get('text')).toBe('Playwright services form test');
  });
});
