import { SQFT_RATE } from '../config/pricing.js';
import { findUnit, formatMoney, validSqft } from '../lib/quote.js';

// Rendered only when SQFT_ENABLED is true (see App.jsx).
export default function SquareFootage({ selections, groups, onUpdate, showError }) {
  return (
    <section className="card" aria-labelledby="sqft-heading">
      <h2 id="sqft-heading">
        Square footage <span className="heading-suffix">(per unit)</span>
      </h2>
      <p className="field-hint">Cleaning is {formatMoney(SQFT_RATE)} per sq ft, or the unit type’s minimum price—whichever is higher. Extras are added afterward. Enter the average size per unit for each selected type, not the combined property size.</p>
      <p className="field-hint">Note: typical rates run $0.16–$0.35 per sq ft.</p>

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
                min={1}
                max={1000000}
                step={1}
                required
                aria-invalid={showError && !validSqft(selections[unit.id].sqft) ? true : undefined}
                placeholder="Enter actual size"
                aria-describedby={hintId}
                value={selections[unit.id].sqft}
                onChange={(event) => onUpdate(unit.id, { sqft: event.target.value })}
              />
              <p className="field-hint" id={hintId}>
                {unit.typicalSqft ? `Suggested size: ${unit.typicalSqft.toLocaleString('en-US')} sq ft. Replace with your actual size when known. This is a planning estimate, not a verified citywide average.` : 'Actual square footage is required for this unit type.'} Minimum {formatMoney(unit.base)} per unit.
              </p>
              {showError && !validSqft(selections[unit.id].sqft) && <p className="error" role="alert">Enter a whole-number size from 1 to 1,000,000 sq ft.</p>}
            </div>
          );
        })
      )}
    </section>
  );
}
