# Project structure

[Docs](../README.md) › Development

Every folder and file in the repository, one line each.

## At a glance

- **One page of markup:** `index.html`; the section folders hold copies of a small stub.
- **One stylesheet:** `assets/style/styles.css`.
- **Scripts:** `assets/script/`, named `<section>-<block>[-<part>].js`, plus core files with no prefix.
- **Tools:** `scripts/` holds the local server, the version stamper, the sitemap builder and tests.
- **Docs:** `docs/`, with `guide/`, `reference/` and `development/`.

## Top level

| Path | What it is |
|---|---|
| `index.html` | The page shell: every block, form and modal, the CSP and the script order |
| `finance/`, `market/`, `track/`, `setting/` | Section pages; every sub-folder is a block, button or view address holding a stub `index.html` |
| `404.html` | Serves row addresses (`/market/watchlist/<symbol>/`); one inline script, allowed by hash |
| `sw.js` | Service worker, registered only while **Works offline** is on: network first, then the kept files |
| `favicon.svg`, `manifest.json`, `robots.txt`, `sitemap.xml` | Icon, web app manifest, crawler rules, address list |
| `.gitattributes` | Keeps `404.html` and `scripts/hooks/*` LF |
| `assets/style/styles.css` | All styling |
| `assets/images/` | Social preview and touch icon |
| `docs/` | This documentation and the generated `changelog.md` |
| `LICENSE`, `README.md` | Licence and landing page |

## Core scripts

| File | Role |
|---|---|
| `motion.js` | Every animation, behind `window.Motion`: page and form moves, toast, confetti, warning pulse |
| `theme-boot.js` | Before first paint on every page: the system's theme and the sidebar state |
| `page-boot.js` | Before first paint in `index.html`: hub/page classes, service worker registration or removal |
| `config.js` | `CONFIG`: Client ID, template id, Picker key, tab names |
| `auth.js` | Google sign-in and out, token storage, silent redirect renewal, quiet expiry, `ensureAccessToken` |
| `drive.js` | Template copy link, Picker, chosen spreadsheet id, file name |
| `sheets.js` | Sheets API wrapper: batched reads, 401 renew, 429 backoff, cell helpers, tab creation |
| `cache.js` | Numeric-expression evaluator and **Clear cache** |
| `offline.js` | **Works offline**: kept files, the sheet's copy, transactions waiting to be sent |
| `ui-helpers.js` | Shared table, modal, row-button, busy-button, date and `safeHref` helpers |
| `ai.js` | Chat client for Groq or OpenRouter |
| `charts-base.js` | Chart theme, axes, legends, `htmlTooltip`, lazy `upsertChart`, 📤 export |
| `csv.js` | CSV import and export, and the filter engine |
| `gate.js` | Signed-out view, file gate and sign-in state changes |
| `version.js` | `APP_VERSION`, written by `scripts/version.cjs` |
| `app.js` | Boot, `loadDashboard`, summary card, settings, menus, privacy mode, shortcuts |
| `router.js` | Block, button and row addresses, filters in the `#hash`, history steps, drawing a block only once its page is open |
| `page-nav.js` | Hub icons, breadcrumb, ❌ and wide-screen sidebar |
| `section-page.js` | Section stubs only: rebuilds `index.html` and shows one group |

## Finance scripts

| File | Role |
|---|---|
| `finance-chart.js` | Finance Chart data (from Transaction) and renderers: net worth, category trend, breakdowns, allocation |
| `finance-transaction.js` | Transaction log: filters, sorting, paging, edit, bulk actions |
| `finance-account.js` | Account block, formula-preserving edits, transfers |
| `finance-breakdown.js` | Breakdown block: Category and Type rows |
| `finance-recurring.js` | Recurring block: tracked names' next dates, reminder, 🔁 on the transaction form |

## Market scripts

| File | Role |
|---|---|
| `market-insight.js` | Insight panel and AI call |
| `market-data.js` | Only caller of Twelve Data, Alpha Vantage and Finnhub; IndexedDB cache, rate limits |
| `market-math.js` | Pure indicators, trailing stop, risk measures, verdict, alerts |
| `market-portfolio-math.js` | Pure average-cost holdings and daily portfolio series |
| `market-chart.js` | Range buttons and price/gain line charts |
| `market-watchlist.js` | Watch List block and alerts |
| `market-portfolio.js` | Portfolio block: trades, holdings, gain charts, Market Value write |
| `market-stock.js` | Stock block: chart, signals, news, AI read, Analysis history |

## Track and Settings scripts

| File | Role |
|---|---|
| `track-work-time.js` | Work Time block, missed-day detection, reminder |
| `track-work-time-chart.js` | Work Time charts |
| `track-car-service.js` | Car Service block: odometer fit and next services |
| `track-travel.js` | Travel block |
| `track-travel-chart.js` | Travel charts and the world map |
| `track-application.js` | Applications cards |
| `track-leetcode.js` | LeetCode block: solves, progress, heatmap, roadmap, Problems table and filter, Cheat Sheet |
| `track-leetcode-roadmap.js` | NeetCode 250 list, videos and roadmap graph (data only) |
| `track-leetcode-cheatsheet.js` | Cheat Sheet Python constructs (data only) |
| `track-contact.js` | Contacts block |
| `settings.js` | Settings block (Ledger's own keys only), masking, `saveSettingValues` |

## `scripts/`

| File | Role |
|---|---|
| `serve.py` | Local server with GitHub Pages' `404.html` fallback: `python scripts/serve.py 8000` |
| `dev-server.py` | Older fallback server on port 8000; `serve.py` replaces it |
| `version.cjs` | Version from commit messages; writes `version.js` and `docs/changelog.md` |
| `hooks/post-commit` | Runs `version.cjs --hook` after each commit |
| `hooks/commit-msg` | Strips trailer and attribution lines from commit messages |
| `build_sitemap.py` | Writes `sitemap.xml` from the stub folders |
| `build_template.py` | Builds a demo-data template workbook from a local export |
| `test_market_math.mjs` | Node tests for `market-math.js` |
| `test_portfolio_math.mjs` | Node tests for `market-portfolio-math.js` |

## Related

- [Architecture](architecture.md): system, section pages, boot order, modules, tech stack.
- [Versioning](versioning.md): version stamping, hooks and the changelog.
- [Getting started](getting-started.md): template sheet, Google Cloud, `config.js`, local server, API keys.
- [Site map](../reference/site-map.md): every address and its breadcrumb.
