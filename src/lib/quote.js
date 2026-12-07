import {
  SQFT_ENABLED,
  SQFT_RATE,
  UNIT_TYPES,
  SERVICES,
  MAX_UNITS,
} from '../config/pricing.js';

export function formatMoney(amount) {
  return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 });
}

export function validSqft(value) {
  const size = Number(value);
  return Number.isSafeInteger(size) && size > 0 && size <= 1000000;
}

export function findUnit(unitTypeId) {
  return UNIT_TYPES.find((unit) => unit.id === unitTypeId) ?? null;
}

// Integer from 1 to MAX_UNITS. Non-integers are rounded.
export function clampQuantity(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_UNITS, Math.max(1, n));
}

export function clampCount(value, max) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 0;
  return Math.min(max, Math.max(0, n));
}

// Most units of one type a service can apply to. Heavy bathroom counts
// bathrooms, so its limit is the type's bath count times the quantity.
export function serviceLimit(unit, quantity, service) {
  if (!unit) return 0;
  const qty = clampQuantity(quantity ?? 1);
  return service === 'heavyBathrooms' ? unit.baths * qty : qty;
}

// Price for one unit type. Every amount is for the whole group of units:
// `quantity` units at the base price, plus each service for the number of
// units (or bathrooms) that need it. Service counts are clamped to
// serviceLimit(). The optional second argument overrides the sq ft settings
// from the config (used by the tests).
export function calculateUnitLine(selection = {}, overrides = {}) {
  const { unitTypeId, quantity, sqft } = selection;

  const sqftEnabled = overrides.sqftEnabled ?? SQFT_ENABLED;
  const sqftRate = overrides.sqftRate ?? SQFT_RATE;

  const qty = clampQuantity(quantity ?? 1);
  const unit = findUnit(unitTypeId);

  if (!unit) {
    return { lineItems: [], quantity: qty, total: 0, isStartingPrice: false };
  }

  const count = (service) => clampCount(selection[service] ?? 0, serviceLimit(unit, qty, service));
  const times = (n) => (n > 1 ? ` ×${n}` : '');

  const size = validSqft(sqft) ? Number(sqft) : unit.typicalSqft;
  const unitCents = Math.max(unit.base * 100, sqftEnabled && size ? Math.round(size * sqftRate * 100) : 0);
  const label = sqftEnabled
    ? `${size ? `${size.toLocaleString('en-US')} sq ft × ${formatMoney(sqftRate)}/sq ft` : 'Enter square footage'}${unitCents === unit.base * 100 ? ` (${formatMoney(unit.base)} minimum)` : ''}${times(qty)}`
    : `${unit.label}${times(qty)}`;
  const lineItems = [{ label, amount: unitCents * qty / 100 }];

  const services = [
    ['heavyOven', 'Heavy oven', SERVICES.heavyOven.price],
    ['heavyFridge', 'Heavy fridge', SERVICES.heavyFridge.price],
    ['heavyBathrooms', 'Heavy bathroom', SERVICES.heavyBathroom.price],
    ['finalTouchUp', 'Final touch-up (from)', SERVICES.finalTouchUp.price],
  ];
  for (const [service, label, price] of services) {
    const n = count(service);
    if (n > 0) lineItems.push({ label: `${label}${times(n)}`, amount: price * n });
  }

  const total = lineItems.reduce((sum, item) => sum + Math.round(item.amount * 100), 0) / 100;

  return { lineItems, quantity: qty, total, isStartingPrice: count('finalTouchUp') > 0 || (sqftEnabled && !size) };
}

// Price for a whole quote that can mix unit types. `selections` is an array
// of per-type selections, each shaped like calculateUnitLine's input
// ({ unitTypeId, quantity, heavyOven, heavyFridge, heavyBathrooms,
// finalTouchUp, sqft }, where each service is a count). Each type keeps its
// own quantity and services. Groups come out in the same
// order as UNIT_TYPES, whatever order they were selected in.
export function calculateQuote(selections = [], overrides = {}) {
  const order = (id) => UNIT_TYPES.findIndex((unit) => unit.id === id);

  const groups = selections
    .filter((selection) => findUnit(selection?.unitTypeId))
    .sort((a, b) => order(a.unitTypeId) - order(b.unitTypeId))
    .map((selection) => {
      const line = calculateUnitLine(selection, overrides);
      return {
        unitTypeId: selection.unitTypeId,
        unitLabel: findUnit(selection.unitTypeId).label,
        quantity: line.quantity,
        lineItems: line.lineItems,
        subtotal: line.total,
        isStartingPrice: line.isStartingPrice,
      };
    });

  return {
    groups,
    totalUnits: groups.reduce((sum, group) => sum + group.quantity, 0),
    total: groups.reduce((sum, group) => sum + Math.round(group.subtotal * 100), 0) / 100,
    isStartingPrice: groups.some((group) => group.isStartingPrice),
  };
}
