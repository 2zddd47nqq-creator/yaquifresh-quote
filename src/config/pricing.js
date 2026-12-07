// Single source of truth for pricing. Numbers come from the client's
// 2026-2027 rate sheet. Components must not hardcode prices.

export const SQFT_ENABLED = false;     // size is not collected; YaquiFresh confirms it on site
export const SQFT_RATE = 0.35;

// Unit prices are fixed. Square footage is not collected (SQFT_ENABLED is false);
// typicalSqft and SQFT_RATE are kept only for the switched-off size engine.
export const UNIT_TYPES = [
  { id: 'studio', label: 'Studio',         base: 210, baths: 1, typicalSqft: 500 },
  { id: '1b1b',   label: '1 bed / 1 bath', base: 245, baths: 1, typicalSqft: 700 },
  { id: '2b1b',   label: '2 bed / 1 bath', base: 315, baths: 1, typicalSqft: 900 },
  { id: '2b2b',   label: '2 bed / 2 bath', base: 350, baths: 2, typicalSqft: 1000 },
  { id: '3b2b',   label: '3 bed / 2 bath', base: 402.5, baths: 2, typicalSqft: 1150 },
  { id: '4b3b',   label: '4 bed / 3 bath', base: 425, baths: 3, typicalSqft: null },
];

export const SERVICES = {
  heavyOven:     { label: 'Heavy oven cleaning',         price: 45 },
  heavyFridge:   { label: 'Heavy refrigerator cleaning', price: 45 },
  heavyBathroom: { label: 'Heavy bathroom cleaning',     price: 45 },  // per bathroom
  finalTouchUp:  { label: 'Final touch-up',              price: 135, isStartingPrice: true },
};

export const MAX_UNITS = 99;
