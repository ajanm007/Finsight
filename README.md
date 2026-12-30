<p align="center">
  <img src="frontend/public/finsight.svg" width="58" height="58" alt="FinSight mark" />
</p>
<h1 align="center">FinSight</h1>
<p align="center"><strong>Research a stock. See both sides.</strong></p>
<p align="center">
  An agentic equity research workspace that turns market data, news and filings<br />
  into an inspectable bull-and-bear brief, without hiding conflicting evidence.
</p>
<p align="center">
  <a href="https://github.com/ajanm007/Finsight/actions/workflows/ci.yml"><img src="https://github.com/ajanm007/Finsight/actions/workflows/ci.yml/badge.svg" alt="GitHub Actions CI" /></a>
  <a href="#run-locally"><img src="https://img.shields.io/badge/Python-3.11%2B-35423b?logo=python&logoColor=white" alt="Python 3.11 or newer" /></a>
  <a href="#run-locally"><img src="https://img.shields.io/badge/React-FastAPI-e6ba79?labelColor=161817" alt="React and FastAPI" /></a>
</p>
<p align="center">
  <a href="#try-the-fixture"><strong>Try without API keys</strong></a> ·
  <a href="#run-locally">Run locally</a> ·
  <a href="#how-it-works">Architecture</a> ·
  <a href="#evaluation-and-limits">Evaluation &amp; limits</a>
</p>

<p align="center">
  <a href="docs/images/research-dashboard.png"><img src="docs/images/research-dashboard.png" width="100%" alt="FinSight research dashboard showing a synthetic NVDA price series, supporting and opposing signals, an explicit conflict warning, and confidence scores." /></a>
</p>
<p align="center">
  <sub>Actual UI capture from the <a href="frontend/scripts/research-smoke.mjs">synthetic browser fixture</a>. All displayed prices, signals, scores and source responses are test data, not live market research.</sub>
</p>

## Try the fixture

Reproduce the screenshots and exercise the frontend with the committed browser test. The script supplies a **synthetic** local session, market responses and SSE stream; it intercepts remote requests. No Supabase account, provider API keys, live model calls or running Python backend are needed for this path. Installing dependencies and the browser initially requires internet access.

Use Node.js 20.19+, 22.13+ or 24+ (current toolchain requirements) and a POSIX shell.

```bash
git clone https://github.com/ajanm007/Finsight.git
cd Finsight/frontend
npm ci
npx playwright install chromium --only-shell

# Terminal 1: build and serve locally
VITE_SUPABASE_URL=https://fixture.supabase.co \
VITE_SUPABASE_ANON_KEY=test-local-only npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

```bash
# Terminal 2: from Finsight/frontend, while the preview is running
SCREENSHOT_DIR=/tmp/finsight-ui-smoke node scripts/research-smoke.mjs
```

The test opens the real application, supplies the fixture responses, checks the research and navigation flows (including mobile width and interrupted requests), and saves four PNGs. If the browser lacks system dependencies, install the Playwright-recommended dependencies for your OS. The synthetic credentials are **only** for the intercepted test; visiting the preview outside that script isn't an authenticated demo. Stop the preview with Ctrl+C when finished.

## Evidence before interpretation

A summary alone can bury disagreements between sources. FinSight separates supporting evidence from opposing evidence and lets you inspect the individual signals before reading the synthesis.

- **Research automatically.** Given a ticker, the router selects relevant tools, runs independent requests in parallel and streams progress to the workspace.
- **See where evidence disagrees.** Compare sentiment, technical indicators, fundamentals and filings; explicit conflicts remain visible.
- **Know what was actually available.** Source statuses distinguish available, cached and unavailable data; the algorithmic confidence (including source freshness and conflict penalties) and bull-case score are displayed separately. Neither score is a calibrated probability of a future return.
- **Keep and compare briefs.** Save a watchlist, inspect research history and signals, compare reports, export Markdown, and track eligible directional outcomes.

<p align="center">
  <a href="docs/images/evidence-detail.png"><img src="docs/images/evidence-detail.png" width="100%" alt="Expanded synthetic RSI evidence displays the value, threshold and source; the research view also shows source availability and the separate synthesis." /></a>
</p>
<p align="center"><sub>Inspect a signal's underlying evidence instead of relying on its headline. Same synthetic fixture.</sub></p>

<details>
<summary>See the welcome screen and narrow-screen layout</summary>

<p align="center">
  <a href="docs/images/welcome.png"><img src="docs/images/welcome.png" width="100%" alt="FinSight welcome screen with local ticker search and example ticker buttons." /></a>
</p>
<p align="center">
  <a href="docs/images/mobile.png"><img src="docs/images/mobile.png" width="320" alt="FinSight research dashboard at a 390-pixel viewport, with the chart and evidence cards stacked vertically." /></a>
</p>

</details>

## How it works

```mermaid
flowchart TD
    User["Ticker search / Supabase session"] --> UI["React research workspace"]
    UI -->|"REST / streaming"| API["FastAPI"]
    API --> Router["Select tools + parallel execution"]
    Router --> Markets["Prices, fundamentals, technicals"]
    Router --> Filings["SEC filings, news, earnings"]
    Router --> Other["NSE, StockTwits and retrieval"]
    Filings --> Sentiment["FinBERT sentiment"]
    Filings --> Memory[("ChromaDB memory")]
    Memory --> Other
    Markets --> Evidence["Evidence + conflicts"]
    Filings --> Evidence
    Other --> Evidence
    Sentiment --> Evidence
    Evidence --> Scores["Algorithmic scores + synthesis"]
    Scores --> Brief["Bull vs Bear brief"]
    Brief --> Store[("SQLite cache, history, eval")]
    Brief -->|"SSE progress + brief"| UI
