import { formatMoney } from '../lib/quote.js';

export default function EstimatePanel({ quote, showUnitError, onRequest, reviewing, onEdit, sending }) {
  const { groups, totalUnits, total, isStartingPrice } = quote;

  return (
    <aside className="estimate-column">
      <section className="card estimate" aria-labelledby="estimate-heading">
        <h2 id="estimate-heading" className="estimate-label">
          Your estimate
        </h2>

        {groups.length === 0 ? (
          <p className="estimate-empty">Pick a unit type to start</p>
        ) : (
          <div className="estimate-groups">
            {groups.map((group) => (
              <div key={group.unitTypeId} className="estimate-group">
                <div className="estimate-group-head">
                  <span>
                    {group.unitLabel} <span className="estimate-qty">×{group.quantity}</span>
                  </span>
                  <span>{formatMoney(group.subtotal)}</span>
                </div>
                <ul className="line-items">
                  {group.lineItems.map((item) => (
                    <li key={item.label}>
                      <span>{item.label}</span>
                      <span>{formatMoney(item.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        <div className="total-row" aria-live="polite">
          <span className="total-label">
            Total
            {totalUnits > 0 && (
              <span className="total-units">
                {totalUnits} {totalUnits === 1 ? 'unit' : 'units'}
              </span>
            )}
          </span>
          <span className="total-amount">
            {isStartingPrice && <span className="total-from">From </span>}
            {formatMoney(total)}
          </span>
        </div>

        <p className="disclaimer">
          Cleaning is $16–$35 per sq ft. Square footage is not part of this estimate; YaquiFresh
          confirms final pricing on site based on unit size, condition and scope.
        </p>

        <button type="button" className="btn btn-primary btn-block" disabled={sending} onClick={reviewing ? onEdit : onRequest}>
          {reviewing ? 'Edit Your Quote' : 'Confirm Quote →'}
        </button>
        {showUnitError && (
          <p className="error" role="alert">
            Pick a unit type first.
          </p>
        )}
      </section>

      <section id="included" className="includes">
        <h2>Base price includes</h2>
        <p>
          Floors, baseboards, bathrooms, and routine interior cleaning of the oven, fridge and
          dishwasher.
        </p>
      </section>
    </aside>
  );
}
