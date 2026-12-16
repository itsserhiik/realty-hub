const { expect } = require('@playwright/test');

const targetUrl = '/en/kyiv/owner';
const endpointPattern = '**/api/form-owner';

async function openOwnerPage(page) {
  await page.goto(targetUrl);
  await expect(page.locator('#form-owners')).toBeVisible();
}

async function fillOwnerForm(
  page,
  propertyType,
  name,
  phone,
  address = '',
) {
  await page
    .locator(`#form-owners input[name="object_type"][value="${propertyType}"]`)
    .check({ force: true });
  await page.locator('#form-owners input[name="district_text"]').fill(address);
  await page.locator('#form-owners input[name="fullname"]').fill(name);
  await page.locator('#form-owners input[name="contacts"]').fill(phone);
}

async function submitOwnerForm(page) {
  await page.locator('#form-owners button[type="submit"]').click();
}

function payloadParams(requestData) {
  return new URLSearchParams(requestData || '');
}

module.exports = {
  endpointPattern,
  fillOwnerForm,
  openOwnerPage,
  payloadParams,
  submitOwnerForm,
};