```

| Layer | Implementation |
| --- | --- |
| Agent | Async Python/FastAPI orchestration; Gemini, Groq or local Hugging Face inference, with a deterministic fallback when generation is unavailable. |
| Market data | yfinance (price, fundamentals, technicals), SEC EDGAR (10-K/10-Q), Tavily and NewsAPI (news), Finnhub (earnings/insider), StockTwits and NSE India. Tool selection depends on the ticker and provider availability. |
| Sentiment | FinBERT, either local inference or Hugging Face Inference API. |
| Memory | ChromaDB with MiniLM embeddings for semantic document retrieval; SQLite WAL for caches, research history, watchlist and evaluation. Cache fallback is source-dependent. |
| Workspace | React/Vite, authenticated session via Supabase, SSE analysis progress, signal feed, watchlist, evaluation leaderboard, reports and Markdown export. |
| API controls | JWT validation, fail-closed protection when auth is unconfigured, request rate limiting and generic internal-error responses. See the [deployment boundary](#evaluation-and-limits). |

## Run locally

For actual research rather than the synthetic UI fixture, use a dedicated Supabase project and configure the data/model providers that you intend to call. This path may make external API requests, download model weights and incur provider charges; eligibility and limits depend on your own accounts.

**Prerequisites:** Python 3.11+, the Node.js versions above, a Supabase project with HS256 JWT signing compatible with the current backend, and credentials for whichever external services you use.

From the repository root:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
# On Windows use the activation command for your shell.
pip install -r requirements.txt
cp .env.example .env
```

Review [backend/.env.example](backend/.env.example) and fill in only the relevant credentials. Set the database path explicitly (or remove the empty DB_PATH line to use the code default), and keep auth enabled:

```dotenv
LLM_PROVIDER=gemini
GEMINI_API_KEY=your_key_here
SEC_USER_AGENT=FinSight you@example.com
DB_PATH=data/finsight.db
SUPABASE_JWT_SECRET=your_hs256_jwt_secret
AUTH_DISABLED=false
SENTIMENT_BACKEND=local
```

Use `GROQ_API_KEY`, `HF_TOKEN`, `TAVILY_API_KEY`, `NEWSAPI_KEY` and `FINNHUB_API_KEY` as needed. `LLM_PROVIDER=fallback` bypasses model generation, **not** the data tools. For low-RAM setups, [requirements-api.txt](backend/requirements-api.txt) is a smaller dependency set when using `SENTIMENT_BACKEND=api` with an authorized Hugging Face token; the local vector-memory feature is not equivalent on that build. Keep credentials out of Git, and use an actual contact address in the SEC user agent.

