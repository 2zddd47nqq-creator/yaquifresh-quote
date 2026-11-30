import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const DISCLAIMER =
  'Final pricing is confirmed before service based on unit size, condition and scope.';

const money = (n) => '$' + Math.round(Number(n) || 0).toLocaleString('en-US');
const pad = (n) => String(n).padStart(2, '0');
const oneLine = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
const orDash = (value) => oneLine(value) || '—';
const cell = (value) => oneLine(value).replace(/\|/g, '\\|');

function slugify(name) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');
  return slug || 'request';
}

function buildMarkdown(contact, quote, now) {
  const submitted = now
    .toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
    .replace(/ /g, ' ');

  const groups = Array.isArray(quote.groups) ? quote.groups : [];
  const totalUnits =
    Number(quote.totalUnits) ||
    groups.reduce((sum, group) => sum + (Number(group.quantity) || 1), 0);

  const lines = [
    `# Quote request: ${oneLine(contact.name)}`,
    '',
    `Submitted: ${submitted}`,
    '',
    '## Contact',
    `- **Name:** ${oneLine(contact.name)}`,
    `- **Email:** ${oneLine(contact.email)}`,
    `- **Phone:** ${orDash(contact.phone)}`,
    `- **Property:** ${oneLine(contact.address)}`,
    `- **Notes:** ${orDash(contact.notes)}`,
    '',
    '## Quote',
    `- **Total units:** ${totalUnits}`,
  ];

  for (const group of groups) {
    const quantity = Number(group.quantity) || 1;
    const sqft = Number(group.sqft);
    const lineItems = Array.isArray(group.lineItems) ? group.lineItems : [];

    lines.push('', `### ${oneLine(group.unitLabel)} ×${quantity}`);
    if (Number.isFinite(sqft) && sqft > 0) {
      lines.push(`- **Square footage (per unit):** ${sqft.toLocaleString('en-US')}`, '');
    }
    lines.push('| Item | Amount |', '|---|---|');
    for (const item of lineItems) {
      lines.push(`| ${cell(item.label)} | ${money(item.amount)} |`);
    }
    lines.push(`| **Subtotal** | **${money(group.subtotal)}** |`);
  }

  const from = quote.isStartingPrice ? 'From ' : '';
  lines.push('', `**Total: ${from}${money(quote.total)}**`);
  lines.push('', `_${DISCLAIMER}_`, '');

  return lines.join('\n');
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(raw || '{}'));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

// DEMO ONLY: this saves quote requests as Markdown files from the Vite dev
// server. It only works under `npm run dev`. A built or hosted site has no
// /api/quote-request endpoint. That is intended for the localhost demo.
function quoteRequestSave() {
  return {
    name: 'quote-request-save',
    configureServer(server) {
      const dir = path.join(server.config.root, 'quote-requests');

      server.middlewares.use('/api/quote-request', async (req, res) => {
        const send = (status, body) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(body));
        };

        if (req.method !== 'POST') {
          return send(405, { ok: false, error: 'Use POST.' });
        }

        let body;
        try {
          body = await readJsonBody(req);
        } catch {
          return send(400, { ok: false, error: 'Invalid JSON body.' });
        }

        const contact = body?.contact ?? {};
        const quote = body?.quote ?? {};
        const name = oneLine(contact.name);
        const email = oneLine(contact.email);
        const address = oneLine(contact.address);

        if (!name || !email || !address) {
          return send(400, {
            ok: false,
            error: 'Name, email and property address are required.',
          });
        }

        try {
          fs.mkdirSync(dir, { recursive: true });

          const now = new Date();
          const stamp =
            `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}` +
            `_${pad(now.getHours())}${pad(now.getMinutes())}`;
          const base = `${stamp}_${slugify(name)}`;

          let filename = `${base}.md`;
          for (let n = 2; fs.existsSync(path.join(dir, filename)); n += 1) {
            filename = `${base}-${n}.md`;
          }

          fs.writeFileSync(path.join(dir, filename), buildMarkdown(contact, quote, now));
          console.log(`Saved quote request → quote-requests/${filename}`);
          return send(200, { ok: true, file: filename });
        } catch (err) {
          console.error('Could not save quote request:', err);
          return send(500, { ok: false, error: 'Could not save the request.' });
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), quoteRequestSave()],
  server: { port: 5173, open: true },
});
