const { test: base, expect } = require('@playwright/test');

const test = base.extend({
  page: async ({ page }, use) => {
    await page.route('**/*', async (route) => {
      const method = route.request().method();
      if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
        await route.abort('blockedbyclient');
        return;
      }

      await route.continue();
    });

    await use(page);
  },
});

module.exports = { test, expect };
