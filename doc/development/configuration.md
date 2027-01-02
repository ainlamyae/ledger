# Configuration

[Docs](../README.md) › Development

Every place Ledger reads configuration from: `config.js`, the `Setting` tab, and what it keeps in the browser.

## At a glance

- **`config.js`:** the OAuth Client ID, the template spreadsheet, the Picker key and every tab name; none are secrets.
- **`Setting` tab:** per-user keys and preferences, edited in Setting; API keys live only here.
- **Browser storage:** sign-in, the chosen spreadsheet and view preferences. Sheet rows stay only in the open tab, or on the device while **Works offline** is on.
- **Stock prices:** kept in IndexedDB, cleared on sign-out.

## `config.js`

| Key | What it holds |
|---|---|
| `CLIENT_ID` | OAuth 2.0 Client ID (Web application) from Google Cloud |
| `TEMPLATE_SPREADSHEET_ID` | Drive id of the link-shared template that new users copy |
| `PICKER_API_KEY` | API key for Google Picker, restricted to the Picker API and your origins |
| `SHEETS` | Tab names, below; every range is built from these, so a rename is one line |

## Tab names (`CONFIG.SHEETS`)

| Key | Tab | Notes |
|---|---|---|
| `TRANSACTIONS` | `Transaction` | |
| `REPORT` | `Statement` | Formula-driven; read only |
| `BALANCE`, `ACCOUNTS` | `Account` | Same tab: `D1` net worth and the account rows |
| `INSIGHT` | `Breakdown` | Formula-driven spend; the app edits Category and Type and keeps the formulas |
| `WORK_TIME` | `eTimeSheet` | |
| `CONTACTS` | `Contact` | |
| `SETTINGS` | `Setting` | |
| `TRAVEL` | `Travel` | |
| `APPLICATIONS` | `Application` | |
| `WATCHLIST` | `Watchlist` | Created on the first save |
| `TRADES` | `Trade` | Created on the first save |
| `STOCK_ANALYSIS` | `Analysis` | Created on the first save |

## Setting keys for developers

The `Setting` tab holds every personal preference; the list is in [Setting](../guide/setting.md). These are the ones a developer meets first.

| Key | Default | Meaning |
|---|---|---|
| `AI_JSON` | `groq` | `{"provider": "groq", "groq": {"api_key": "…", "models": {"text": "…"}}, "openrouter": {…}}`: the provider, and each one's key and models |
| `TWELVE_DATA_API_KEY` | — | US stock prices, search, USD/CAD |
| `ALPHA_VANTAGE_API_KEY` | — | TSX and TSXV prices |
| `FINNHUB_API_KEY` | — | Market news |
| `MARKET_RISK_PCT` | 1 | % of Investment accounts risked per trade (Position Size) |
| `MARKET_ATR_MULT` | 4 | Trailing stop distance below the 22-day highest close, in ATR14s |
| `MARKET_RISK_FREE_PCT` | 0 | Yearly risk-free rate for Sharpe and Sortino |
| `PORTFOLIO_WRITE_MARKET_VALUE` | 0 | 1 shows Portfolio's 🔄 **Update Market Value** |
| `LEDGER_DISPLAY_JSON` | — | Which cards and icons the home page shows, the icons' order and how many a row; blank for the app's own |

- **Masking:** any key ending `_API_KEY`, `_TOKEN` or `_SECRET` is hidden in Setting until its 👁️.
- **Where to get keys:** see [Getting started](getting-started.md).

## Browser storage

`localStorage` unless noted; every key starts `ledger_`.

| Key | Set by | Contents |
|---|---|---|
| `ledger_token` | `auth.js` | `{ token, expiresAt }`, shared by every open tab |
| `ledger_consented` | `auth.js` | `'1'` once consent is given; cleared on sign-out |
| `ledger_account_hint` | `auth.js` | The signed-in email, sent as `login_hint` on renewal; cleared on sign-out |
| `ledger_silent_renew_block` | `auth.js` | `{ at, signInRequired }` after a failed silent renewal; cleared by any sign-in |
| `ledger_auth_redirect` | `auth.js` | `sessionStorage`: `{ state, returnTo, silent, startedAt }` for the redirect in flight |
| `ledger_silent_renew_at` | `auth.js` | `sessionStorage`: when this tab last tried a silent renewal (loop guard) |
| `ledger_spreadsheet_id` | `drive.js` | The chosen spreadsheet's Drive id; cleared on sign-out |
| `ledger_first_reads_<page>` | `sheet.js` | Which sheet ranges the page read last time; cleared on sign-out |
| `ledger_tab_copy_*` | `offline.js` | `sessionStorage`: the rows this browser tab last read, without API keys; gone with the tab or on sign-out |
| `ledger_side_nav` | `page-nav.js` | `'closed'` when the wide-screen sidebar is collapsed |
| `ledger_display` | `display.js` | The device's copy of `LEDGER_DISPLAY_JSON`, for the right cards and icons before settings load; cleared on sign-out |
| `ledger_switches` | `app.js` | Last known Amounts switch, for use before settings load |
| `ledger_offline` | `offline.js` | `'1'` while **Works offline** is on; cleared on sign-out |
| `ledger_offline_transactions` | `offline.js` | Transactions waiting to be sent; cleared on sign-out |
| `ledger_offline_files` | `offline.js` | `{ version, at }` of the kept app files |
| `ledger_offline_reload_at` | `offline.js` | `sessionStorage`: last automatic reload after coming back online (loop guard) |
| `ledger-app`, `ledger-sheet` | `offline.js` | Cache Storage: the app's files and the sheet's copy, only while **Works offline** is on |
| `ledger_last_reminder_notified` | `track-work-time.js` | Date the Work Time notification last fired |
| `ledger_last_car_service_notified` | `track-car-service.js` | Date the car-service notification last fired |
| `ledger_last_recurring_notified` | `finance-recurring.js` | Date the Recurring notification last fired |
| `ledger_market_symbol` | `market-watchlist.js`, `market-stock.js` | The stock last shown on Stock |
| `ledger_portfolio_range`, `ledger_analysis_range` | `market-portfolio.js`, `market-stock.js` | Last chart range on Portfolio and Market |
| `ledger_market_quota` | `market-data.js` | Today's call counts per stock service; cleared with the price cache |
| `ledger_motion_from` | `motion.js` | `sessionStorage`: the page just left, for the page-change motion |
| `ledger-market` | `market-data.js` | IndexedDB database of stock prices and news; cleared on sign-out and **Clear cache** |

## Related

- [Getting started](getting-started.md): template sheet, Google Cloud, `config.js`, local server, API keys.
- [Data access](data-access.md): Sheets read/write rules, batching, quota, caching.
- [Security](security.md): scopes, secrets, what leaves the browser, CSP, pinned libraries.
- [Data model](../reference/data-model.md): every sheet tab, column by column.
- [Setting](../guide/setting.md): every key, by tab.
