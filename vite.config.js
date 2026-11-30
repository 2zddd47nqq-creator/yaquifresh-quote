import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import nodemailer from 'nodemailer';
import { buildHtml, buildSubject, buildText, oneLine } from './server/quoteEmail.js';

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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// DEMO ONLY: this emails quote requests from the Vite dev server, so it only
// works under `npm run dev`. A built or hosted site has no /api/quote-request
// endpoint; when the site is hosted, move this into a serverless function and
// reuse server/quoteEmail.js.
//
// Settings come from .env.local (git-ignored; see .env.example):
//   GMAIL_USER          the Gmail account that sends (yaquiquote@gmail.com)
//   GMAIL_APP_PASSWORD  an app password for that account
//   QUOTE_TO            where requests go (defaults to GMAIL_USER)
function quoteRequestEmail(env) {
  const user = (env.GMAIL_USER || '').trim();
  const appPassword = (env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  const to = (env.QUOTE_TO || '').trim() || user;

  let transporter = null;
  const getTransporter = () => {
    transporter ??= nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass: appPassword },
    });
    return transporter;
  };

  return {
    name: 'quote-request-email',
    configureServer(server) {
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

        if (!name || !EMAIL_PATTERN.test(email) || !address) {
          return send(400, {
            ok: false,
            error: 'Name, a valid email and property address are required.',
          });
        }

        if (!user || !appPassword) {
          console.error(
            "Email isn't set up: add GMAIL_USER and GMAIL_APP_PASSWORD to .env.local, then restart npm run dev."
          );
          return send(500, { ok: false, error: 'Email is not set up.' });
        }

        try {
          const now = new Date();
          await getTransporter().sendMail({
            from: { name: 'YaquiQuote', address: user },
            to,
            replyTo: { name, address: email },
            subject: buildSubject(contact, quote),
            text: buildText(contact, quote, now),
            html: buildHtml(contact, quote, now),
          });
          console.log(`Sent quote request → ${to}`);
          return send(200, { ok: true });
        } catch (err) {
          console.error('Could not send quote request email:', err.message);
          return send(500, { ok: false, error: 'Could not send the request.' });
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), quoteRequestEmail(env)],
    server: { port: 5173, open: true },
  };
});
