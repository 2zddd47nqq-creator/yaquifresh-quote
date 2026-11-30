// Single source of truth for pricing. Numbers come from the client's
// 2026-2027 rate sheet. Components must not hardcode prices.

export const SQFT_ENABLED = false;      // owner toggle: include square footage in the quote
export const SQFT_RATE = 0.15;          // PLACEHOLDER: $ per sq ft above the typical size. Client hasn't given a real rule yet.

// The typicalSqft values are PLACEHOLDERS too. They are not from the rate
// sheet and should be replaced once the client gives real sizes.
export const UNIT_TYPES = [
  { id: 'studio', label: 'Studio',         base: 210, baths: 1, typicalSqft: 500 },
  { id: '1b1b',   label: '1 bed / 1 bath', base: 245, baths: 1, typicalSqft: 700 },
  { id: '2b1b',   label: '2 bed / 1 bath', base: 285, baths: 1, typicalSqft: 900 },
  { id: '2b2b',   label: '2 bed / 2 bath', base: 315, baths: 2, typicalSqft: 1000 },
  { id: '3b2b',   label: '3 bed / 2 bath', base: 365, baths: 2, typicalSqft: 1250 },
  { id: '4b3b',   label: '4 bed / 3 bath', base: 425, baths: 3, typicalSqft: 1600 },
];

export const SERVICES = {
  heavyOven:     { label: 'Heavy oven cleaning',         price: 45 },
  heavyFridge:   { label: 'Heavy refrigerator cleaning', price: 45 },
  heavyBathroom: { label: 'Heavy bathroom cleaning',     price: 45 },  // per bathroom
  finalTouchUp:  { label: 'Final touch-up',              price: 135, isStartingPrice: true },
};

export const MAX_UNITS = 99;
