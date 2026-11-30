import { oneLine } from '../server/quoteEmail.js';
import { sendQuoteEmail } from '../server/sendQuoteEmail.js';

const EMAIL_PATTERN = /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]+$/;
const MAX_BODY_BYTES = 1_000_000;
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isAmount = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;

export function json(status, body, headers = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

async function readBody(request) {
  if (Number(request.headers.get('Content-Length')) > MAX_BODY_BYTES) {
    throw new RangeError('Body too large');
  }
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError('Missing body');
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new RangeError('Body too large');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(await new Blob(chunks).text());
}

function validQuote(quote) {
  return isObject(quote) && isAmount(quote.total) &&
    Number.isInteger(quote.totalUnits) && quote.totalUnits > 0 &&
    typeof quote.isStartingPrice === 'boolean' &&
    Array.isArray(quote.groups) && quote.groups.length > 0 &&
    quote.groups.every((group) => isObject(group) &&
      typeof group.unitLabel === 'string' && group.unitLabel.trim() &&
      Number.isInteger(group.quantity) && group.quantity > 0 &&
      (group.sqft == null || isAmount(group.sqft)) && isAmount(group.subtotal) &&
      Array.isArray(group.lineItems) && group.lineItems.every((item) =>
        isObject(item) && typeof item.label === 'string' && isAmount(item.amount)));
}

export async function handleQuoteRequest(request, env) {
  if (request.method !== 'POST') {
    return json(405, { ok: false, error: 'Use POST.' }, { Allow: 'POST' });
  }
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) {
    return json(403, { ok: false, error: 'Origin not allowed.' });
  }
  if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return json(415, { ok: false, error: 'Use application/json.' });
  }

  let body;
  try {
    body = await readBody(request);
  } catch (error) {
    return error instanceof RangeError
      ? json(413, { ok: false, error: 'Request too large.' })
      : json(400, { ok: false, error: 'Invalid JSON body.' });
  }
  const input = body?.contact;
  if (!isObject(input) || ['name', 'email', 'address'].some((key) => typeof input[key] !== 'string')) {
    return json(400, { ok: false, error: 'Name, a valid email and property address are required.' });
  }
  const contact = Object.fromEntries(
    ['name', 'email', 'address', 'phone', 'notes'].map((key) => [key, oneLine(input[key])]),
  );
  if (!contact.name || !EMAIL_PATTERN.test(contact.email) || !contact.address) {
    return json(400, { ok: false, error: 'Name, a valid email and property address are required.' });
  }
  if (!validQuote(body.quote)) return json(400, { ok: false, error: 'Invalid quote.' });

  const user = (env.GMAIL_USER || '').trim();
  const password = (env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const to = ((env.QUOTE_TO || '').trim() || user).split(',').map((email) => email.trim()).filter(Boolean);
  if (!EMAIL_PATTERN.test(user) || !password || !to.length || to.some((email) => !EMAIL_PATTERN.test(email))) {
    return json(500, { ok: false, error: 'Email is not set up.' });
  }

  try {
    // Await delivery before reporting success. Future D1 persistence belongs
    // in a separate service here; no database is required for email delivery.
    await sendQuoteEmail({ user, password, to }, contact, body.quote);
    return json(200, { ok: true });
  } catch {
    console.error('Could not send quote request email.');
    return json(500, { ok: false, error: 'Could not send the request.' });
  }
}
