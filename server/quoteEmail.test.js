import { describe, it, expect } from 'vitest';
import { buildHtml, buildSubject, buildText } from './quoteEmail.js';

const contact = {
  name: 'Jane Doe',
  email: 'jane@company.com',
  phone: '(503) 555-0142',
  address: '123 Main St, Units 4A-4E, Beaverton, OR 97005',
  notes: 'Unit 4B has pets.',
};

const quote = {
  groups: [
    {
      unitLabel: 'Studio',
      quantity: 3,
      sqft: null,
      lineItems: [
        { label: 'Studio ×3', amount: 630 },
        { label: 'Heavy oven ×2', amount: 90 },
      ],
      subtotal: 720,
    },
    {
      unitLabel: '2 bed / 2 bath',
      quantity: 2,
      sqft: 1100,
      lineItems: [{ label: '2 bed / 2 bath ×2', amount: 630 }],
      subtotal: 630,
    },
  ],
  totalUnits: 5,
  total: 1350,
  isStartingPrice: false,
};

const now = new Date(2026, 10, 29, 17, 30);

describe('buildSubject', () => {
  it('reads name / units / price', () => {
    expect(buildSubject(contact, quote)).toBe('Jane Doe / 5 Units / $1,350');
  });

  it('says "1 Unit" for a single unit and adds "From" for a starting price', () => {
    const single = {
      groups: [{ unitLabel: 'Studio', quantity: 1, lineItems: [], subtotal: 345 }],
      totalUnits: 1,
      total: 345,
      isStartingPrice: true,
    };
    expect(buildSubject(contact, single)).toBe('Jane Doe / 1 Unit / From $345');
  });

  it('keeps the subject on one line', () => {
    expect(buildSubject({ name: 'Jane\nDoe' }, quote)).toBe('Jane Doe / 5 Units / $1,350');
  });
});

describe('buildText', () => {
  it('lists the contact, each unit type in order, and the total', () => {
    const text = buildText(contact, quote, now);
    expect(text).toContain('Submitted: Nov 29, 2026, 5:30 PM');
    expect(text).toContain('Phone:    (503) 555-0142');
    expect(text.indexOf('Studio ×3')).toBeLessThan(text.indexOf('2 bed / 2 bath ×2'));
    expect(text).toContain('  Heavy oven ×2: $90');
    expect(text).toContain('  Square footage (per unit): 1,100');
    expect(text).toContain('  Subtotal: $720');
    expect(text).toContain('TOTAL: $1,350');
  });

  it('uses "—" for an empty phone and notes', () => {
    const text = buildText({ ...contact, phone: '', notes: '  ' }, quote, now);
    expect(text).toContain('Phone:    —');
    expect(text).toContain('Notes:    —');
  });
});

describe('buildHtml', () => {
  it('escapes customer-entered text', () => {
    const html = buildHtml(
      { ...contact, name: '<script>alert(1)</script>', notes: 'Fish & <b>chips</b>' },
      quote,
      now
    );
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('Fish &amp; &lt;b&gt;chips&lt;/b&gt;');
  });

  it('links the email and phone and shows the total', () => {
    const html = buildHtml(contact, quote, now);
    expect(html).toContain('href="mailto:jane@company.com"');
    expect(html).toContain('href="tel:5035550142"');
    expect(html).toContain('$1,350');
    expect(html).toContain('1,100 sq ft per unit');
  });
});
