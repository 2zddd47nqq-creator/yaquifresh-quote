import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('worker-mailer', () => ({
  LogLevel: { NONE: 4 },
  WorkerMailer: { send: vi.fn() },
}));

import { WorkerMailer } from 'worker-mailer';
import worker from './index.js';

const env = {
  GMAIL_USER: 'sender@gmail.com',
  GMAIL_APP_PASSWORD: 'abcd efgh ijkl mnop',
  QUOTE_TO: 'first@example.com, second@example.com',
  ASSETS: { fetch: vi.fn() },
};
const payload = {
  contact: { name: 'Jane Doe', email: 'jane@example.com', address: '123 Main St' },
  quote: {
    total: 210, totalUnits: 1, isStartingPrice: false,
    groups: [{ unitLabel: 'Studio', quantity: 1, sqft: null, subtotal: 210,
      lineItems: [{ label: 'Studio', amount: 210 }] }],
  },
};
function post(body = payload, headers = {}) {
  return new Request('https://quote.example.com/api/quote-request', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  WorkerMailer.send.mockResolvedValue(undefined);
});

describe('Worker quote API', () => {
  it('sends the unchanged templates over Gmail TLS with all recipients and customer Reply-To', async () => {
    const response = await worker.fetch(post(), env);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(WorkerMailer.send).toHaveBeenCalledWith(
      expect.objectContaining({ host: 'smtp.gmail.com', port: 465, secure: true,
        credentials: { username: env.GMAIL_USER, password: 'abcdefghijklmnop' } }),
      expect.objectContaining({ from: { name: 'YaquiQuote', email: env.GMAIL_USER },
        to: ['first@example.com', 'second@example.com'], reply: { email: 'jane@example.com' },
        subject: 'Jane Doe / 1 Unit / $210', text: expect.stringContaining('TOTAL: $210'),
        html: expect.stringContaining('Jane Doe') }),
    );
  });

  it('falls back to the sending account when QUOTE_TO is empty', async () => {
    await worker.fetch(post(), { ...env, QUOTE_TO: '' });
    expect(WorkerMailer.send.mock.calls[0][1].to).toEqual([env.GMAIL_USER]);
  });

  it('waits for SMTP acceptance before returning success', async () => {
    let accept;
    WorkerMailer.send.mockReturnValue(new Promise(resolve => { accept = resolve; }));
    let completed = false;
    const response = worker.fetch(post(), env).then(result => { completed = true; return result; });
    await vi.waitFor(() => expect(WorkerMailer.send).toHaveBeenCalledOnce());
    expect(completed).toBe(false);
    accept();
    expect((await response).status).toBe(200);
  });

  it('returns a safe error if SMTP fails', async () => {
    WorkerMailer.send.mockRejectedValue(new Error('private SMTP details'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const response = await worker.fetch(post(), env);
      expect(response.status).toBe(500);
      expect(await response.text()).not.toContain('private SMTP details');
      expect(log).toHaveBeenCalledWith('Could not send quote request email.');
    } finally { log.mockRestore(); }
  });

  it.each([
    null,
    { ...payload, contact: { ...payload.contact, email: 'bad\r\nBcc: victim@example.com' } },
    { ...payload, contact: { ...payload.contact, address: '' } },
    { ...payload, quote: { ...payload.quote, groups: [null] } },
    { ...payload, quote: { ...payload.quote, groups: [{ ...payload.quote.groups[0], lineItems: [null] }] } },
    { ...payload, quote: { ...payload.quote, total: -1 } },
  ])('rejects invalid customer/quote data without sending %#', async body => {
    expect((await worker.fetch(post(body), env)).status).toBe(400);
    expect(WorkerMailer.send).not.toHaveBeenCalled();
  });

  it('rejects malformed JSON', async () => {
    const request = new Request('https://quote.example.com/api/quote-request', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{',
    });
    expect((await worker.fetch(request, env)).status).toBe(400);
  });

  it('rejects oversized streamed bodies without a Content-Length header', async () => {
    expect((await worker.fetch(post({ notes: 'a'.repeat(1_000_001) }), env)).status).toBe(413);
    expect(WorkerMailer.send).not.toHaveBeenCalled();
  });

  it('rejects cross-origin posts and non-JSON forms', async () => {
    expect((await worker.fetch(post(payload, { Origin: 'https://other.example' }), env)).status).toBe(403);
    expect((await worker.fetch(post(payload, { 'Content-Type': 'text/plain' }), env)).status).toBe(415);
    expect(WorkerMailer.send).not.toHaveBeenCalled();
  });

  it.each([{ GMAIL_APP_PASSWORD: '' }, { GMAIL_USER: '' }, { QUOTE_TO: 'bad-address' }])(
    'reports missing or invalid email settings %#', async settings => {
      expect((await worker.fetch(post(), { ...env, ...settings })).status).toBe(500);
      expect(WorkerMailer.send).not.toHaveBeenCalled();
    },
  );

  it('returns 405 with Allow for GET requests', async () => {
    const response = await worker.fetch(new Request('https://quote.example.com/api/quote-request'), env);
    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toBe('POST');
  });

  it.each(['/api', '/api/missing', '/api/quote-request/extra', '/api/admin/quotes', '/admin', '/admin/quotes'])(
    'does not serve the SPA for reserved route %s', async path => {
      const response = await worker.fetch(new Request(`https://quote.example.com${path}`), env);
      expect(response.status).toBe(404);
      expect(env.ASSETS.fetch).not.toHaveBeenCalled();
    },
  );

  it('delegates non-API routes to the static assets binding', async () => {
    env.ASSETS.fetch.mockResolvedValue(new Response('app'));
    expect(await (await worker.fetch(new Request('https://quote.example.com/quote'), env)).text()).toBe('app');
  });
});
