import { useState } from 'react';
import {
  AreaChart,
  Area,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import { extractSynthesis } from '../../utils/synthesis';
import './research.css';

const TOOL_LABELS = {
  fetch_price_data: 'Price history',
  compute_technicals: 'Technicals',
  fetch_news: 'News',
  run_sentiment: 'News sentiment',
  fetch_sec_filing: 'SEC filings',
  fetch_fundamentals: 'Fundamentals',
  fetch_nse_data: 'NSE data',
  fetch_retail_sentiment: 'Retail sentiment',
  fetch_earnings: 'Earnings',
};
const toolLabel = (id) =>
  TOOL_LABELS[id] || id.replace(/^(fetch_|run_|compute_)/, '').replaceAll('_', ' ');
const number = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);
const format = (value, decimals = 2) =>
  number(value) === null
    ? '—'
    : value.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
const sentence = (value) =>
  String(value || '')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase())
    .replace(/\b(rsi|macd|nse|sec|eps|pe|roe|roa|atr|ebitda|p\/e)\b/gi, (c) => c.toUpperCase());

function Status({ value, state }) {
  const key = String(value || '').toUpperCase();
  const label =
    key === 'AVAILABLE'
      ? 'Available'
      : key === 'CACHED'
        ? 'Cached'
        : key === 'UNAVAILABLE' || key === 'FAILED' || state === 'failed'
          ? 'Unavailable'
          : state === 'running'
            ? 'Fetching'
            : state === 'pending'
              ? 'Waiting'
              : 'Not reported';
  const tone =
    label === 'Available'
      ? 'positive'
      : label === 'Unavailable'
        ? 'negative'
        : label === 'Cached' || label === 'Fetching'
          ? 'caution'
          : '';
  return (
    <span className={`research-status ${tone}`}>
      <span aria-hidden="true" className="research-dot" />
      {label}
    </span>
  );
}

