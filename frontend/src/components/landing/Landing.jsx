import { useState, useEffect } from 'react';
import TopBar from '../layout/TopBar';
import TutorialModal from './TutorialModal';
import { API_BASE } from '../../api/client';

function getRecent() {
  try {
    const items = JSON.parse(localStorage.getItem('finsight-recent') || '[]');
    return Array.isArray(items) ? items.filter((item) => typeof item === 'string').slice(0, 5) : [];
  } catch {
    return [];
  }
}

export default function Landing({ onSearch, onLogout, onOpenSettings }) {
  const [backendStatus, setBackendStatus] = useState('checking');
  const [recent, setRecent] = useState(getRecent);
  const [tutorial, setTutorial] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_BASE}/health`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Health request failed');
        return response.json();
      })
      .then(() => setBackendStatus('online'))
      .catch((e) => {
        if (e.name !== 'AbortError') setBackendStatus('offline');
      });
    return () => controller.abort();
  }, []);
  const select = (ticker) => {
    const items = [ticker, ...recent.filter((item) => item !== ticker)].slice(0, 5);
    setRecent(items);
    try {
      localStorage.setItem('finsight-recent', JSON.stringify(items));
    } catch {
      /* Storage unavailable. */
    }
    onSearch(ticker);
  };
  const examples = recent.length ? recent : ['NVDA', 'AAPL', 'MSFT', 'TSLA', 'RELIANCE.NS'];
  return (
    <div className="research-landing">
      <header className="landing-header">
        <div className="landing-brand">
          <span className="workspace-mark" aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 17l5-6 4 3 7-9M16 5h4v4" />
            </svg>
          </span>
          <strong>FinSight</strong>
        </div>
        <div>
          <span
            className={
              backendStatus === 'online'
                ? 'text-green'
                : backendStatus === 'offline'
                  ? 'text-red'
                  : 'text-muted'
            }
            role="status"
          >
            {backendStatus === 'online'
              ? 'Engine reachable'
              : backendStatus === 'offline'
                ? 'Engine unavailable'
                : 'Checking engine'}
          </span>
          <button
            className="workspace-icon"
            onClick={onOpenSettings}
            aria-label="Settings"
            title="Settings"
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
          <button className="research-button" onClick={onLogout}>
            Sign out
          </button>
        </div>
      </header>
      <main className="landing-content">
        <section className="landing-intro">
          <p className="research-muted">Equity research workspace</p>
          <h1>
            Research a stock.
            <br />
            See both sides.
          </h1>
          <p className="landing-description">
            Follow the agent as it gathers market evidence, weighs competing signals, and builds a
            traceable research brief.
          </p>
          <TopBar
            onSearch={select}
            onOpenHelp={() => setTutorial(true)}
            onOpenSettings={onOpenSettings}
            status="idle"
          />
          <div className="landing-examples">
            <p>{recent.length ? 'Recent searches' : 'Example tickers'}</p>
            <div>
              {examples.map((ticker) => (
                <button className="research-button" key={ticker} onClick={() => select(ticker)}>
                  {ticker} <span aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          </div>
          <button className="landing-guide" type="button" onClick={() => setTutorial(true)}>
            How FinSight works <span aria-hidden="true">→</span>
          </button>
        </section>
        <section className="landing-overview" aria-label="How the analysis works">
          <p className="research-muted">What the brief contains</p>
          <div className="landing-trace">
            <span className="landing-step">1</span>
            <div>
              <h2>Gather source evidence</h2>
              <p>
                Price history, technicals, news, filings and other available feeds. See which
                sources replied, were cached or failed.
              </p>
            </div>
          </div>
          <div className="landing-trace">
            <span className="landing-step">2</span>
            <div>
              <h2>Compare opposing signals</h2>
              <p>
                Inspect bullish and bearish evidence, and surface disagreements instead of averaging
                them away.
              </p>
            </div>
          </div>
          <div className="landing-trace">
            <span className="landing-step">3</span>
            <div>
              <h2>Read the research brief</h2>
              <p>Separate the strength of the bullish case from the confidence score.</p>
            </div>
          </div>
        </section>
      </main>
      <footer className="landing-footer">
        <span>FinSight Agent</span>
        <span>Research only · Not investment advice</span>
      </footer>
      {tutorial && <TutorialModal onClose={() => setTutorial(false)} />}
    </div>
  );
}
