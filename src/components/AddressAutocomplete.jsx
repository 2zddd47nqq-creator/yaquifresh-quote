import { useEffect, useRef, useState } from 'react';
import { MIN_SEARCH_LENGTH, searchAddresses } from '../lib/address.js';

const DEBOUNCE_MS = 250;

// Street address input with search suggestions. Picking a suggestion calls
// onPick with { street, city, state, zip }. Typing by hand still works if the
// search finds nothing or is unreachable.
export default function AddressAutocomplete({ id, value, onChange, onPick }) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // Set after a pick so the filled-in street doesn't trigger a new search.
  const skipSearch = useRef(false);

  useEffect(() => {
    if (skipSearch.current) {
      skipSearch.current = false;
      return undefined;
    }
    const query = value.trim();
    if (query.length < MIN_SEARCH_LENGTH) {
      setSuggestions([]);
      setOpen(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const results = await searchAddresses(query, controller.signal);
        setSuggestions(results);
        setActive(-1);
        setOpen(results.length > 0);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setSuggestions([]);
          setOpen(false);
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  function pick(suggestion) {
    skipSearch.current = true;
    setOpen(false);
    setSuggestions([]);
    onPick(suggestion);
  }

  function handleKeyDown(event) {
    if (!open) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => (index + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
    } else if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      pick(suggestions[active]);
    } else if (event.key === 'Escape') {
      // Close the list only, not the whole modal.
      event.stopPropagation();
      setOpen(false);
    }
  }

  const listId = `${id}-suggestions`;

  return (
    <div className="autocomplete">
      <input
        id={id}
        className="text-input"
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        placeholder="Start typing an address"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => setOpen(suggestions.length > 0)}
        onBlur={() => setOpen(false)}
      />

      {open && (
        <div className="autocomplete-menu">
          <ul id={listId} role="listbox" aria-label="Address suggestions">
            {suggestions.map((suggestion, index) => (
              <li
                key={`${suggestion.label}|${suggestion.detail}`}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                className={index === active ? 'is-active' : undefined}
                // mousedown, so the pick lands before the input's blur closes the list
                onMouseDown={(event) => {
                  event.preventDefault();
                  pick(suggestion);
                }}
                onMouseEnter={() => setActive(index)}
              >
                <span className="suggestion-street">{suggestion.label}</span>
                {suggestion.detail && (
                  <span className="suggestion-detail">{suggestion.detail}</span>
                )}
              </li>
            ))}
          </ul>
          <p className="autocomplete-credit">Search by Photon · © OpenStreetMap contributors</p>
        </div>
      )}
    </div>
  );
}
