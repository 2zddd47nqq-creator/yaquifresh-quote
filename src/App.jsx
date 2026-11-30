import { useMemo, useState } from 'react';
import { SQFT_ENABLED } from './config/pricing.js';
import { calculateQuote } from './lib/quote.js';
import Header from './components/Header.jsx';
import UnitInfo from './components/UnitInfo.jsx';
import SquareFootage from './components/SquareFootage.jsx';
import EstimatePanel from './components/EstimatePanel.jsx';
import RequestModal from './components/RequestModal.jsx';
import Footer from './components/Footer.jsx';

// Each service is off until checked. Its count is how many of the unit
// type's units (heavy bathroom: bathrooms) need it, starting at 1.
const NEW_SERVICE = { on: false, count: 1 };
const NEW_UNIT = {
  quantity: 1,
  services: {
    heavyOven: NEW_SERVICE,
    heavyFridge: NEW_SERVICE,
    heavyBathrooms: NEW_SERVICE,
    finalTouchUp: NEW_SERVICE,
  },
  sqft: '',
};

function sqftNumber(value) {
  return SQFT_ENABLED && Number(value) > 0 ? Number(value) : null;
}

export default function App() {
  // Selected unit types, keyed by unit id. Each holds that type's quantity,
  // services and sq ft.
  const [selections, setSelections] = useState({});
  const [modalOpen, setModalOpen] = useState(false);
  const [unitError, setUnitError] = useState(false);

  const quote = useMemo(
    () =>
      calculateQuote(
        Object.entries(selections).map(([unitTypeId, selection]) => ({
          unitTypeId,
          quantity: selection.quantity,
          sqft: sqftNumber(selection.sqft),
          ...Object.fromEntries(
            Object.entries(selection.services).map(([key, { on, count }]) => [key, on ? count : 0])
          ),
        }))
      ),
    [selections]
  );

  function toggleUnit(id) {
    setSelections((current) => {
      if (current[id]) {
        const { [id]: _removed, ...rest } = current;
        return rest;
      }
      return { ...current, [id]: { ...NEW_UNIT } };
    });
    setUnitError(false);
  }

  function updateUnit(id, patch) {
    setSelections((current) =>
      current[id] ? { ...current, [id]: { ...current[id], ...patch } } : current
    );
  }

  function requestQuote() {
    if (quote.groups.length === 0) {
      setUnitError(true);
      return;
    }
    setModalOpen(true);
  }

  return (
    <div id="top" className="page">
      <Header />

      <main className="container">
        <section className="hero">
          <h1>YaquiQuote</h1>
          <p className="hero-sub">
            Select units and all necessary services and get an instant quote today!
          </p>
        </section>

        <div className="layout">
          <div className="form-column">
            <UnitInfo selections={selections} onToggle={toggleUnit} onUpdate={updateUnit} />
            {SQFT_ENABLED && (
              <SquareFootage selections={selections} groups={quote.groups} onUpdate={updateUnit} />
            )}
          </div>

          <EstimatePanel quote={quote} showUnitError={unitError} onRequest={requestQuote} />
        </div>
      </main>

      <Footer />

      {modalOpen && quote.groups.length > 0 && (
        <RequestModal
          quote={quote}
          sqftByUnit={Object.fromEntries(
            Object.entries(selections).map(([id, selection]) => [id, sqftNumber(selection.sqft)])
          )}
          onClose={() => setModalOpen(false)}
        />
      )}
    </div>
  );
}
