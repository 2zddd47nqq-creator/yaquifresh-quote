import { SQFT_RATE } from '../config/pricing.js';
import { findUnit, formatMoney } from '../lib/quote.js';

// Rendered only when SQFT_ENABLED is true (see App.jsx).
export default function SquareFootage({ selections, groups, onUpdate }) {
  return (
    <section className="card" aria-labelledby="sqft-heading">
      <h2 id="sqft-heading">
        Square footage <span className="heading-suffix">(per unit)</span>
      </h2>

      {groups.length === 0 ? (
        <p className="field-hint">Pick a unit type first.</p>
      ) : (
        groups.map((group) => {
          const unit = findUnit(group.unitTypeId);
          const inputId = `sqft-${unit.id}`;
          const hintId = `sqft-hint-${unit.id}`;
          return (
            <div key={unit.id} className="sqft-block">
              <label className="sqft-label" htmlFor={inputId}>
                {unit.label}
              </label>
              <input
                id={inputId}
                className="text-input sqft-input"
                type="number"
                inputMode="numeric"
                min={0}
                placeholder="850"
                aria-describedby={hintId}
                value={selections[unit.id].sqft}
                onChange={(event) => onUpdate(unit.id, { sqft: event.target.value })}
              />
              <p className="field-hint" id={hintId}>
                Typical {unit.label}: {unit.typicalSqft.toLocaleString('en-US')} sq ft. Larger
                units add {formatMoney(SQFT_RATE * 100)} per 100 sq ft.
              </p>
            </div>
          );
        })
      )}
    </section>
  );
}
