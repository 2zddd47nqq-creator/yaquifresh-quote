import { describe, it, expect } from 'vitest';
import { calculateQuote as priceQuote, calculateUnitLine as priceUnit, serviceLimit, findUnit, formatMoney, validSqft } from './quote.js';

const SQFT_ON = { sqftEnabled: true, sqftRate: 0.35 };
const SQFT_OFF = { sqftEnabled: false, sqftRate: 0.15 };
// Retain regression coverage for original base prices and extras independently.
const calculateQuote = (selections, overrides = SQFT_OFF) => priceQuote(selections, overrides);
const calculateUnitLine = (selection, overrides = SQFT_OFF) => priceUnit(selection, overrides);

// Service values are counts: how many of the selected units need the service
// (heavy bathroom: how many bathrooms).
describe('calculateUnitLine (one unit type)', () => {
  it('returns nothing when no unit is selected', () => {
    const quote = calculateUnitLine({ unitTypeId: null, quantity: 1 });
    expect(quote.total).toBe(0);
    expect(quote.lineItems).toEqual([]);
  });

  it('prices a single studio at $210', () => {
    const quote = calculateUnitLine({ unitTypeId: 'studio', quantity: 1 });
    expect(quote.total).toBe(210);
    expect(quote.isStartingPrice).toBe(false);
  });

  it('prices 2 bed / 2 bath with oven and 2 heavy bathrooms at $485', () => {
    const quote = calculateUnitLine({
      unitTypeId: '2b2b',
      quantity: 1,
      heavyOven: 1,
      heavyBathrooms: 2,
    });
    expect(quote.total).toBe(485);
    expect(quote.lineItems.map((item) => item.label)).toEqual([
      '2 bed / 2 bath',
      'Heavy oven',
      'Heavy bathroom ×2',
    ]);
  });

  it('prices 4 × 3 bed / 2 bath with fridge and final touch-up on all 4', () => {
    const quote = calculateUnitLine({
      unitTypeId: '3b2b',
      quantity: 4,
      heavyFridge: 4,
      finalTouchUp: 4,
    });
    expect(quote.total).toBe(2330);
    expect(quote.isStartingPrice).toBe(true);
  });

  it('charges a service only for the units that need it', () => {
    const quote = calculateUnitLine({ unitTypeId: '3b2b', quantity: 4, heavyFridge: 1 });
    expect(quote.lineItems).toEqual([
      { label: '3 bed / 2 bath ×4', amount: 1610 },
      { label: 'Heavy fridge', amount: 45 },
    ]);
    expect(quote.total).toBe(1655);
  });

  it('clamps heavy bathrooms to the unit bath count', () => {
    const quote = calculateUnitLine({ unitTypeId: '1b1b', quantity: 1, heavyBathrooms: 3 });
    expect(quote.total).toBe(290);
  });

  it('allows heavy bathrooms up to baths × quantity', () => {
    const quote = calculateUnitLine({ unitTypeId: '2b2b', quantity: 2, heavyBathrooms: 9 });
    expect(quote.total).toBe(700 + 4 * 45);
  });

  it('clamps unit services to the quantity', () => {
    const quote = calculateUnitLine({ unitTypeId: 'studio', quantity: 2, heavyOven: 5 });
    expect(quote.total).toBe(420 + 90);
  });

  it('prices 2 × 4 bed / 3 bath with all services and all 6 bathrooms', () => {
    const quote = calculateUnitLine({
      unitTypeId: '4b3b',
      quantity: 2,
      heavyOven: 2,
      heavyFridge: 2,
      heavyBathrooms: 6,
      finalTouchUp: 2,
    });
    expect(quote.total).toBe(1570);
    expect(quote.isStartingPrice).toBe(true);
  });

  it('uses the whole-unit square footage rate when it exceeds the minimum', () => {
    const quote = calculateUnitLine({ unitTypeId: '1b1b', quantity: 1, sqft: 900 }, SQFT_ON);
    expect(quote.total).toBe(315);
    expect(quote.lineItems[0]).toEqual({ label: '900 sq ft × $0.35/sq ft', amount: 315 });
  });

  it('adds no surcharge below the typical size when sq ft is on', () => {
    const quote = calculateUnitLine({ unitTypeId: '1b1b', quantity: 1, sqft: 600 }, SQFT_ON);
    expect(quote.total).toBe(245);
  });

  it('ignores sq ft when sq ft is off', () => {
    const quote = calculateUnitLine({ unitTypeId: '1b1b', quantity: 1, sqft: 900 }, SQFT_OFF);
    expect(quote.total).toBe(245);
  });
});

