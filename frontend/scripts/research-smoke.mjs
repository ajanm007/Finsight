/* global process, Buffer */
// Run against a locally served production build using synthetic credentials:
// VITE_SUPABASE_URL=https://fixture.supabase.co VITE_SUPABASE_ANON_KEY=test-local-only npm run build
// npm run preview -- --host 127.0.0.1 --port 4173
// CHROME_PATH=/usr/bin/chromium node scripts/research-smoke.mjs
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const base = 'http://127.0.0.1:4173';
const output = process.env.SCREENSHOT_DIR || '/tmp/finsight-ui-smoke';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  args: ['--no-sandbox'],
});
const token = [
  Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url'),
  Buffer.from(
    JSON.stringify({
      sub: 'fixture',
      role: 'authenticated',
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  ).toString('base64url'),
  'fixture',
].join('.');
const session = {
  access_token: token,
  refresh_token: 'fixture',
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: {
    id: 'fixture',
    email: 'demo@example.invalid',
    aud: 'authenticated',
    role: 'authenticated',
  },
};
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 1100 },
  reducedMotion: 'reduce',
});
const errors = [];
const requested = [];
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const rows = Array.from({ length: 42 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10),
  close:
    Math.round((112 + i * 0.65 + 3.3 * Math.sin(i * 0.78) + 1.4 * Math.sin(i * 1.71)) * 100) / 100,
  volume: 18000000 + i * 4000,
}));
const price = { status: 'AVAILABLE', current_price: rows.at(-1).close, data: rows };
const technicals = {
  status: 'AVAILABLE',
  rsi: { value: 72.1, interpretation: 'overbought' },
  macd: { macd: 2.31, interpretation: 'bullish' },
  moving_averages: {
    ma_50: 128.4,
    ma_200: 108.3,
    price_vs_50ma: 'bullish',
    price_vs_200ma: 'bullish',
  },
};
const signal = (
  type,
  title,
  description,
  sources,
  status = 'available',
  source_type = 'yfinance',
) => ({ type, title, description, sources, status, source_type });
const signals = [
  signal(
    'bull',
    'POSITIVE MOMENTUM',
    'The MACD remains positive, with price trading above its moving averages.',
    [{ label: 'MACD', value: '2.31' }],
  ),
  signal(
    'bull',
    'POSITIVE SENTIMENT',
    'Recent reports support the long-term outlook.',
    [
      {
        headline: 'Synthetic fixture: demand outlook',
        outlet: 'Example source',
        sentiment_score: 0.42,
      },
    ],
    'cached',
    'tavily',
  ),
  signal('bear', 'RSI OVERBOUGHT', 'RSI is elevated, suggesting a risk of a short-term pullback.', [
    { label: 'RSI (14)', value: '72.1', threshold: '70.0' },
  ]),
  signal(
    'bear',
    'VALUATION RISK',
    'A premium valuation raises the risk of disappointing expectations.',
    [{ label: 'P/E', value: '38.1' }],
    'available',
    'yfinance',
  ),
];
const availability = {
  fetch_price_data: { status: 'AVAILABLE', latency_ms: 240 },
  compute_technicals: { status: 'AVAILABLE', latency_ms: 96 },
  fetch_news: { status: 'CACHED', latency_ms: 18 },
  run_sentiment: { status: 'AVAILABLE', latency_ms: 483 },
  fetch_sec_filing: { status: 'UNAVAILABLE', latency_ms: null },
};
const brief = (ticker) => ({
  ticker,
  created_at: Date.UTC(2026, 10, 12, 15, 45) / 1000,
  bias: 'MILDLY BULLISH',
  net_signal: 'mildly_bullish',
  llm_generated: true,
  confidence: { bull_case_score: 68, model_confidence: 74, sources_available: 4, sources_total: 5 },
  current_price: price.current_price,
  tool_results: { fetch_price_data: { ...price, ticker }, compute_technicals: technicals },
  data_availability: availability,
  conflicts: ['Positive momentum and an overbought RSI suggest different near-term outcomes.'],
  brief_text:
    'AGENT VERDICT: Momentum supports a mildly bullish reading, but stretched technicals and valuation risk warrant caution. Treat the unavailable filing source as a limitation.',
  total_latency_ms: 2830,
  signals,
});
const sse = (event, data) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
await ctx.addInitScript(
  ({ session }) => {
    localStorage.setItem('sb-fixture-auth-token', JSON.stringify(session));
    localStorage.setItem('finsight-tutorial-seen', '1');
  },
  { session },
);
await ctx.route('**/*', async (route) => {
  const url = new URL(route.request().url());
  if (url.origin === 'https://fixture.supabase.co') {
    await route.fulfill({ json: session.user, headers: { 'access-control-allow-origin': '*' } });
    return;
  }
  if (url.origin !== base) {
    await route.abort();
    return;
  }
  if (url.pathname === '/health') {
    await route.fulfill({ json: { status: 'ok', llm_provider: 'fixture' } });
    return;
  }
  if (url.pathname === '/search') {
    await route.fulfill({ json: { results: [{ symbol: 'NVDA', description: 'Fixture ticker' }] } });
    return;
  }
  if (url.pathname === '/eval/leaderboard') {
    await route.fulfill({ json: { summary: {}, tickers: [] } });
    return;
  }
  if (
    url.pathname === '/eval/details' ||
    url.pathname === '/briefs/history' ||
    url.pathname === '/watchlist'
  ) {
    await route.fulfill({ json: [] });
    return;
  }
  if (url.pathname.startsWith('/stream/')) {
    const ticker = decodeURIComponent(url.pathname.split('/').at(-1));
    requested.push({ ticker, refresh: url.searchParams.get('refresh') });
    await delay(ticker === 'SLOW' ? 1400 : 220);
    let body;
    if (ticker === 'BAD')
      body = sse('error', { message: 'Synthetic unavailable ticker' }) + sse('done', {});
    else if (ticker === 'EMPTY')
      body =
        sse('brief', {
          data: {
            ticker,
            bias: 'NEUTRAL',
            signals: [],
            confidence: { bull_case_score: 0, model_confidence: null },
            conflicts: [],
            data_availability: {},
          },
        }) + sse('done', {});
    else
      body =
        sse('status', {
          tool: 'fetch_price_data',
          status: 'AVAILABLE',
          state: 'done',
          result: { ...price, ticker },
          latency_ms: 240,
        }) +
        sse('brief', { data: brief(ticker) }) +
        sse('done', {});
    try {
      await route.fulfill({ status: 200, contentType: 'text/event-stream', body });
    } catch {
      /* Cancelled analysis closes the request. */
    }
    return;
  }
  await route.continue();
});
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(e.message));
try {
  await page.goto(base);
  await page.addStyleTag({
    content:
      'body::after{content:"UI TEST · SYNTHETIC DATA";position:fixed;z-index:9999;right:12px;bottom:34px;padding:4px 8px;background:#161817;color:#e6ba79;border:1px solid #58645c;border-radius:4px;font:11px system-ui;pointer-events:none;}@media(max-width:760px){body::after{bottom:56px;}}',
  });
  await page.getByRole('heading', { name: 'Research a stock. See both sides.' }).waitFor();
  const palette = async (locator) =>
    locator.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        background: style.getPropertyValue('--bg-primary').trim(),
        display: style.getPropertyValue('--font-display').trim(),
        font: style.fontFamily,
      };
    });
  const legacy = async (locator, color = '#0a0e14') => {
    const result = await palette(locator);
    assert.equal(result.background, color);
    assert.match(result.display, /Orbitron/);
    assert.match(result.font, /JetBrains Mono/);
  };
  await legacy(page.locator('body'));
  assert.equal((await palette(page.locator('.research-landing'))).background, '#161817');
  assert.equal(await page.getByText("TODAY'S ANALYSES").count(), 0);
  await page.screenshot({ path: `${output}/landing.png` });
  await page.getByRole('button', { name: 'How FinSight works' }).click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('dialog').count(), 0);
  await page.getByRole('button', { name: /NVDA/ }).click();
  await page.getByRole('heading', { name: 'Awaiting evidence' }).waitFor();
  await page.getByText('Mildly bullish', { exact: true }).waitFor();
  assert.equal(await page.getByText('68/100', { exact: true }).count(), 1);
  assert.equal(await page.getByText('74/100', { exact: true }).count(), 1);
  assert.equal(await page.getByText('PROBABILITY', { exact: true }).count(), 0);
  assert.equal(await page.getByText('Quote currency not supplied by feed').count(), 0);
  assert.equal((await palette(page.locator('.research-dashboard'))).background, '#161817');
  assert.match((await palette(page.locator('.research-dashboard'))).font, /system-ui/);
  assert(
    await page
      .locator('.research-evidence')
      .evaluate((el) =>
        Boolean(
          el.compareDocumentPosition(document.querySelector('.research-synthesis')) &
            4 /* DOCUMENT_POSITION_FOLLOWING */,
        ),
      ),
  );
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await legacy(page.locator('.modal-content'));
  await page.getByRole('button', { name: 'MIDNIGHT_BLUE' }).click();
  await legacy(page.locator('.modal-content'), '#060c18');
  assert.equal((await palette(page.locator('.research-dashboard'))).background, '#131a25');
  await page.getByRole('button', { name: 'SOVEREIGN_DARK' }).click();
  await page.locator('.modal-content button').first().click();
  await page
    .locator('.workspace-topbar')
    .getByRole('button', { name: 'Help', exact: true })
    .click();
  await legacy(page.locator('.modal-content'));
  await page.locator('.modal-content button').first().click();
  assert.match(await page.locator('.research-price-foot').innerText(), /30 recorded sessions/);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  assert.match(await page.locator('.research-price-foot').innerText(), /42 recorded sessions/);
  await page.getByRole('button', { name: '30 sessions' }).click();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('button', { name: '30 sessions' }).click();
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.getByRole('button', { name: '30 sessions' }).click();
  await delay(230);
  assert.equal(
    await page.getByRole('button', { name: '30 sessions' }).getAttribute('aria-pressed'),
    'true',
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('summary').filter({ hasText: 'RSI overbought' }).focus();
  await page.keyboard.press('Enter');
  await page.getByText('Threshold: 70.0').waitFor();
  await page.keyboard.press('Enter');
  assert.equal(await page.getByText('Threshold: 70.0').isVisible(), false);
  await page.locator('.main-content').evaluate((el) => (el.scrollTop = 0));
  await page
    .locator('summary')
    .filter({ hasText: 'RSI overbought' })
    .evaluate((el) => el.blur());
  await page.screenshot({ path: `${output}/dashboard.png` });
  await page.locator('summary').filter({ hasText: 'RSI overbought' }).click();
  await page.locator('.research-evidence').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await page.screenshot({ path: `${output}/evidence.png` });
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  const secondaryViews = [
    ['Reports', 'REPORTS'],
    ['Watchlist', 'WATCHLIST'],
    ['Signals', 'SIGNAL_FEED'],
    ['Evaluation', 'SIGNAL_LEADERBOARD'],
  ];
  for (const [button, heading] of secondaryViews) {
    await page.getByRole('button', { name: button, exact: true }).click();
    await page.getByRole('heading', { name: heading }).waitFor();
    await legacy(page.locator('.main-content'));
  }
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'MIDNIGHT_BLUE' }).click();
  await page.locator('.modal-content button').first().click();
  for (const [button, heading] of secondaryViews) {
    await page.getByRole('button', { name: button, exact: true }).click();
    await page.getByRole('heading', { name: heading }).waitFor();
    await legacy(page.locator('.main-content'), '#060c18');
  }
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'SOVEREIGN_DARK' }).click();
  await page.locator('.modal-content button').first().click();
  await page.getByRole('button', { name: 'Analysis', exact: true }).click();
  await page.getByText('Mildly bullish', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Refresh analysis' }).click();
  await page.getByText('Mildly bullish', { exact: true }).waitFor();
  assert(requested.some((r) => r.ticker === 'NVDA' && r.refresh === 'true'));
  const search = page.getByRole('combobox', { name: 'Search ticker' });
  await search.fill('BAD');
  await search.press('Enter');
  await page.getByRole('alert').filter({ hasText: 'Analysis interrupted' }).waitFor();
  await page.getByRole('button', { name: 'Retry analysis' }).click();
  await page.getByText('Synthetic unavailable ticker').waitFor();
  assert.equal(requested.filter((r) => r.ticker === 'BAD').length, 2);
  assert(requested.filter((r) => r.ticker === 'BAD').every((r) => r.refresh === null));
  await search.fill('EMPTY');
  await search.press('Enter');
  await page.getByText('0/100', { exact: true }).waitFor();
  assert.match(await page.locator('.research-score').nth(1).innerText(), /—/);
  assert.equal(await page.getByText('No conflicts detected').count(), 1);
  await search.fill('SLOW');
  await search.press('Enter');
  await delay(50);
  await search.fill('MSFT');
  await search.press('Enter');
  await page.getByRole('heading', { name: 'MSFT Research brief' }).waitFor();
  await page.getByText('Mildly bullish', { exact: true }).waitFor();
  await delay(1500);
  assert.equal(await page.getByRole('heading', { name: 'MSFT Research brief' }).count(), 1);
  assert.equal(await page.getByText('Mildly bullish', { exact: true }).count(), 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.main-content').evaluate((el) => (el.scrollTop = 0));
  await page.screenshot({ path: `${output}/mobile.png` });
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert(
    await page.locator('.main-content').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  );
  assert(await page.getByRole('button', { name: 'Sign out' }).last().isVisible());
  assert.deepEqual(errors, []);
  console.log(
    'PASS: landing, guide, analysis, chart ranges, keyboard evidence, interruptible range switching, nav, refresh, errors, missing and zero scores, superseded stream, mobile width, legacy style isolation for four views and two modals, retry without force refresh, zero page errors.',
  );
} finally {
  await browser.close();
}