Run the backend on loopback:

```bash
# From backend/, with the virtual environment active
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

In another terminal:

```bash
cd frontend
npm ci
```

Create `frontend/.env` with the corresponding public Supabase client values (not the service-role key or JWT secret):

```dotenv
VITE_SUPABASE_URL=your_project_url
VITE_SUPABASE_ANON_KEY=your_anon_key
VITE_API_URL=
```

```bash
npm run dev -- --host 127.0.0.1
```

Open <http://127.0.0.1:5173>, sign in with your configured project and search for a ticker. The dev server proxies backend requests to port 8000. Use `VITE_API_URL` only when you intentionally configure a separate backend origin.

<details>
<summary>REST and streaming endpoints</summary>

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/analyze` | Run the agent and return a brief |
| GET | `/stream/{ticker}` | SSE tool progress and final brief |
| GET | `/brief/{ticker}` | Latest cached brief |
| GET | `/briefs/history` | Brief history |
| GET | `/briefs/{ticker}/all` | Briefs for a ticker |
| GET | `/briefs/id/{id}` | Brief by ID |
| GET | `/watchlist` | Watchlist with summaries |
| POST | `/watchlist` | Add ticker |
| DELETE | `/watchlist/{ticker}` | Remove ticker |
| PATCH | `/watchlist/{ticker}` | Update ticker notes |
| PUT | `/watchlist/reorder` | Reorder watchlist |
| GET | `/eval/leaderboard` | Aggregate signal evaluation |
| GET | `/eval/details` | Evaluated signal history |
| POST | `/eval/run` | Evaluate eligible briefs |
| GET | `/search` | Ticker autocomplete (Finnhub key needed) |
| GET | `/health` | Health and active provider configuration |

Interactive API docs: <http://127.0.0.1:8000/docs> while the backend is running.

</details>

## Evaluation and limits

The [evaluation layer](backend/eval/evaluator.py) revisits saved briefs after at least five business days (weekends excluded, holidays not modelled), using the available price at evaluation time. Neutral signals and moves under 1% are skipped. Eligible directional calls are marked correct if the move is in the signaled direction. This is simple signal tracking, **not** a controlled trading backtest or a guarantee of profitable returns; it does not establish predictive calibration, out-of-sample accuracy, trading costs or exact five-session returns.

**Deployment boundary:** FinSight is a single-user research and portfolio project, not a production multi-tenant financial service. Supabase tokens authenticate callers, but the current SQLite watchlist/cache/brief data are shared across authenticated users; there is no per-user tenant isolation. Keep the backend local/private, do not expose it to untrusted users, and do not use it for confidential research until that is resolved. If auth is enabled and its secret is missing, protected routes fail closed; never enable `AUTH_DISABLED` for a reachable deployment.

Financial outputs are informational research signals, not investment advice. Data availability, quality and freshness depend on upstream sources. [render.yaml](render.yaml) is a deployment blueprint, not evidence of a running or production-ready service. No live demo or verified public deployment is linked here.

## Project status

- [x] Agent routing, source collection, conflict detection and confidence scoring
- [x] Cache and semantic-memory fallback
- [x] SSE research workspace, Supabase sign-in, history and report export
- [x] Directional signal tracking
- [ ] Per-user data isolation and production deployment validation
- [ ] Public hosted demo

### Develop and verify

```bash
# From frontend/
npm test
npm run build
```

```bash
# From backend/, with development dependencies installed
python -m pytest tests/ -v
```

The [CI workflow](.github/workflows/ci.yml) runs backend tests and frontend tests/build; lint is currently non-blocking. See [frontend/DESIGN.md](frontend/DESIGN.md) for workspace design decisions and the [fixture script](frontend/scripts/research-smoke.mjs) for screenshot provenance.

---

<p align="center"><sub>Built for inspectable equity research. If you're exploring similar agent systems, follow the repository or open an issue with reproducible feedback.</sub></p>
