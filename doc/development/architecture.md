# Architecture

[Docs](../README.md) › Development

How Ledger is put together: a static site that talks to Google's APIs straight from the browser, one page shell, and many plain scripts.

## At a glance

- **No server:** GitHub Pages serves static files; the browser calls Google Sheets with the user's own OAuth token.
- **One markup file:** `app.html` holds every block; each page fetches it and shows one group.
- **No build step:** vanilla ES6+ in classic `<script>` tags sharing one global scope, loaded in a fixed order.
- **Sheets is the database:** each user's own copy of the template spreadsheet, reached through `drive.file`.
- **Optional services:** AI and stock data run only with the user's own keys from the `Setting` tab.

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript (ES6+); no framework, no bundler |
| Charts | [Chart.js](https://www.chartjs.org/), [chartjs-chart-geo](https://github.com/sgratzl/chartjs-chart-geo) with [world-atlas](https://github.com/topojson/world-atlas) for the world map |
| Chart export | [html2canvas-pro](https://github.com/yorickshan/html2canvas-pro), loaded on the first 📤 |
| Sign-in | [Google Identity Services](https://developers.google.com/identity) OAuth 2.0 token client (popup); OAuth 2.0 browser redirect for renewal and phone sign-in |
| File choice | [Google Picker API](https://developers.google.com/drive/picker) |
| Data | Google Sheets API v4; Google Drive API v3 for the file name |
| AI | [Groq](https://groq.com/) or [OpenRouter](https://openrouter.ai/) chat completions |
| Stock data | [Twelve Data](https://twelvedata.com), [Alpha Vantage](https://www.alphavantage.co), [Finnhub](https://finnhub.io) |
| Hosting | GitHub Pages |

## System diagram

```mermaid
flowchart TD
    subgraph Browser["Browser: GitHub Pages static site"]
        App["app.html + style.css + asset/script/*.js"]
        Store[("localStorage / IndexedDB<br/>sign-in, preferences, stock prices")]
        App <--> Store
    end
    GIS["Google Identity Services<br/>drive.file, userinfo.email, userinfo.profile"]
    Picker["Google Picker"]
    Sheets["Sheets API v4"]
    Drive["Drive API v3"]
    Sheet[("The user's own Ledger spreadsheet")]
    Opt["Opt-in, user's own keys:<br/>Groq / OpenRouter,<br/>Twelve Data, Alpha Vantage, Finnhub"]

    App -- "token request" --> GIS
    GIS -- "access token" --> App
    App -- "pick spreadsheet" --> Picker
    App -- "Bearer token" --> Sheets
    Sheets --> Sheet
    App -- "file name" --> Drive
    App -.-> Opt
    App -.-> Free
```

- **Every Sheets call:** carries the user's token, which `drive.file` limits to files the app created or the user picked.
- **Public values:** `config.js` is visible to everyone and holds no secrets (see [Security](security.md)).

## Section pages

- **Addresses:** each page is at the root, with its buttons below it (`/transaction/log/`). Finance, Market and Track (`card` in `route.js`) have no page of their own; Setting, a one-block section, skips the block: `/setting/add/`.
- **Stubs:** each address is a folder with a small `index.html` (CSP, `<base>`, title, `theme-boot.js`, `first-read.js`, `route.js`, `motion.js`, `section-page.js`), written by `script/page.cjs` from the root `index.html`; only `<base>`, title and canonical address differ.
- **Loader:** `section-page.js` fetches `app.html`, replays its head, body and scripts into the stub, and hides every group but the one named.
- **One list of pages:** `route.js` names every section, page and button, in screen order; the tiles, sidebar, breadcrumb, titles and stubs all follow it. `display.js` puts the user's own order over it, for the tiles and sidebar. A new page needs an entry there, a panel in `app.html`, a line in the [site map](../reference/site-map.md) and `node script/page.cjs`.
- **Hidden, not removed:** the other groups stay in the DOM, so every renderer finds its elements.
- **Routing:** `router.js` reads the rest of the path from `ledgerSectionPage.route`, opens that block or form, and keeps the address in step.
- **Row addresses:** `/watchlist/<symbol>/`, `/work-time/<date>/` and similar have no folder; GitHub Pages serves `404.html`, which sets `<base>` and loads the loader.
- **Slugs:** lowercase with hyphens ("Home Rent" → `home-rent`), set by `data-route` on panels and buttons.
- **Stacked forms:** each form is a history step, so Back closes the innermost one.
- **Sitemap:** written by `script/page.cjs` too; row addresses stay out.
- **Relative URLs:** the markup and loader use relative URLs, and section pages set canonical and `og:url` from `location`.

## Boot and data flow

```mermaid
flowchart TD
    Head["head: theme-boot.js, first-read.js, route.js, motion.js, section-page.js, page-boot.js<br/>theme, sidebar, home/page classes, first sheet reads"] --> Scripts["App scripts in order<br/>(replayed by section-page.js)"]
    Scripts --> Route["routeDashboard: panel toggles, page nav, router"]
    Route --> Boot["bootDashboard: gate, menus, shortcuts"]
    Boot --> Auth{"Stored token<br/>still valid?"}
    Auth -- no --> Renew{"Signed in here before<br/>and nothing open?"}
    Renew -- yes --> Silent["Silent redirect renewal<br/>(prompt=none, same window)"]
    Silent -- "token" --> File
    Silent -- "Google needs sign-in" --> Out
    Renew -- no --> Out["Signed-out view with 🔑<br/>no popup opens on load"]
    Out -- "🔑 click" --> Consent["Google sign-in"] --> File
    Auth -- yes --> File{"Spreadsheet<br/>chosen?"}
    File -- no --> Gate["File gate:<br/>Get the Template / Select my Ledger"] --> Load
    File -- yes --> Load["loadDashboard: settings + the page's tabs,<br/>batched reads, Promise.allSettled"]
    Load --> Idle(["Interactive"])
    Idle -- "save / delete" --> Write["Sheets write"] --> Reread["Re-read that tab, re-render"] --> Idle
    Idle -- "Refresh" --> Load
```

- **Before first paint:** `theme-boot.js` (every page) sets the system's theme and the sidebar; `page-boot.js` (`app.html`) sets home/page classes, and registers the service worker while **Works offline** is on, or removes it.
- **First reads:** `first-read.js` (every page) asks Google at once for what the page read last time, in one request, so the answers come while the scripts load. The scripts are `defer`, so they download together.
- **The tab's copy:** a page opened again in the same browser tab is drawn at once from the rows last read (`loadFromTabCopy`, `app.js`) while the sheet is read again. Forms, saves and reminders wait for that answer; if the sheet has changed, the page is drawn again.
- **Google's script:** not awaited while a stored token is valid; only the next sign-in needs it.
- **Start-up hooks:** `app.js` registers `routeDashboard` with `ledgerPage.onRoute()` and `bootDashboard` with `ledgerPage.onBoot()`; `section-page.js` runs them once the scripts have loaded.
- **Route first:** `html[data-routing]` hides content until the route step runs, so a reload never shows the whole section before the page.
- **Drawn when shown:** lists and charts go through `renderInBlock(block, name, render)` (`router.js`): a hidden page only remembers its latest render and does it when it opens. A chart whose page has been closed for 30 s gives its canvas back.
- **Loaded on first use:** the map library (Travel), Google's Picker and html2canvas.

## Sign-in

- **On load:** a stored token with over 5 minutes left is used; otherwise, for someone who has signed in on this browser before, the page renews silently (below) before loading anything; failing that it shows signed-out with the 🔑 icon.
- **Expiry:** tokens last about an hour and there is no refresh token (that needs a server-held secret); at expiry the page renews silently if it can, else goes signed-out quietly.
- **Silent redirect renewal:** the page itself goes to Google's authorize endpoint with `prompt=none` and the account's email as `login_hint`, and Google sends it straight back to the app root with a new token in the URL fragment. It runs in the page's own window, so it uses the Google session that window keeps, which usually lasts weeks to months; nothing is shown and no tap is needed.
- **When it runs:** on load, at expiry, and on returning to the app with under 5 minutes left; only on a visible page with no form or dialog open, online, after a sign-in here before.
- **Coming back:** `auth.js` reads the fragment as it loads, removes it from the address and history, checks its `state` against the one this tab sent (kept in `sessionStorage`), stores the token and returns to the page the user was on.
- **When Google says no:** `login_required` and similar stop silent attempts until the next successful sign-in; other errors wait 10 minutes; one tab never tries twice within a minute, so it cannot loop.
- **🔑 on phones and home-screen apps:** signs in by the same redirect (Google's normal screens, consent only the first time) instead of GIS's popup, which there opens a separate browser that often has no Google session and can't hand the token back. On a computer, and on a phone with a form open, the popup stays, so no typing is lost.
- **Across tabs:** signing in on one tab signs in the others through the `storage` event.
- **Before a write:** a capture-phase listener (`setupAuthGatedActions`, `app.js`) awaits a token before any button that opens a form or edits the sheet.
- **Token check:** `ensureAccessToken()` returns a token with over 2 minutes left at once; otherwise it opens sign-in, but only inside a user click.
- **Read-only buttons:** marked `data-no-auth` skip the gate.
- **At save:** a 401 renews the token once and re-sends the same request, so a long-open form still saves.
- **Sign-out:** revokes the token and clears the token, consent flag, account hint, renewal state, chosen spreadsheet and stock cache.

## What each page loads

Every page reads the `Setting` tab first. Reads are batched (see [Data access](data-access.md)).

| Page | Tabs read |
|---|---|
| Home | Statement, Account, Breakdown, Transaction, eTimeSheet, Watchlist, Analysis (glance cards and tile badges) |
| Finance's pages | Statement, Account, Breakdown, Transaction |
| Market's pages | Statement, Account, Breakdown, Transaction, Watchlist, Analysis, Trade |
| Track's pages | Transaction (Car Service), eTimeSheet, Travel, Application, Contact |
| Setting | Setting |

- **Charts:** built lazily by `upsertChart` (`chart-base.js`) once a chart box scrolls into view.
- **Insight:** nothing is computed on load; a mode click builds its preview, and **Send to AI** sends what is on screen.
- **Refresh:** re-reads every range, the tab list included.

## Module map

Scripts load in this order; [Project structure](project-structure.md) has one line per file.

| Layer | Files |
|---|---|
| Head (before paint) | `theme-boot.js`, `first-read.js`, `route.js`, `motion.js`, `section-page.js`, `page-boot.js` |
| External | Google sign-in and Picker (async), Chart.js and chartjs-chart-geo (deferred) |
| Core | `config.js`, `auth.js`, `drive.js`, `sheet.js`, `cache.js`, `offline.js`, `ui-helper.js`, `ai.js` |
| Chart base | `chart-base.js` |
| Charts | `finance-chart.js`, `track-work-time-chart.js`, `track-travel-chart.js` |
| Stock data | `market-data.js`, `market-math.js`, `market-portfolio-math.js`, `market-chart.js` |
| Blocks | `finance-*`, `market-*`, `track-*`, `csv.js`, `setting.js`, `display.js` |
| Insight | `market-insight.js` |
| Shell | `gate.js`, `version.js`, `app.js`, `router.js`, `page-nav.js` |

- **Order matters:** a file may use globals from any file above it at load time, and from any file once boot runs.
- **Pure math:** `market-math.js` and `market-portfolio-math.js` have no DOM code; both have Node tests in `test/`.
- **Animation:** only `motion.js` animates, behind `window.Motion`.

## Related

- [Project structure](project-structure.md): every file, one line each.
- [Data access](data-access.md): Sheets read/write rules, batching, quota, caching.
- [Security](security.md): scopes, secrets, what leaves the browser, CSP, pinned libraries.
- [Configuration](configuration.md): `CONFIG`, `Setting` keys and browser storage.
- [Site map](../reference/site-map.md): every address and its breadcrumb.
- [Navigation](../guide/navigation.md): tiles, sidebar, bottom bar, addresses, forms, motion, shortcuts, offline use.
