import { useEffect, useMemo, useState } from 'react';
import { SQFT_ENABLED } from './config/pricing.js';
import { calculateQuote, findUnit, validSqft } from './lib/quote.js';
import Header from './components/SiteHeader.jsx';
import UnitInfo from './components/UnitInfo.jsx';
import SquareFootage from './components/SquareFootage.jsx';
import EstimatePanel from './components/EstimatePanel.jsx';
import RequestModal from './components/RequestModal.jsx';
import Footer from './components/SiteFooter.jsx';
import { Home, About, Contact } from './components/MarketingPages.jsx';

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
  return SQFT_ENABLED && validSqft(value) ? Number(value) : null;
}

export default function App() {
  const [path, setPath] = useState(() => window.location.pathname.replace(/\/$/, '') || '/');
  useEffect(() => {
    const pop = () => setPath(window.location.pathname.replace(/\/$/, '') || '/');
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);
  useEffect(() => {
    document.title = `${({ '/': 'Premium Cleaning & Property Care', '/about': 'About Us & Services', '/contact': 'Contact Us', '/quote': 'Build Your Quote' })[path] || 'Page Not Found'} | YaquiFresh`;
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('main-content')?.focus({ preventScroll: true });
  }, [path]);
  function navigate(event) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const next = new URL(event.currentTarget.href).pathname;
    if (next !== path) { window.history.pushState({}, '', next); setPath(next); }
  }
  // Selected unit types, keyed by unit id. Each holds that type's quantity,
  // services and sq ft.
  const [selections, setSelections] = useState({});
  const [modalOpen, setModalOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [unitError, setUnitError] = useState(false);
  const [sqftError, setSqftError] = useState(false);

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
      return { ...current, [id]: { ...NEW_UNIT, sqft: findUnit(id).typicalSqft ?? '' } };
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
    const invalid = SQFT_ENABLED && Object.entries(selections).find(([, selection]) => !validSqft(selection.sqft));
    if (invalid) {
      setSqftError(true);
      document.getElementById(`sqft-${invalid[0]}`)?.focus();
      return;
    }
    setSqftError(false);
    setModalOpen(true);
  }

  return (
    <div id="top" className="page">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header path={path} navigate={navigate} />
      {path === '/' && <Home navigate={navigate} />}
      {path === '/about' && <About navigate={navigate} />}
      {path === '/contact' && <Contact navigate={navigate} />}
      {!['/', '/about', '/contact', '/quote'].includes(path) && <main id="main-content" tabIndex={-1} className="container page-intro"><h1>Page not found.</h1><a className="btn btn-primary" href="/" onClick={navigate}>Return home</a></main>}

      <main id={path === '/quote' ? 'main-content' : undefined} tabIndex={-1} className="container quote-page" hidden={path !== '/quote'}>
        <section className="hero">
          <p className="eyebrow">Apartment turnovers · Your instant estimate</p>
          <h1>A fresh start,<br /><em>tailored to your property.</em></h1>
          <p className="hero-sub">
            Choose your units and services. Review your estimate, then share your details so we can follow up.
          </p>
          <ol className="quote-progress" aria-label="Quote progress">
            <li className={!modalOpen ? 'active' : ''} aria-current={!modalOpen ? 'step' : undefined}>01 <span>Build your quote</span></li>
            <li className={modalOpen && !submitted ? 'active' : ''} aria-current={modalOpen && !submitted ? 'step' : undefined}>02 <span>Contact details</span></li>
            <li className={modalOpen && submitted ? 'active' : ''} aria-current={modalOpen && submitted ? 'step' : undefined}>03 <span>We follow up</span></li>
          </ol>
        </section>

        <div className={`layout${modalOpen ? ' contact-stage' : ''}${modalOpen && submitted ? ' submitted-stage' : ''}`}>
          <div className="form-column" hidden={modalOpen}>
            <UnitInfo selections={selections} onToggle={toggleUnit} onUpdate={updateUnit} />
            {SQFT_ENABLED && (
              <SquareFootage selections={selections} groups={quote.groups} onUpdate={updateUnit} showError={sqftError} />
            )}
          </div>

          <div className="contact-form-column" hidden={!modalOpen}>
            <RequestModal
              active={modalOpen && path === '/quote'}
              onBusy={setSending}
              onSubmittedChange={setSubmitted}
              quote={quote}
              sqftByUnit={Object.fromEntries(Object.entries(selections).map(([id, selection]) => [id, sqftNumber(selection.sqft)]))}
              onClose={() => setModalOpen(false)}
            />
          </div>

          <EstimatePanel quote={quote} showUnitError={unitError} onRequest={requestQuote} reviewing={modalOpen} onEdit={() => setModalOpen(false)} sending={sending} />
        </div>
        <p className="quote-scope">Need office cleaning or other commercial services? <a href="/contact" onClick={navigate}>Contact us for a custom quote.</a></p>
      </main>

      <Footer navigate={navigate} />
    </div>
  );
}
