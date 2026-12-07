import { useState } from 'react';
import { MAX_UNITS, UNIT_TYPES, SQFT_ENABLED } from '../config/pricing.js';
import { clampQuantity, formatMoney } from '../lib/quote.js';
import UnitServices, { countServices } from './UnitServices.jsx';

function QuantityStepper({ unit, quantity, onChange }) {
  // Holds the raw text while the user is typing, so the field can be
  // cleared and retyped. The clamped value shows again on blur.
  const [draft, setDraft] = useState(null);
  const inputId = `qty-${unit.id}`;

  function handleType(event) {
    const text = event.target.value;
    setDraft(text);
    if (text.trim() !== '' && Number.isFinite(Number(text))) {
      onChange(clampQuantity(text));
    }
  }

  function step(delta) {
    setDraft(null);
    onChange(clampQuantity(quantity + delta));
  }

  return (
    <div className="unit-quantity">
      <label className="unit-quantity-label" htmlFor={inputId}>
        Units
      </label>
      <div className="stepper stepper-small">
        <button
          type="button"
          aria-label={`Fewer ${unit.label} units`}
          disabled={quantity <= 1}
          onClick={() => step(-1)}
        >
          −
        </button>
        <input
          id={inputId}
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_UNITS}
          step={1}
          value={draft ?? quantity}
          onChange={handleType}
          onBlur={() => setDraft(null)}
        />
        <button
          type="button"
          aria-label={`More ${unit.label} units`}
          disabled={quantity >= MAX_UNITS}
          onClick={() => step(1)}
        >
          +
        </button>
      </div>
    </div>
  );
}

function UnitOptions({ unit, selection, open, onOpenChange, onUpdate }) {
  const panelId = `services-${unit.id}`;
  const count = countServices(selection);

  return (
    <>
      <div className="unit-bar">
        <button
          type="button"
          className="services-toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => onOpenChange(!open)}
        >
          <span>Additional services</span>
          {count > 0 && <span className="services-count">{count}</span>}
          <svg
            className={`chevron${open ? ' is-open' : ''}`}
            viewBox="0 0 12 12"
            width="12"
            height="12"
            aria-hidden="true"
          >
            <path
              d="M2.5 4.5 6 8l3.5-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <QuantityStepper
          unit={unit}
          quantity={selection.quantity}
          onChange={(quantity) => onUpdate(unit.id, { quantity })}
        />
      </div>
      {open && (
        <UnitServices id={panelId} unit={unit} selection={selection} onUpdate={onUpdate} />
      )}
    </>
  );
}

export default function UnitInfo({ selections, onToggle, onUpdate }) {
  // Unit ids whose services dropdown is open.
  const [openIds, setOpenIds] = useState(() => new Set());

  function setOpen(id, open) {
    setOpenIds((current) => {
      const next = new Set(current);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleUnit(id) {
    if (selections[id]) setOpen(id, false);
    onToggle(id);
  }

  return (
    <section className="card" aria-labelledby="unit-info-heading">
      <h2 id="unit-info-heading">Unit info</h2>
      <p className="card-hint">Select all that apply</p>

      <div className="unit-list">
        {UNIT_TYPES.map((unit) => {
          const selection = selections[unit.id];
          const selected = Boolean(selection);
          return (
            <div key={unit.id} className={`unit-card${selected ? ' is-selected' : ''}`}>
              <button
                type="button"
                className="unit-toggle"
                aria-pressed={selected}
                onClick={() => toggleUnit(unit.id)}
              >
                <span className="unit-check" aria-hidden="true">
                  {selected ? '✓' : ''}
                </span>
                <span className="unit-label">{unit.label}</span>
                <span className="unit-price">{SQFT_ENABLED ? 'Min. ' : ''}{formatMoney(unit.base)}</span>
              </button>
              {selected && (
                <UnitOptions
                  unit={unit}
                  selection={selection}
                  open={openIds.has(unit.id)}
                  onOpenChange={(open) => setOpen(unit.id, open)}
                  onUpdate={onUpdate}
                />
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