function Sources({ brief, toolStates, loading = false }) {
  const entries = Object.entries(brief?.data_availability || toolStates || {});
  const finished = entries.filter(([, s]) => s.state === 'done' || s.state === 'failed').length;
  const available = entries.filter(([, s]) => ['AVAILABLE', 'CACHED'].includes(s.status)).length;
  return (
    <section className="research-surface research-sources" aria-label="Data sources">
      <div className="research-section-heading">
        <h2>{loading ? 'Gathering evidence' : 'Data sources'}</h2>
        <span className="research-muted">
          {loading
            ? `${finished} of ${entries.length} reported tools settled`
            : `${available} of ${entries.length} available or cached`}
        </span>
      </div>
      {entries.length ? (
        <ul className="research-source-list">
          {entries.map(([id, data]) => (
            <li key={id}>
              <span>{toolLabel(id)}</span>
              <Status value={data.status} state={data.state} />
              <span className="research-numeral research-muted">
                {number(data.latency_ms) === null ? '—' : `${Math.round(data.latency_ms)} ms`}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="research-muted">No source status has been reported.</p>
      )}
      {loading && (
        <p className="research-muted research-source-note">
          Tools are reported as they respond. The final analysis appears when synthesis finishes.
        </p>
      )}
    </section>
  );
}

function PriceHistory({ priceData }) {
  const [range, setRange] = useState('30');
  const rows = (Array.isArray(priceData?.data) ? priceData.data : []).filter(
    (row) => number(row?.close) !== null && typeof row.date === 'string',
  );
  const data = range === '30' ? rows.slice(-30) : rows;
  const last = rows.at(-1);
  const previous = rows.at(-2);
  const latest = number(last?.close) ?? number(priceData?.current_price);
  const delta =
    previous && last && previous.close !== 0
      ? ((last.close - previous.close) / previous.close) * 100
      : null;
  const min = data.length ? Math.min(...data.map((d) => d.close)) : null;
  const max = data.length ? Math.max(...data.map((d) => d.close)) : null;
  const pad = min === null ? 0 : Math.max((max - min) * 0.12, Math.abs(max) * 0.005, 0.01);
  return (
    <section className="research-surface research-price" aria-label="Price history">
      <div className="research-chart-top">
        <div>
          <div className="research-muted research-label">
            Latest recorded close <Status value={priceData?.status} />
          </div>
          <div className="research-quote">
            <strong className="research-numeral">{format(latest)}</strong>
            {delta !== null && (
              <span className={delta < 0 ? 'negative' : 'positive'}>
                {delta >= 0 ? '+' : ''}
                {delta.toFixed(2)}% <span className="research-muted">vs prior close</span>
              </span>
            )}
          </div>
          <p className="research-muted">{last?.date || 'Date not reported'}</p>
        </div>
        <div
          className="research-segments"
          data-range={range}
          role="group"
          aria-label="Price history range"
        >
          <span className="research-segment-indicator" aria-hidden="true" />
          <button type="button" aria-pressed={range === '30'} onClick={() => setRange('30')}>
            30 sessions
          </button>
          <button type="button" aria-pressed={range === 'all'} onClick={() => setRange('all')}>
            All
          </button>
        </div>
      </div>
      {data.length >= 2 ? (
        <div className="research-chart">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data}
              margin={{ top: 12, right: 8, bottom: 0, left: 0 }}
              accessibilityLayer
            >
              <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
              <XAxis
                dataKey="date"
                tickFormatter={(date) => date.slice(5)}
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                minTickGap={30}
              />
              <YAxis
                domain={[min - pad, max + pad]}
                orientation="right"
                width={60}
                tickFormatter={(value) => format(value, 0)}
                tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                formatter={(value) => [format(value), 'Close']}
                contentStyle={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  color: 'var(--text-primary)',
                }}
                itemStyle={{ color: 'var(--accent-amber)' }}
                labelStyle={{ color: 'var(--text-muted)' }}
                cursor={{ stroke: 'var(--text-muted)', strokeDasharray: '3 3' }}
              />
              <Area
                type="linear"
                dataKey="close"
                stroke="var(--accent-amber)"
                strokeWidth={2}
                fill="var(--accent-amber)"
                fillOpacity={0.075}
                isAnimationActive={false}
                activeDot={{ r: 4 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="research-chart-empty">
          {rows.length === 1
            ? 'Only one close is available.'
            : 'Price history is not available yet.'}
        </div>
      )}
      {data.length > 0 && (
        <div className="research-price-foot">
          <span>
            {data.length} recorded sessions · {data[0].date} to {data.at(-1).date}
          </span>
          <span className="research-numeral">
            Low {format(min)} &nbsp; High {format(max)}
          </span>
        </div>
      )}
    </section>
  );
}

function Score({ label, value, hint }) {
  const valid = number(value) !== null && value >= 0 && value <= 100;
  return (
    <div className="research-score">
      <div className="research-score-label">
        {label}
        <strong className="research-numeral">{valid ? `${value}/100` : '—'}</strong>
      </div>
      <div className="research-score-track" aria-hidden="true">
        {valid && <div style={{ transform: `scaleX(${value / 100})` }} />}
      </div>
      <p>{hint}</p>
    </div>
  );
}

function EvidenceItem({ signal }) {
  const sources = Array.isArray(signal.sources) ? signal.sources : [];
  return (
    <details className="research-evidence-item">
      <summary>
        <div className="research-evidence-top">
          <h4>{sentence(signal.title) || 'Untitled signal'}</h4>
          <Status value={signal.status} />
        </div>
        <p>{signal.description || 'No description supplied.'}</p>
        <span className="research-evidence-meta">
          {signal.source_type || 'Source unspecified'} ·{' '}
          {sources.length
            ? `${sources.length} evidence item${sources.length === 1 ? '' : 's'}`
            : 'No linked evidence'}{' '}
          <span className="research-chevron" aria-hidden="true">
            ⌄
          </span>
        </span>
      </summary>
      <div className="research-evidence-body">
        {sources.length ? (
          <ul>
            {sources.map((src, i) => {
              const link =
                typeof src.url === 'string' && /^https?:\/\//i.test(src.url) ? src.url : null;
              return (
                <li key={i}>
                  {link ? (
                    <a href={link} target="_blank" rel="noopener noreferrer">
                      {src.headline || src.label || link} ↗
                    </a>
                  ) : (
                    <strong>{src.headline || src.label || 'Evidence'}</strong>
                  )}
                  {src.value != null && <span>{String(src.value)}</span>}
                  {src.threshold != null && <small>Threshold: {String(src.threshold)}</small>}
                  {src.outlet && (
                    <small>
                      {src.outlet}
                      {src.age ? ` · ${src.age}` : ''}
                    </small>
                  )}
                  {number(src.sentiment_score) !== null && (
                    <small>Sentiment score: {format(src.sentiment_score)}</small>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="research-muted">
            The analysis did not supply raw evidence for this signal.
          </p>
        )}
      </div>
    </details>
  );
}

function Evidence({ signals = [] }) {
  const list = Array.isArray(signals) ? signals : [];
  const bull = list.filter((s) => s.type === 'bull');
  const bear = list.filter((s) => s.type === 'bear');
  const other = list.filter((s) => !['bull', 'bear'].includes(s.type));
  return (
    <section className="research-evidence" aria-label="Evidence">
      <div className="research-section-heading">
        <h2>Evidence for and against</h2>
        <span className="research-muted">Expand a signal to inspect its source</span>
      </div>
      <div className="research-evidence-columns">
        {[
          ['Bull case', bull, 'positive'],
          ['Bear case', bear, 'negative'],
        ].map(([title, items, tone]) => (
          <div className="research-evidence-column" key={title}>
            <div className="research-evidence-heading">
              <h3 className={tone}>{title}</h3>
              <span className="research-numeral">{items.length}</span>
            </div>
            {items.length ? (
              items.map((s, i) => <EvidenceItem key={i} signal={s} />)
            ) : (
              <p className="research-empty">No signals reported for this side.</p>
            )}
          </div>
        ))}
      </div>
      {other.length > 0 && (
        <div className="research-evidence-column research-other">
          <div className="research-evidence-heading">
            <h3>Other signals</h3>
            <span>{other.length}</span>
          </div>
          {other.map((s, i) => (
            <EvidenceItem key={i} signal={s} />
          ))}
        </div>
      )}
    </section>
  );
}

function Technicals({ result }) {
  const tech = result || {};
  const indicators = [
    ['RSI (14)', format(tech.rsi?.value, 1), tech.rsi?.interpretation],
    ['MACD', format(tech.macd?.macd), tech.macd?.interpretation],
    ['50-day average', format(tech.moving_averages?.ma_50), tech.moving_averages?.price_vs_50ma],
    ['200-day average', format(tech.moving_averages?.ma_200), tech.moving_averages?.price_vs_200ma],
  ];
  return (
    <section className="research-surface research-technicals">
      <div className="research-section-heading">
        <h2>Market indicators</h2>
        <Status value={tech.status} />
      </div>
      <dl>
        {indicators.map(([name, value, interp]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd className="research-numeral">{value}</dd>
            <dd className="research-muted">{interp ? sentence(interp) : 'Not reported'}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function Dashboard({ ticker, status, toolStates, brief, error, onSearch }) {
  // Do not display an old symbol's brief under a new symbol.
  const current = brief?.ticker?.toUpperCase() === ticker?.toUpperCase() ? brief : null;
  const loading = status === 'connecting' || status === 'running';
  const priceData =
    current?.tool_results?.fetch_price_data ||
    (current ? { current_price: current.current_price } : toolStates?.fetch_price_data?.result);
  const technicals =
    current?.tool_results?.compute_technicals || toolStates?.compute_technicals?.result;
  const conflicts = Array.isArray(current?.conflicts) ? current.conflicts : null;
  const bias = sentence(current?.bias || current?.net_signal);
  const tone = /bearish/i.test(bias) ? 'negative' : /bullish/i.test(bias) ? 'positive' : 'caution';
  const synthesis = extractSynthesis(current?.brief_text);
  const signals = Array.isArray(current?.signals) ? current.signals : [];
  const supporting = signals.filter((signal) => signal.type === 'bull').length;
  const opposing = signals.filter((signal) => signal.type === 'bear').length;
  const total = supporting + opposing;
  const when = number(current?.created_at) !== null ? new Date(current.created_at * 1000) : null;
  const updated =
    when && Number.isFinite(when.getTime())
      ? when.toISOString().slice(0, 16).replace('T', ' ') + ' UTC'
      : current?.date;
  return (
    <article className="research-dashboard">
      <header className="research-title">
        <div>
          <p className="research-muted research-label">Equity research / Analysis</p>
          <h1>
            {ticker} <span className="research-muted">Research brief</span>
          </h1>
          <p className="research-muted">
            {updated
              ? `Analysis recorded ${updated}`
              : loading
                ? 'Analysis in progress'
                : 'No recorded analysis'}
          </p>
          {current && (
            <p className="research-mobile-verdict">
              <span className="positive">{supporting} supporting</span> ·{' '}
              <span className="negative">{opposing} opposing</span> signals
            </p>
          )}
        </div>
        <button
          className="research-button"
          type="button"
          onClick={() => onSearch(ticker, true)}
          disabled={loading}
        >
          ↻ &nbsp; Refresh analysis
        </button>
      </header>
      {status === 'error' && (
        <section role="alert" className="research-alert">
          <h2>Analysis interrupted</h2>
          <p>{error || 'The connection to the analysis stream was lost.'}</p>
          <button type="button" className="research-button" onClick={() => onSearch(ticker, false)}>
            Retry analysis
          </button>
        </section>
      )}
      {loading && !current && (
        <p className="research-progress-label" role="status">
          <span className="research-dot" />{' '}
          {status === 'connecting' ? 'Connecting to analysis engine…' : 'Receiving source results…'}
        </p>
      )}
      <div className="research-overview">
        <PriceHistory key={ticker} priceData={priceData} />
        <section className="research-surface research-verdict" aria-label="Evidence and verdict">
          <div className="research-section-heading">
            <h2>Evidence overview</h2>
            <span className="research-muted">
              {current
                ? current.llm_generated
                  ? 'LLM synthesis'
                  : 'Data-driven brief'
                : 'Pending'}
            </span>
          </div>
          {current && (
            <div className="research-balance">
              <div className="research-balance-label">
                <span className="positive">{supporting} supporting</span>
                <span className="negative">{opposing} opposing</span>
              </div>
              <div className="research-balance-track" aria-hidden="true">
                {total > 0 && (
                  <>
                    <span style={{ flex: supporting }} />
                    <span style={{ flex: opposing }} />
                  </>
                )}
              </div>
              <p className="research-muted">Count of reported bull and bear signals</p>
            </div>
          )}
          <div className="research-verdict-reading">
            <span className="research-muted">Agent verdict</span>
            <h3 className={`research-bias ${current ? tone : 'research-muted'}`}>
              {current
                ? bias || 'No verdict reported'
                : status === 'error'
                  ? 'Unavailable'
                  : 'Awaiting evidence'}
            </h3>
          </div>
          <Score
            label="Bull-case score"
            value={current?.confidence?.bull_case_score}
            hint="Relative strength of bullish evidence."
          />
          <Score
            label="Model confidence"
            value={current?.confidence?.model_confidence ?? current?.confidence?.score_pct}
            hint="Algorithmic confidence in the analysis."
          />
          <p className="research-method-note">
            Scores are research signals, not calibrated predictions or trading advice.
          </p>
        </section>
      </div>
      {current && (
        <div className="research-results">
          <section
            className={`research-conflicts ${conflicts?.length ? 'has-conflicts' : ''}`}
            aria-label="Conflicting evidence"
          >
            <div className="research-section-heading">
              <h2>
                {conflicts?.length
                  ? `${conflicts.length} conflicting signal${conflicts.length === 1 ? '' : 's'}`
                  : conflicts
                    ? 'No conflicts detected'
                    : 'Conflicts not reported'}
              </h2>
              <span className="research-muted">
                {conflicts?.length ? 'Review before drawing conclusions' : ''}
              </span>
            </div>
            {conflicts?.length > 0 && (
              <ul>
                {conflicts.map((item, i) => (
                  <li key={i}>{String(item).replace(/^⚠\s*/, '')}</li>
                ))}
              </ul>
            )}
          </section>
          <div className="research-body">
            <div className="research-primary">
              <Evidence signals={current.signals} />
              {synthesis && (
                <section className="research-synthesis">
                  <h2>Research takeaway</h2>
                  <p>{synthesis}</p>
                </section>
              )}
            </div>
            <aside className="research-aside">
              <Technicals result={technicals} />
              <Sources brief={current} toolStates={toolStates} />
              {number(current.total_latency_ms) !== null && (
                <p className="research-muted research-runtime">
                  Analysis runtime: {format(current.total_latency_ms / 1000, 1)} s
                </p>
              )}
            </aside>
          </div>
        </div>
      )}
      {!current && (
        <div className="research-body">
          <Sources toolStates={toolStates} loading={loading} />
          <Technicals result={technicals} />
        </div>
      )}
    </article>
  );
}
