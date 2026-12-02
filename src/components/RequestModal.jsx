import { useEffect, useRef, useState } from 'react';
import { formatMoney } from '../lib/quote.js';
import { US_STATES, composeAddress, isCompleteAddress } from '../lib/address.js';
import AddressAutocomplete from './AddressAutocomplete.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  street: '',
  units: '',
  city: '',
  state: '',
  zip: '',
  notes: '',
};

// Stays mounted while editing the quote so customer details are retained.
export default function RequestModal({ quote, sqftByUnit, onClose, active, onBusy, onSubmittedChange }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState('idle'); // idle | sending | sent
  const [error, setError] = useState('');
  const nameRef = useRef(null);
  const successRef = useRef(null);
  useEffect(() => { onSubmittedChange(status === 'sent'); }, [status, onSubmittedChange]);
  useEffect(() => {
    if (status === 'sent' && active) {
      successRef.current?.focus({ preventScroll: true });
      successRef.current?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }, [status, active]);

  useEffect(() => {
    if (active) nameRef.current?.focus({ preventScroll: true });
  }, [active]);
  useEffect(() => { setStatus('idle'); setError(''); }, [quote]);

  function setFields(fields) {
    setForm((current) => ({ ...current, ...fields }));
    setError('');
  }

  function update(field) {
    return (event) => setFields({ [field]: event.target.value });
  }

  function fillAddress({ street, city, state, zip }) {
    setFields({ street, city, state, zip });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (status === 'sending' || quote.groups.length === 0) return;

    const contact = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      address: isCompleteAddress(form) ? composeAddress(form) : '',
      notes: form.notes.trim(),
    };

    if (!contact.name || !EMAIL_PATTERN.test(contact.email) || !contact.address) {
      setError('Enter your name, a valid email and the full property address.');
      return;
    }

    setStatus('sending');
    onBusy(true);
    setError('');
    try {
      const response = await fetch('/api/quote-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact,
          quote: {
            groups: quote.groups.map((group) => ({
              unitLabel: group.unitLabel,
              quantity: group.quantity,
              sqft: sqftByUnit[group.unitTypeId] ?? null,
              lineItems: group.lineItems,
              subtotal: group.subtotal,
            })),
            totalUnits: quote.totalUnits,
            total: quote.total,
            isStartingPrice: quote.isStartingPrice,
          },
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok) throw new Error('Request failed');
      setStatus('sent');
    } catch {
      setStatus('idle');
      setError("Couldn't send your request. Try again.");
    } finally {
      onBusy(false);
    }
  }

  const recap =
    quote.groups.map((group) => `${group.quantity} × ${group.unitLabel}`).join(', ') +
    ' · Estimate ' +
    `${quote.isStartingPrice ? 'from ' : ''}${formatMoney(quote.total)}`;

  return (
    <section className="inline-contact card" aria-labelledby={status === 'sent' ? 'success-title' : 'modal-title'}>
      <div className="contact-form-inner">
        <div className="modal-head" hidden={status === 'sent'}>
          <h2 id="modal-title">Let’s take care of the details.</h2>
        </div>

        {status === 'sent' ? (
          <div className="modal-success" role="status" ref={successRef} tabIndex={-1}>
            <span className="success-seal" aria-hidden="true">✓</span>
            <p className="eyebrow">You’re all set</p>
            <h2 className="success-title" id="success-title">✓ Request sent</h2>
            <p>Thank you. YaquiFresh will contact you to discuss your property and confirm final pricing. Your request is not a confirmed booking.</p>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <p className="field-hint">Share your contact and property details. We’ll follow up with you. Name, email, and the full property address are required.</p>
            <fieldset disabled={status === 'sending'}>
            <p className="modal-recap">{recap}</p>

            <label className="field">
              <span>Name</span>
              <input
                ref={nameRef}
                required
                className="text-input"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={update('name')}
              />
            </label>

            <label className="field">
              <span>Email</span>
              <input
                className="text-input"
                type="email"
                required
                autoComplete="email"
                placeholder="name@company.com"
                value={form.email}
                onChange={update('email')}
              />
            </label>

            <label className="field">
              <span>
                Phone <em>(optional)</em>
              </span>
              <input
                className="text-input"
                type="tel"
                autoComplete="tel"
                placeholder="(503) 555-0142"
                value={form.phone}
                onChange={update('phone')}
              />
            </label>

            <div className="field">
              <label htmlFor="request-street">Street address</label>
              <AddressAutocomplete
                id="request-street"
                value={form.street}
                onChange={(street) => setFields({ street })}
                onPick={fillAddress}
              />
            </div>

            <label className="field">
              <span>
                Unit numbers <em>(optional)</em>
              </span>
              <input
                className="text-input"
                type="text"
                placeholder="Units 4A, 4B, 4C"
                value={form.units}
                onChange={update('units')}
              />
            </label>

            <div className="field-row">
              <label className="field">
                <span>City</span>
                <input
                  className="text-input"
                  type="text"
                  autoComplete="address-level2"
                  required
                  value={form.city}
                  onChange={update('city')}
                />
              </label>

              <label className="field">
                <span>State</span>
                <select
                  className="text-input"
                  aria-label="State"
                  autoComplete="address-level1"
                  required
                  value={form.state}
                  onChange={update('state')}
                >
                  <option value="">Select</option>
                  {US_STATES.map(([code]) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>Zip</span>
                <input
                  className="text-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  required
                  maxLength={10}
                  value={form.zip}
                  onChange={update('zip')}
                />
              </label>
            </div>

            <label className="field">
              <span>
                Notes <em>(optional)</em>
              </span>
              <textarea
                className="text-input"
                rows={3}
                placeholder="Anything we should know about the unit"
                value={form.notes}
                onChange={update('notes')}
              />
            </label>

            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}

            <div className="modal-actions">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Back to Quote
              </button>
              <button type="submit" className="btn btn-primary" disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending…' : 'Submit Quote Request ↗'}
              </button>
            </div>
            </fieldset>
          </form>
        )}
      </div>
    </section>
  );
}
