import { useState, useRef, useEffect, useId } from 'react';
import { useSymbolSearch } from '../../hooks/useSymbolSearch';

export default function TopBar({ ticker, onSearch, status, onOpenSettings, onOpenHelp, onLogout }) {
  const [input, setInput] = useState('');
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const blurTimer = useRef(null);
  const listId = useId();
  const suggestions = useSymbolSearch(input);
  const showDropdown = dropdownOpen && suggestions.length > 0;
  const activeIndex = highlightIdx >= 0 && highlightIdx < suggestions.length ? highlightIdx : -1;
  useEffect(() => () => clearTimeout(blurTimer.current), []);
  const handleSelect = (symbol) => {
    setDropdownOpen(false);
    setInput('');
    setHighlightIdx(-1);
    onSearch(symbol);
  };
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      setDropdownOpen(false);
      setHighlightIdx(-1);
      return;
    }
    if (showDropdown && e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightIdx((i) => Math.min(i + 1, suggestions.length - 1));
      return;
    }
    if (showDropdown && e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightIdx((i) => Math.max(i - 1, -1));
      return;
    }
    if (e.key === 'Enter' && showDropdown && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex].symbol);
    }
  };
  const statusLabel =
    status === 'running' || status === 'connecting'
      ? 'Analyzing'
      : status === 'error'
        ? 'Interrupted'
        : status === 'done'
          ? 'Complete'
          : 'Ready';
  return (
    <header className="topbar workspace-topbar">
      <form
        className="workspace-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) handleSelect(input.trim().toUpperCase());
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
        >
          <circle cx="10.5" cy="10.5" r="6.5" />
          <path d="m16 16 5 5" />
        </svg>
        <input
          type="search"
          aria-label="Search ticker"
          placeholder="Search a ticker…"
          role="combobox"
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setHighlightIdx(-1);
            setDropdownOpen(true);
          }}
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={
            showDropdown && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
          }
          onKeyDown={handleKeyDown}
          onFocus={() => {
            clearTimeout(blurTimer.current);
            setDropdownOpen(true);
          }}
          onBlur={() => {
            blurTimer.current = setTimeout(() => setDropdownOpen(false), 150);
          }}
        />
        <button type="submit" className="workspace-search-submit" disabled={!input.trim()}>
          Analyze
        </button>
        {showDropdown && (
          <ul
            className="workspace-suggestions"
            id={listId}
            role="listbox"
            aria-label="Ticker suggestions"
          >
            {suggestions.map((s, i) => (
              <li
                key={s.symbol}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={activeIndex === i}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(s.symbol);
                }}
                onMouseEnter={() => setHighlightIdx(i)}
              >
                <strong>{s.symbol}</strong>
                <span>{s.description}</span>
              </li>
            ))}
          </ul>
        )}
      </form>
      <div className="workspace-tools">
        {ticker && (
          <span className="workspace-current">
            <strong>{ticker}</strong>
            <span
              className={
                status === 'error'
                  ? 'text-red'
                  : statusLabel === 'Analyzing'
                    ? 'text-amber'
                    : 'text-muted'
              }
            >
              {statusLabel}
            </span>
          </span>
        )}
        <button
          className="workspace-icon"
          type="button"
          title="Help"
          aria-label="Help"
          onClick={onOpenHelp}
        >
          ?
        </button>
        <button
          className="workspace-icon"
          type="button"
          title="Settings"
          aria-label="Settings"
          onClick={onOpenSettings}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M4 7h16M4 17h16" />
            <circle cx="9" cy="7" r="2.5" fill="var(--bg-primary)" />
            <circle cx="15" cy="17" r="2.5" fill="var(--bg-primary)" />
          </svg>
        </button>
        {onLogout && (
          <button
            className="workspace-icon workspace-mobile-logout"
            type="button"
            title="Sign out"
            aria-label="Sign out"
            onClick={onLogout}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 4H4v16h5m0-8h11m-4-4 4 4-4 4" />
            </svg>
          </button>
        )}
      </div>
    </header>
  );
}
