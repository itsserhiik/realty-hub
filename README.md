# Real Estate Playwright Tests

Automated end-to-end tests for the real estate website: m-metrazh.ua

## About the project

The suite verifies property search, listings, agent profiles, navigation, content
pages, and real estate forms.

### Test coverage

- Property search and filtering
- Listing details, pagination, images, and documents
- Agent profiles and listings
- Appointment, owner, and question forms
- Form validation, phone formats, and form payloads
- News, reviews, contacts, services, and agency pages
- API success and error responses

## Tech stack

- Playwright Test
- JavaScript
- Node.js
- Chromium

## Setup

```bash
npm install
npx playwright install chromium
```

## Run tests

```bash
npm test
```

Run a specific test:

```bash
npx playwright test tests/search.spec.js
```

Run with a visible browser:

```bash
npx playwright test --headed
```

## Project structure

```text
real-estate/
├── playwright.config.js
├── package.json
├── test-results/
└── tests/
    ├── test-fixtures.js
    ├── helpers/
    └── *.spec.js
```

## Test safety

The shared fixture blocks unmocked write requests. Form submissions are intercepted
and tested with mock success or error responses, preventing changes to live website data.
