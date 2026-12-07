// Builds the quote-request email Erasmo receives: subject, plain-text body
// and HTML body. Pure functions, no sending, so they can be tested and later
// reused by a hosted (serverless) version of the endpoint.

export const DISCLAIMER =
  'Final pricing is confirmed before service based on unit size, condition and scope.';

const NAVY = '#1B3249';
const TINT = '#E6F0FA';
const MUTED = '#5B6B7A';
const BORDER = '#DDE3EA';

export const money = (n) => {
  const amount = Number(n) || 0;
  return '$' + amount.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 });
};
export const oneLine = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
export const orDash = (value) => oneLine(value) || '—';

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function groupsOf(quote) {
  return Array.isArray(quote?.groups) ? quote.groups : [];
}

function totalUnitsOf(quote) {
  return (
    Number(quote?.totalUnits) ||
    groupsOf(quote).reduce((sum, group) => sum + (Number(group.quantity) || 1), 0)
  );
}

function priceOf(quote) {
  return `${quote?.isStartingPrice ? 'From ' : ''}${money(quote?.total)}`;
}

function formatSubmitted(now) {
  return now
    .toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
    .replace(/ /g, ' ');
}

function sqftOf(group) {
  const sqft = Number(group.sqft);
  return Number.isFinite(sqft) && sqft > 0 ? sqft : null;
}

// "Jane Doe / 5 Units / $1,395"
export function buildSubject(contact, quote) {
  const units = totalUnitsOf(quote);
  return `${oneLine(contact?.name)} / ${units} ${units === 1 ? 'Unit' : 'Units'} / ${priceOf(quote)}`;
}

export function buildText(contact, quote, now = new Date()) {
  const lines = [
    `Quote request: ${oneLine(contact.name)}`,
    `Submitted: ${formatSubmitted(now)}`,
    '',
    'CONTACT',
    `Name:     ${oneLine(contact.name)}`,
    `Email:    ${oneLine(contact.email)}`,
    `Phone:    ${orDash(contact.phone)}`,
    `Property: ${oneLine(contact.address)}`,
    `Notes:    ${orDash(contact.notes)}`,
    '',
    'QUOTE',
    `Total units: ${totalUnitsOf(quote)}`,
  ];

  for (const group of groupsOf(quote)) {
    const quantity = Number(group.quantity) || 1;
    lines.push('', `${oneLine(group.unitLabel)} ×${quantity}`);
    const sqft = sqftOf(group);
    if (sqft) lines.push(`  Square footage (per unit): ${sqft.toLocaleString('en-US')}`);
    for (const item of Array.isArray(group.lineItems) ? group.lineItems : []) {
      lines.push(`  ${oneLine(item.label)}: ${money(item.amount)}`);
    }
    lines.push(`  Subtotal: ${money(group.subtotal)}`);
  }

  lines.push(
    '',
    `TOTAL: ${priceOf(quote)}`,
    '',
    DISCLAIMER,
    '',
    '—',
    'Sent from the YaquiQuote site. Reply to this email to answer the customer.',
    ''
  );
  return lines.join('\n');
}

export function buildHtml(contact, quote, now = new Date()) {
  const e = escapeHtml;
  const email = oneLine(contact.email);
  const phone = oneLine(contact.phone);
  const telHref = phone.replace(/[^\d+]/g, '');

  const contactRow = (label, valueHtml) => `
      <tr>
        <td style="padding:6px 12px 6px 0;color:${MUTED};font-size:14px;white-space:nowrap;vertical-align:top;">${label}</td>
        <td style="padding:6px 0;font-size:15px;vertical-align:top;">${valueHtml}</td>
      </tr>`;

  const groupTables = groupsOf(quote)
    .map((group) => {
      const quantity = Number(group.quantity) || 1;
      const sqft = sqftOf(group);
      const items = (Array.isArray(group.lineItems) ? group.lineItems : [])
        .map(
          (item) => `
          <tr>
            <td style="padding:6px 12px;border-top:1px solid ${BORDER};font-size:15px;">${e(oneLine(item.label))}</td>
            <td style="padding:6px 12px;border-top:1px solid ${BORDER};font-size:15px;text-align:right;white-space:nowrap;">${money(item.amount)}</td>
          </tr>`
        )
        .join('');
      return `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:12px 0;border:1px solid ${BORDER};border-radius:8px;border-collapse:separate;">
        <tr>
          <td colspan="2" style="padding:10px 12px;background:${TINT};color:${NAVY};font-weight:700;font-size:15px;border-radius:8px 8px 0 0;">
            ${e(oneLine(group.unitLabel))} <span style="color:${MUTED};font-weight:500;">×${quantity}</span>
            ${sqft ? `<div style="color:${MUTED};font-weight:400;font-size:13px;">${sqft.toLocaleString('en-US')} sq ft per unit</div>` : ''}
          </td>
        </tr>${items}
        <tr>
          <td style="padding:8px 12px;border-top:1px solid ${BORDER};font-weight:700;color:${NAVY};">Subtotal</td>
          <td style="padding:8px 12px;border-top:1px solid ${BORDER};font-weight:700;color:${NAVY};text-align:right;white-space:nowrap;">${money(group.subtotal)}</td>
        </tr>
      </table>`;
    })
    .join('');

  return `<!doctype html>
<html>
<body style="margin:0;padding:0;background:#ffffff;">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#22303D;">
    <div style="color:${MUTED};font-size:13px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;">YaquiQuote request</div>
    <h1 style="margin:4px 0 2px;color:${NAVY};font-size:24px;">${e(oneLine(contact.name))}</h1>
    <div style="color:${MUTED};font-size:14px;">Submitted ${e(formatSubmitted(now))}</div>

    <h2 style="margin:24px 0 6px;color:${NAVY};font-size:17px;">Contact</h2>
    <table role="presentation" cellpadding="0" cellspacing="0">
      ${contactRow('Name', e(oneLine(contact.name)))}
      ${contactRow('Email', `<a href="mailto:${e(email)}" style="color:${NAVY};">${e(email)}</a>`)}
      ${contactRow('Phone', phone ? `<a href="tel:${e(telHref)}" style="color:${NAVY};">${e(phone)}</a>` : '—')}
      ${contactRow('Property', e(oneLine(contact.address)))}
      ${contactRow('Notes', e(orDash(contact.notes)))}
    </table>

    <h2 style="margin:24px 0 6px;color:${NAVY};font-size:17px;">Quote <span style="color:${MUTED};font-weight:500;font-size:14px;">· ${totalUnitsOf(quote)} ${totalUnitsOf(quote) === 1 ? 'unit' : 'units'}</span></h2>
    ${groupTables}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;">
      <tr>
        <td style="padding:12px;background:${NAVY};color:#ffffff;font-size:16px;font-weight:600;border-radius:8px 0 0 8px;">Total</td>
        <td style="padding:12px;background:${NAVY};color:#ffffff;font-size:22px;font-weight:700;text-align:right;white-space:nowrap;border-radius:0 8px 8px 0;">${e(priceOf(quote))}</td>
      </tr>
    </table>

    <p style="margin:12px 0 0;color:${MUTED};font-size:13px;">${DISCLAIMER}</p>
    <p style="margin:24px 0 0;padding-top:12px;border-top:1px solid ${BORDER};color:${MUTED};font-size:12px;">Sent from the YaquiQuote site. Reply to this email to answer the customer.</p>
  </div>
</body>
</html>`;
}
