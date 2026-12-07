import { expect, it } from 'vitest';
import { calculateQuote } from '../src/lib/quote.js';
import { buildSubject, buildText, buildHtml } from './quoteEmail.js';

it('preserves fractional-dollar prices and per-unit square footage in every email format', () => {
  const quote = calculateQuote([{ unitTypeId: '3b2b', quantity: 1, sqft: 1150 }]);
  quote.groups[0].sqft = 1150;
  const contact = { name: 'Preview', email: 'preview@example.com', address: 'Test property' };
  expect(buildSubject(contact, quote)).toContain('$402.50');
  expect(buildText(contact, quote)).toContain('Square footage (per unit): 1,150');
  expect(buildText(contact, quote)).toContain('TOTAL: $402.50');
  expect(buildHtml(contact, quote)).toContain('$402.50');
  expect(buildHtml(contact, quote)).toContain('1,150 sq ft per unit');
});
