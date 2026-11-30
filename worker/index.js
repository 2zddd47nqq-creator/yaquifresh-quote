import { handleQuoteRequest, json } from './quoteRequest.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/quote-request') return handleQuoteRequest(request, env);

    // Reserve admin URLs until the page and Access protection are implemented.
    if (pathname === '/api' || pathname.startsWith('/api/') ||
        pathname === '/admin' || pathname.startsWith('/admin/')) {
      return json(404, { ok: false, error: 'Not found.' });
    }

    return env.ASSETS.fetch(request);
  },
};