describe('fixed unit prices and the unused square-foot engine', () => {
  it.each([['studio', 210], ['1b1b', 245], ['2b1b', 315], ['2b2b', 350], ['3b2b', 402.5], ['4b3b', 425]])('prices default %s at %s', (unitTypeId, expected) => {
    expect(priceUnit({ unitTypeId }).total).toBe(expected);
  });
  it('preserves the floor for undersized units', () => {
    expect(priceUnit({ unitTypeId: '3b2b', sqft: 500 }, SQFT_ON).total).toBe(402.5);
  });
  it('prices actual four-bedroom size and leaves missing size as a starting minimum', () => {
    expect(priceUnit({ unitTypeId: '4b3b', sqft: 1600 }, SQFT_ON).total).toBe(560);
    expect(priceUnit({ unitTypeId: '4b3b' }, SQFT_ON)).toMatchObject({ total: 425, isStartingPrice: true });
  });
  it('applies per-unit size before multiplying quantities and adding counted extras', () => {
    expect(priceQuote([{ unitTypeId: '3b2b', quantity: 3, sqft: 1150, heavyOven: 1 }]).total).toBe(1252.5);
  });
  it('rounds currency to cents without losing fractional-dollar totals', () => {
    expect(priceQuote([{ unitTypeId: '2b2b', quantity: 3, sqft: 1001 }], SQFT_ON).total).toBe(1051.05);
    expect(formatMoney(402.5)).toBe('$402.50');
    expect(formatMoney(0.35)).toBe('$0.35');
  });
  it.each(['', 0, -50, Infinity, 'invalid', 700.5, 1000001])('rejects invalid square footage %s for confirmation', value => {
    expect(validSqft(value)).toBe(false);
  });
});

describe('serviceLimit', () => {
  it('limits unit services to the quantity and bathrooms to baths × quantity', () => {
    const unit = findUnit('4b3b');
    expect(serviceLimit(unit, 2, 'heavyOven')).toBe(2);
    expect(serviceLimit(unit, 2, 'heavyBathrooms')).toBe(6);
  });
});

describe('calculateQuote (several unit types)', () => {
  it('returns nothing when no unit types are selected', () => {
    const quote = calculateQuote([]);
    expect(quote.groups).toEqual([]);
    expect(quote.total).toBe(0);
    expect(quote.totalUnits).toBe(0);
    expect(quote.isStartingPrice).toBe(false);
  });

  it('adds up 3 studios and 2 of the 2 bed / 2 bath', () => {
    const quote = calculateQuote([
      { unitTypeId: 'studio', quantity: 3 },
      { unitTypeId: '2b2b', quantity: 2 },
    ]);
    expect(quote.groups.map((group) => group.subtotal)).toEqual([630, 700]);
    expect(quote.total).toBe(1330);
    expect(quote.totalUnits).toBe(5);
  });

  it('applies services only to their own unit type', () => {
    const quote = calculateQuote([
      { unitTypeId: 'studio', quantity: 3, heavyOven: 3 },
      { unitTypeId: '2b2b', quantity: 2 },
    ]);
    const [studio, twoBed] = quote.groups;
    expect(studio.subtotal).toBe(765);
    expect(twoBed.lineItems).toEqual([{ label: '2 bed / 2 bath ×2', amount: 700 }]);
    expect(quote.total).toBe(1465);
  });

  it('clamps heavy bathrooms to each unit type’s bath count', () => {
    const quote = calculateQuote([
      { unitTypeId: '1b1b', quantity: 1, heavyBathrooms: 3 },
      { unitTypeId: '4b3b', quantity: 1, heavyBathrooms: 3 },
    ]);
    expect(quote.groups[0].subtotal).toBe(245 + 45);
    expect(quote.groups[1].subtotal).toBe(425 + 135);
  });

  it('marks the whole quote as a starting price when any type has a final touch-up', () => {
    const quote = calculateQuote([
      { unitTypeId: 'studio', quantity: 1 },
      { unitTypeId: '3b2b', quantity: 1, finalTouchUp: 1 },
    ]);
    expect(quote.groups[0].isStartingPrice).toBe(false);
    expect(quote.groups[1].isStartingPrice).toBe(true);
    expect(quote.isStartingPrice).toBe(true);
    expect(quote.total).toBe(210 + 402.5 + 135);
  });

  it('lists unit types in card order and skips unknown ones', () => {
    const quote = calculateQuote([
      { unitTypeId: '4b3b', quantity: 1 },
      { unitTypeId: 'castle', quantity: 1 },
      { unitTypeId: 'studio', quantity: 1 },
      { unitTypeId: '2b1b', quantity: 1 },
    ]);
    expect(quote.groups.map((group) => group.unitTypeId)).toEqual(['studio', '2b1b', '4b3b']);
    expect(quote.groups[0].unitLabel).toBe('Studio');
  });
});
