const { test, expect } = require('./test-fixtures');

const endpoint = '**/api/form-callback';

async function openForm(page) {
  await page.goto('/en/kyiv/lived-complex/662');
  await page.locator('button[data-izimodal-open="#modal_callback"]').first().click();
  await expect(page.locator('#modal_callback')).toBeVisible();
}

async function reopenForm(page, close = '#modal_thanks') {
  await page.locator(`${close} .m-dlg_close`).click();
  await expect(page.locator(close)).not.toBeVisible();
  await page.locator('button[data-izimodal-open="#modal_callback"]').first().click();
  await expect(page.locator('#modal_callback')).toBeVisible();
}

async function fill(page, name, phone) {
  await page.locator('#m-callback_name').fill(name);
  await page.locator('#m-callback_phone').fill(phone);
}

function formValue(request, name) {
  return new URLSearchParams(request.postData() || '').get(name);
}

async function submit(page) {
  await page.locator('#m-form-callback button[type="submit"]').click();
}

async function mockSuccess(page, capture) {
  await page.route(endpoint, async (route) => {
    capture?.(route.request());
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true }),
    });
  });
}

test.describe('appointment', () => {
  test.beforeEach(async ({ page }) => {
    await openForm(page);
  });

  test('opens the correct form and can be reopened', async ({ page }) => {
    const form = page.locator('#m-form-callback');
    await expect(page).toHaveURL(/\/en\/kyiv\/lived-complex\/662$/);
    await expect(form).toHaveAttribute('action', '/api/form-callback');
    await expect(form.locator('input[name="subject"]')).toHaveValue(
      'Callback',
    );
    await expect(form.locator('input[name="contacts"]')).toHaveAttribute(
      'required',
      '',
    );
    await expect(form.locator('input[name="fullname"]')).toHaveAttribute(
      'required',
      '',
    );
    await expect(form.locator('input[name="contacts"]')).toHaveAttribute(
      'minlength',
      '9',
    );
    await expect(form.locator('input[name="price"], textarea[name="text"]'))
      .toHaveCount(0);

    await reopenForm(page, '#modal_callback');
  });

  test('empty fields block submission', async ({ page }) => {
    let requests = 0;
    await page.route(endpoint, async (route) => {
      requests += 1;
      await route.abort();
    });
    await submit(page);

    await expect(page.locator('#m-callback_name')).toHaveJSProperty(
      'validity.valueMissing',
      true,
    );
    await expect(page.locator('#m-callback_phone')).toHaveJSProperty(
      'validity.valueMissing',
      true,
    );
    expect(requests).toBe(0);
  });

  test('invalid phones are rejected', async ({ page }) => {
    let requests = 0;
    await page.route(endpoint, async (route) => {
      requests += 1;
      await route.abort();
    });

    for (const phone of ['123', '050123']) {
      await fill(page, 'Playwright Test', phone);
      await submit(page);
      await expect(page.locator('#m-callback_phone')).toHaveJSProperty(
        'validity.tooShort',
        true,
      );
    }

    await fill(page, 'Playwright Test', '+38050ABC123');
    const dialogPromise = page.waitForEvent('dialog');
    const submitPromise = submit(page);
    const dialog = await dialogPromise;
    expect(dialog.message()).toBeTruthy();
    await dialog.accept();
    await submitPromise;
    expect(requests).toBe(0);
  });

  test('valid data reaches the callback endpoint', async ({ page }) => {
    let request;
    await mockSuccess(page, (captured) => {
      request = captured;
    });
    await fill(page, 'Playwright Appointment Test', '+380501234567');
    await submit(page);

    await expect.poll(() => request).toBeTruthy();
    expect(request.method()).toBe('POST');
    expect(request.url()).toBe('https://m-metrazh.ua/api/form-callback');
    expect(formValue(request, 'subject')).toBe('Callback');
    expect(formValue(request, 'fullname')).toBe('Playwright Appointment Test');
    expect(formValue(request, 'contacts')).toBe('+380501234567');
    expect(formValue(request, 'form_id')).toBe('m-form-callback');
    expect(formValue(request, 'website')).toBe('');
    expect(formValue(request, '_csrf_token')).toBeTruthy();
    await expect(page.locator('#modal_thanks')).toContainText(
      'Thank you, request sent!',
    );
  });

  test('supported phone formats are accepted', async ({ page }) => {
    const phones = [];
    await mockSuccess(page, (request) => {
      phones.push(formValue(request, 'contacts'));
    });

    for (const phone of ['+380501234567', '+380 50 123 45 67', '0501234567']) {
      await fill(page, 'Playwright Formatting Test', phone);
      await submit(page);
      await expect(page.locator('#modal_thanks')).toBeVisible();
      await reopenForm(page);
    }
    expect(phones).toEqual([
      '+380501234567',
      '+380 50 123 45 67',
      '0501234567',
    ]);
  });

  test('name edge cases preserve the submitted value', async ({ page }) => {
    const names = [];
    await mockSuccess(page, (request) => {
      names.push(formValue(request, 'fullname'));
    });

    const namesToSubmit = ['   ', `Playwright User ${'A'.repeat(220)} Test`];
    for (const [index, name] of namesToSubmit.entries()) {
      await fill(page, name, '+380501234567');
      await submit(page);
      await expect.poll(() => names.length).toBe(index + 1);
      await reopenForm(page);
    }
    expect(names).toEqual(namesToSubmit);
  });

  test('rapid submissions send one request per attempt', async ({ page }) => {
    let requests = 0;
    await mockSuccess(page, () => {
      requests += 1;
    });
    await fill(page, 'Playwright Duplicate Test', '+380501234567');
    await page.locator('#m-form-callback').evaluate((form) => {
      form.requestSubmit();
      form.requestSubmit();
      form.requestSubmit();
    });
    await expect.poll(() => requests).toBe(3);
  });
});
