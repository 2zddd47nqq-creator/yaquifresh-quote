import { SERVICES } from '../config/pricing.js';
import { formatMoney, serviceLimit } from '../lib/quote.js';

// Each service row: a checkbox, the price under the name, and how many units
// (or bathrooms) need it. `key` is the selection field holding the count.
export const SERVICE_ROWS = [
  {
    key: 'heavyOven',
    label: SERVICES.heavyOven.label,
    price: `${formatMoney(SERVICES.heavyOven.price)} per unit`,
    noun: 'units',
  },
  {
    key: 'heavyFridge',
    label: SERVICES.heavyFridge.label,
    price: `${formatMoney(SERVICES.heavyFridge.price)} per unit`,
    noun: 'units',
  },
  {
    key: 'heavyBathrooms',
    label: SERVICES.heavyBathroom.label,
    price: `${formatMoney(SERVICES.heavyBathroom.price)} per bathroom`,
    noun: 'bathrooms',
  },
  {
    key: 'finalTouchUp',
    label: SERVICES.finalTouchUp.label,
    price: `From ${formatMoney(SERVICES.finalTouchUp.price)} per unit, after a full cleaning`,
    noun: 'units',
  },
];

// How many services are checked for one unit type.
export function countServices(selection) {
  return SERVICE_ROWS.filter((row) => selection.services[row.key].on).length;
}

function ServiceRow({ row, unit, selection, onChange }) {
  const { on, count } = selection.services[row.key];
  const max = serviceLimit(unit, selection.quantity, row.key);
  const shown = Math.min(count, max);
  const checkId = `svc-${row.key}-${unit.id}`;

  const set = (patch) => onChange({ on, count: shown, ...patch });

  return (
    <div className={`row service-row${on ? '' : ' is-off'}`}>
      <input
        id={checkId}
        type="checkbox"
        checked={on}
        onChange={(event) => set({ on: event.target.checked })}
      />
      <label className="row-text" htmlFor={checkId}>
        <span className="row-title">{row.label}</span>
        <span className="row-hint">{row.price}</span>
      </label>
      {/* No selector when only one is possible (e.g. quantity 1). */}
      {max > 1 && (
        <div className="stepper stepper-small" role="group" aria-label={`${row.label}: number of ${row.noun}`}>
          <button
            type="button"
            aria-label={`Fewer ${row.noun} for ${row.label}`}
            disabled={!on || shown <= 1}
            onClick={() => set({ count: shown - 1 })}
          >
            −
          </button>
          <output className="stepper-count" aria-live="polite">
            {shown}
          </output>
          <button
            type="button"
            aria-label={`More ${row.noun} for ${row.label}`}
            disabled={!on || shown >= max}
            onClick={() => set({ count: shown + 1 })}
          >
            +
          </button>
        </div>
      )}
    </div>
  );
}

// The additional-services dropdown panel for one selected unit type.
export default function UnitServices({ id, unit, selection, onUpdate }) {
  const setService = (key, value) =>
    onUpdate(unit.id, { services: { ...selection.services, [key]: value } });

  return (
    <div className="unit-services" id={id}>
      <p className="unit-services-note">
        {selection.quantity === 1
          ? `Pick the services your ${unit.label} unit needs.`
          : `Choose how many of your ${selection.quantity} ${unit.label} units need each service.`}
      </p>
      {SERVICE_ROWS.map((row) => (
        <ServiceRow
          key={row.key}
          row={row}
          unit={unit}
          selection={selection}
          onChange={(value) => setService(row.key, value)}
        />
      ))}
    </div>
  );
}
