function parseNumber(text) {
  const normalized = String(text)
    .replace(/\u00a0/g, '')
    .replace(/\s+/g, '')
    .replace(',', '.')
    .replace(/[^\d.-]/g, '');

  return Number(normalized);
}

function parseListingFacts(text) {
  const roomMatch = text.match(/(\d+)\s*room/i);
  const areaMatch = text.match(/(\d[\d\s\u00a0.,]*)\s*(?:m²|м²)/i);
  const floorMatch = text.match(/(\d+)\s*\/\s*(\d+)\s*floors?/i);

  return {
    roomCount: roomMatch ? parseNumber(roomMatch[1]) : null,
    area: areaMatch ? parseNumber(areaMatch[1]) : null,
    floor: floorMatch ? parseNumber(floorMatch[1]) : null,
    totalFloors: floorMatch ? parseNumber(floorMatch[2]) : null,
    hasRoomInfo: /\broom/i.test(text),
    hasFloorInfo: /\bfloor/i.test(text),
  };
}

async function extractProfile(page) {
  const profile = page.locator('.rieltor');
  const total = profile
    .locator('.rieltor_text-wrap')
    .filter({ hasText: /(?:Listings?|Objects):/i });

  return {
    name: await profile.locator('.rieltor_name').innerText(),
    phone: await profile.locator('.rieltor_phone_number').innerText(),
    phoneHref: await profile.locator('.rieltor_phone_number').getAttribute('href'),
    totalText: await total.innerText(),
    imageAlt: await profile.locator('img').first().getAttribute('alt'),
  };
}

async function extractListings(page) {
  return page.locator('#agent-realties .house').evaluateAll((listings) =>
    listings.map((listing) => {
      const urlLink = listing.querySelector('a[href*="/realty/"]');
      const url = urlLink
        ? new URL(urlLink.getAttribute('href'), location.origin).href
        : '';
      const urlPath = url ? new URL(url).pathname : '';
      const address = listing.querySelector('.house_adress');
      const price = listing.querySelector('.house_price');
      const ppm = listing.querySelector('.hc__ppm');
      const facts = listing.querySelector('.hc__facts');
      const locationElement = listing.querySelector('.hc__loc');
      const metro = locationElement?.querySelector('.hc__metro');
      const neighborhood = locationElement?.querySelector(
        'span:not(.hc__metro)',
      );
      const image = listing.querySelector('img');

      return {
        id: urlPath.split('/').filter(Boolean).pop() || '',
        url,
        address: address?.textContent.trim() || '',
        priceText: price?.textContent.trim() || '',
        ppmText: ppm?.textContent.trim() || '',
        factsText: facts?.textContent.trim() || '',
        locationText: locationElement?.textContent.trim() || '',
        metro: metro?.textContent.trim() || '',
        neighborhood: neighborhood?.textContent.trim() || '',
        imageUrl: image
          ? new URL(image.getAttribute('src'), location.origin).href
          : '',
        imageAlt: image?.getAttribute('alt') || '',
        imageLoaded: Boolean(image?.complete && image.naturalWidth > 0),
      };
    }),
  );
}

async function extractPagination(page) {
  return page.locator('ul.pagination').evaluate((pagination) => {
    const controls = [...pagination.querySelectorAll('li')].map((item) => {
      const link = item.querySelector('a');
      return {
        text: (link || item).textContent.trim(),
        href: link
          ? new URL(link.getAttribute('href'), location.origin).href
          : null,
        active: item.classList.contains('active'),
        disabled: item.classList.contains('disabled'),
      };
    });
    const active = controls.find((control) => control.active);
    const last = controls.find((control) => control.text === '»');

    return {
      activePage: active ? Number(active.text) : null,
      lastPage: last?.href
        ? Number(new URL(last.href).searchParams.get('page'))
        : null,
      controls,
    };
  });
}

module.exports = {
  extractListings,
  extractPagination,
  extractProfile,
  parseListingFacts,
  parseNumber,
};
