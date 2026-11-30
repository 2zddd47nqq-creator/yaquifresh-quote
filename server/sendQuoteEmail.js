import { LogLevel, WorkerMailer } from 'worker-mailer';
import { buildHtml, buildSubject, buildText } from './quoteEmail.js';

export function sendQuoteEmail(settings, contact, quote) {
  const now = new Date();
  return WorkerMailer.send(
    {
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      startTls: false,
      authType: 'login',
      credentials: { username: settings.user, password: settings.password },
      socketTimeoutMs: 15_000,
      responseTimeoutMs: 15_000,
      // SMTP logs can contain customer data and authentication details.
      logLevel: LogLevel.NONE,
    },
    {
      from: { name: 'YaquiQuote', email: settings.user },
      to: settings.to,
      reply: { email: contact.email },
      subject: buildSubject(contact, quote),
      text: buildText(contact, quote, now),
      html: buildHtml(contact, quote, now),
    },
  );
}
