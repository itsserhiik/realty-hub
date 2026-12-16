const { test, expect } = require('./test-fixtures');
const {
  endpointPattern,
  fillOwnerForm,
  openOwnerPage,
  submitOwnerForm,
} = require('./helpers/owner-form');

test.describe('owner', () => {
  test.beforeEach(async ({ page }) => {
    await openOwnerPage(page);
  });

  test('shows the Kyiv owner form with the expected fields', async ({ page }) => {
    const form = page.locator('#form-owners');

    await expect(page).toHaveURL(/\/en\/kyiv\/owner$/);
    await expect(
      page.getByRole('heading', {
        name: 'Sell your property with peace of mind — we handle the buyers',
      }),
    ).toBeVisible();
    await expect(form).toHaveAttribute('action', '/api/form-owner');
    await expect(form.locator('legend')).toHaveText('Property type');
    await expect(form.locator('input[name="object_type"]')).toHaveCount(4);
    await expect(
      form.getByRole('radio', { name: 'Apartment' }),
    ).toBeChecked();
    await expect(form.getByRole('radio', { name: 'House' })).toBeVisible();
    await expect(
      form.getByRole('radio', { name: 'Commercial' }),
    ).toBeVisible();
    await expect(form.getByRole('radio', { name: 'Land plot' })).toBeVisible();
    await expect(
      form.getByRole('textbox', {
        name: 'District or address (optional)',
      }),
    ).toBeVisible();
    await expect(
      form.getByRole('textbox', { name: 'Your name' }),
    ).toHaveAttribute('required', '');
    await expect(
      form.getByRole('textbox', { name: 'Phone' }),
    ).toHaveAttribute('required', '');
    await expect(
      form.getByRole('button', { name: 'Get a consultation' }),
    ).toBeVisible();
    await expect(form.locator('input[name="district_text"]')).toHaveAttribute(
      'maxlength',
      '80',
    );
  });

  test('empty required fields block submission', async ({ page }) => {
    let requestCount = 0;
    await page.route(endpointPattern, async (route) => {
      requestCount += 1;
      await route.abort();
    });

    await submitOwnerForm(page);

    await expect(
      page.locator('#form-owners input[name="fullname"]'),
    ).toHaveJSProperty('validity.valueMissing', true);
    await expect(
      page.locator('#form-owners input[name="contacts"]'),
    ).toHaveJSProperty('validity.valueMissing', true);
    expect(requestCount, 'empty form must not send a request').toBe(0);
  });

  test('invalid and incomplete phones are rejected', async ({ page }) => {
    let requestCount = 0;
    await page.route(endpointPattern, async (route) => {
      requestCount += 1;
      await route.abort();
    });

    for (const phone of ['050123', '+38050ABC123']) {
      await fillOwnerForm(page, 'flat', 'Playwright Test', phone);
      const dialogPromise = page.waitForEvent('dialog');
      const submitPromise = submitOwnerForm(page);
      const dialog = await dialogPromise;

      expect(dialog.message()).toBeTruthy();
      await dialog.accept();
      await submitPromise;
    }

    expect(requestCount, 'invalid phones must not send requests').toBe(0);
  });
});
