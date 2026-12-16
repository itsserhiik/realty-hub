const { test, expect } = require('./test-fixtures');
const {
  endpointPattern,
  fillOwnerForm,
  openOwnerPage,
  payloadParams,
  submitOwnerForm,
} = require('./helpers/owner-form');

test.describe('sell property form', () => {
  test.beforeEach(async ({ page }) => {
    await openOwnerPage(page);
  });

  test('submits all property types with the correct payload', async ({
    page,
  }) => {
    const submitted = [];
    await page.route(endpointPattern, async (route) => {
      submitted.push(payloadParams(route.request().postData()));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    const types = [
      ['flat', 'Apartment'],
      ['house', 'House'],
      ['commercial', 'Commercial'],
      ['land', 'Land plot'],
    ];

    for (const [index, [type, label]] of types.entries()) {
      const address =
        type === 'land' ? '' : `Kyiv, Test Address ${label}`;
      await fillOwnerForm(
        page,
        type,
        'Alex Kovalenko',
        '+380501234567',
        address,
      );
      await submitOwnerForm(page);
      await expect.poll(() => submitted.length).toBe(index + 1);
      await expect(page.locator('#owner-form .form-success')).toContainText(
        'Thank you, request sent!',
      );
      await page
        .locator('#owner-form .form-success')
        .evaluate((element) => {
          element.style.display = 'none';
        });
    }

    expect(submitted).toHaveLength(4);
    for (let index = 0; index < types.length; index += 1) {
      const params = submitted[index];
      expect(params.get('object_type')).toBe(types[index][0]);
      expect(params.get('fullname')).toBe('Alex Kovalenko');
      expect(params.get('contacts')).toBe('+380501234567');
      expect(params.get('form_id')).toBe('form-owners');
      expect(params.get('website')).toBe('');
      expect(params.get('_csrf_token')).toBeTruthy();
      expect(params.get('district_text')).toBe(
        types[index][0] === 'land'
          ? ''
          : `Kyiv, Test Address ${types[index][1]}`,
      );
    }
  });

  test('shows backend error feedback without a success message', async ({
    page,
  }) => {
    await page.route(endpointPattern, async (route) => {
      await route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Test backend error' }),
      });
    });

    await fillOwnerForm(
      page,
      'flat',
      'Alex Kovalenko',
      '+380501234567',
      'Kyiv, Khreshchatyk Street, 25',
    );
    const dialogPromise = page.waitForEvent('dialog');
    const submitPromise = submitOwnerForm(page);
    const dialog = await dialogPromise;

    expect(dialog.message()).toBe('Test backend error');
    await dialog.accept();
    await submitPromise;

    await expect(page.locator('#owner-form .form-error')).not.toBeVisible();
    await expect(page.locator('#owner-form .form-success')).not.toBeVisible();
  });
});
