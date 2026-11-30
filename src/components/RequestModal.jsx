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

// Mounted only while open, so every open starts with a fresh form.
export default function RequestModal({ quote, sqftByUnit, onClose }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState('idle'); // idle | sending | sent
  const [error, setError] = useState('');
  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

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
    if (status === 'sending') return;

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
    }
  }

  const recap =
    quote.groups.map((group) => `${group.quantity} × ${group.unitLabel}`).join(', ') +
    ' · Estimate ' +
    `${quote.isStartingPrice ? 'from ' : ''}${formatMoney(quote.total)}`;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-head">
          <h2 id="modal-title">Request your quote</h2>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        {status === 'sent' ? (
          <div className="modal-success">
            <p className="success-title">✓ Request sent</p>
            <p>Erasmo will confirm your quote by phone or email.</p>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <p className="modal-recap">{recap}</p>

            <label className="field">
              <span>Name</span>
              <input
                ref={nameRef}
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
                  value={form.city}
                  onChange={update('city')}
                />
              </label>

              <label className="field">
                <span>State</span>
                <select
                  className="text-input"
                  autoComplete="address-level1"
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
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending…' : 'Send request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
