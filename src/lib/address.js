// Address helpers for the request form, including the address search.
//
// The search uses Photon (https://photon.komoot.io), a free address search
// built on OpenStreetMap data. It needs no API key, which suits the localhost
// demo. What the visitor types in the street field is sent to that service.
// For a production site, swap searchAddresses() for a paid provider such as
// Google Places.

const PHOTON_URL = 'https://photon.komoot.io/api/';

// Results near the service area (Beaverton / Hillsboro, Oregon) rank first.
const SEARCH_BIAS = { lat: 45.5, lon: -122.85 };

export const MIN_SEARCH_LENGTH = 3;
const MAX_SUGGESTIONS = 5;

export const US_STATES = [
  ['AL', 'Alabama'], ['AK', 'Alaska'], ['AZ', 'Arizona'], ['AR', 'Arkansas'],
  ['CA', 'California'], ['CO', 'Colorado'], ['CT', 'Connecticut'], ['DE', 'Delaware'],
  ['DC', 'District of Columbia'], ['FL', 'Florida'], ['GA', 'Georgia'], ['HI', 'Hawaii'],
  ['ID', 'Idaho'], ['IL', 'Illinois'], ['IN', 'Indiana'], ['IA', 'Iowa'],
  ['KS', 'Kansas'], ['KY', 'Kentucky'], ['LA', 'Louisiana'], ['ME', 'Maine'],
  ['MD', 'Maryland'], ['MA', 'Massachusetts'], ['MI', 'Michigan'], ['MN', 'Minnesota'],
  ['MS', 'Mississippi'], ['MO', 'Missouri'], ['MT', 'Montana'], ['NE', 'Nebraska'],
  ['NV', 'Nevada'], ['NH', 'New Hampshire'], ['NJ', 'New Jersey'], ['NM', 'New Mexico'],
  ['NY', 'New York'], ['NC', 'North Carolina'], ['ND', 'North Dakota'], ['OH', 'Ohio'],
  ['OK', 'Oklahoma'], ['OR', 'Oregon'], ['PA', 'Pennsylvania'], ['RI', 'Rhode Island'],
  ['SC', 'South Carolina'], ['SD', 'South Dakota'], ['TN', 'Tennessee'], ['TX', 'Texas'],
  ['UT', 'Utah'], ['VT', 'Vermont'], ['VA', 'Virginia'], ['WA', 'Washington'],
  ['WV', 'West Virginia'], ['WI', 'Wisconsin'], ['WY', 'Wyoming'],
];

const STATE_CODE_BY_NAME = new Map(US_STATES.map(([code, name]) => [name.toLowerCase(), code]));

export const ZIP_PATTERN = /^\d{5}(-\d{4})?$/;

export function isCompleteAddress({ street, city, state, zip }) {
  return Boolean(
    street.trim() &&
      city.trim() &&
      US_STATES.some(([code]) => code === state) &&
      ZIP_PATTERN.test(zip.trim())
  );
}

// "123 Main St, Units 4A, 4B, Beaverton, OR 97005"
export function composeAddress({ street, units, city, state, zip }) {
  const parts = [street.trim()];
  if (units && units.trim()) parts.push(units.trim());
  parts.push(city.trim(), `${state} ${zip.trim()}`);
  return parts.join(', ');
}

// Turns one Photon result into the form's fields. Returns null for results
// that can't fill a US street address.
export function parseSuggestion(feature) {
  const p = feature?.properties ?? {};
  if (p.countrycode !== 'US') return null;

  const road = p.street || (p.type === 'street' ? p.name : '');
  if (!road) return null;

  const street = p.housenumber ? `${p.housenumber} ${road}` : road;
  const city = p.city || p.town || p.village || p.locality || '';
  const state = STATE_CODE_BY_NAME.get(String(p.state ?? '').toLowerCase()) ?? '';
  const zip = p.postcode ?? '';

  const tail = [city, [state, zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return { street, city, state, zip, label: street, detail: tail };
}

export async function searchAddresses(query, signal) {
  const params = new URLSearchParams({
    q: query,
    limit: '10',
    lang: 'en',
    lat: String(SEARCH_BIAS.lat),
    lon: String(SEARCH_BIAS.lon),
  });
  params.append('layer', 'house');
  params.append('layer', 'street');

  const response = await fetch(`${PHOTON_URL}?${params}`, { signal });
  if (!response.ok) throw new Error('Address search failed');
  const data = await response.json();

  const seen = new Set();
  const suggestions = [];
  for (const feature of data.features ?? []) {
    const suggestion = parseSuggestion(feature);
    if (!suggestion) continue;
    const key = `${suggestion.label}|${suggestion.detail}`;
    if (seen.has(key)) continue;
    seen.add(key);
    suggestions.push(suggestion);
    if (suggestions.length === MAX_SUGGESTIONS) break;
  }
  return suggestions;
}
