# Project structure

[Docs](../README.md) › Development

Every folder and file in the repository, one line each.

## At a glance

- **One page of markup:** `app.html`; `index.html` and the page folders are small stubs that load it.
- **One list of pages:** `asset/script/route.js`; `script/page.cjs` writes everything that follows from it.
- **One stylesheet:** `asset/style/style.css`.
- **Scripts:** `asset/script/`, named `<section>-<block>[-<part>].js`, plus core files with no prefix.
- **Tools:** `script/` holds the local server, the page writer and the version stamper; `test/` the tests.
- **Docs:** `doc/`, with `guide/`, `reference/` and `development/`.

## Top level

| Path | What it is |
|---|---|
| `app.html` | The markup: every block, form and modal, and the script order |
| `index.html` | The home page's stub, and the pattern for every page's |
| `chart/`, `transaction/`, … `setting/` | One folder per page, form or view address, each a stub written by `script/page.cjs` |
| `404.html` | Serves row addresses (`/watchlist/<symbol>/`); one inline script, allowed by hash |
| `sw.js` | Service worker, registered only while **Works offline** is on: network first, then the kept files |
| `favicon.svg`, `manifest.json`, `robots.txt`, `sitemap.xml` | Icon, web app manifest, crawler rules, address list |
| `.gitattributes` | Keeps `404.html` and `script/hook/*` LF |
| `asset/style/style.css` | All styling |
| `asset/image/` | Social preview and touch icon |
| `doc/` | This documentation and the generated `changelog.md` |
| `copyright/` | The Copyright page, which shows `LICENSE.md` |
| `LICENSE.md`, `README.md` | License and landing page |

## Core scripts

| File | Role |
|---|---|
| `motion.js` | Every animation, behind `window.Motion`: page and form moves, toast, confetti, warning pulse |
| `theme-boot.js` | Before first paint on every page: the system's theme and the sidebar state |
| `first-read.js` | In every page's head: asks Google for the page's sheet reads before the other scripts load |
| `route.js` | The one list of pages: address, name, icon, tint, buttons |
| `page-boot.js` | Before first paint in `app.html`: home/page classes, service worker registration or removal |
| `config.js` | `CONFIG`: Client ID, template id, Picker key, tab names |
| `auth.js` | Google sign-in and out, token storage, silent redirect renewal, quiet expiry, `ensureAccessToken` |
| `drive.js` | Template copy link, Picker, chosen spreadsheet id, file name |
| `sheet.js` | Sheets API wrapper: batched reads, 401 renew, 429 backoff, cell helpers, tab creation |
| `cache.js` | Numeric-expression evaluator and **Clear cache** |
| `offline.js` | **Works offline**: kept files, the sheet's copy, transactions waiting to be sent |
| `ui-helper.js` | Shared table, modal, row-button, busy-button, date and `safeHref` helpers |
| `ai.js` | Chat client for Groq or OpenRouter |
| `chart-base.js` | Chart theme, axes, legends, `htmlTooltip`, lazy `upsertChart`, 📤 export |
| `csv.js` | CSV import and export, and the filter engine |
| `gate.js` | Signed-out view, file gate and sign-in state changes |
| `version.js` | `APP_VERSION`, written by `script/version.cjs` |
| `app.js` | Boot, `loadDashboard`, summary card, settings, menus, privacy mode, shortcuts |
| `router.js` | Block, button and row addresses, history steps, drawing a block only once its page is open |
| `page-nav.js` | Home's icons, breadcrumb, ❌ and wide-screen sidebar |
| `section-page.js` | Every stub: rebuilds `app.html` and shows home or one section |
| `copyright.js` | The Copyright page: shows `LICENSE.md` |

## Finance scripts

| File | Role |
|---|---|
| `finance-chart.js` | Finance Chart data (from Transaction; net worth from Statement) and renderers: net worth, category trend, breakdowns, allocation |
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

## Track and Setting scripts

| File | Role |
|---|---|
| `track-work-time.js` | Work Time block, missed-day detection, reminder |
| `track-work-time-chart.js` | Work Time charts |
| `track-car-service.js` | Car Service block: odometer fit and next services |
| `track-travel.js` | Travel block |
| `track-travel-chart.js` | Travel charts and the world map |
| `track-application.js` | Applications cards |
| `track-contact.js` | Contacts block |
| `display.js` | Which cards and icons home shows, the icons' order, and their lists on Setting |
| `setting.js` | Setting block (Ledger's own keys only), masking, `saveSettingValues` |

## `script/`

| File | Role |
|---|---|
| `serve.py` | Local server with GitHub Pages' `404.html` fallback: `python script/serve.py 8000` |
| `dev-server.py` | Older fallback server on port 8000; `serve.py` replaces it |
| `version.cjs` | Version from commit messages; writes `version.js` and `doc/changelog.md` |
| `hook/post-commit` | Runs `version.cjs --hook` after each commit |
| `hook/commit-msg` | Strips trailer and attribution lines from commit messages |
| `page.cjs` | From `route.js`: the page folders, `404.html`'s list and hash, `sitemap.xml`, the names in `app.html`; `--check` only compares |
| `build_template.py` | Builds a demo-data template workbook from a local export |

## `test/`

| File | Role |
|---|---|
| `app.mjs` | Drives the app in headless Chrome: every page, old addresses, the home page's cards and icons, saves, the tab's copy, offline use, phone width |
| `fake-google.js` | Stands in for Google's sign-in and Sheets |
| `sample-sheet.js` | The made-up sheet the tests start from |
| `market-math.mjs` | Node tests for `market-math.js` |
| `portfolio-math.mjs` | Node tests for `market-portfolio-math.js` |

## Related

- [Architecture](architecture.md): system, section pages, boot order, modules, tech stack.
- [Versioning](versioning.md): version stamping, hooks and the changelog.
- [Getting started](getting-started.md): template sheet, Google Cloud, `config.js`, local server, API keys.
- [Site map](../reference/site-map.md): every address and its breadcrumb.
