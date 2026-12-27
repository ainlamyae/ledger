# Data model

[Docs](../README.md) › Reference

Every tab of the Google Sheet behind Ledger, column by column.

## At a glance

- **One sheet per user:** cloned from the template; tab names live only in `CONFIG.SHEETS` (`config.js`).
- **Finance:** Transaction, Account, Statement, Breakdown, Watchlist, Trade, Analysis.
- **Track and Settings:** eTimeSheet, Travel, Application, LeetCode, Contact, Setting.
- **Read and write rules:** typed text stays as typed, columns found by header, appends after the last data row; see [Data access](../development/data-access.md).

## Tab index

| `CONFIG.SHEETS` key | Tab | Created by | Used by |
|---|---|---|---|
| `TRANSACTIONS` | `Transaction` | Template | Finance › Transaction, Chart, Car Service |
| `REPORT` | `Statement` | Template (formulas) | Finance summary cards and charts |
| `BALANCE`, `ACCOUNTS` | `Account` | Template | Finance › Account, net worth |
| `INSIGHT` | `Breakdown` | Template (formulas) | Finance › Breakdown, Type donuts, category list |
| `WORK_TIME` | `eTimeSheet` | Template | Track › Work Time |
| `CONTACTS` | `Contact` | You (add tab) | Track › Contact |
| `SETTINGS` | `Setting` | You (optional) | Every setting key |
| `TRAVEL` | `Travel` | Template | Track › Travel |
| `APPLICATIONS` | `Application` | Template | Track › Application |
| `LEETCODE` | `LeetCode` | The app | Track › LeetCode |
| `WATCHLIST` | `Watchlist` | The app | Finance › Watch List, Market's stock picker |
| `TRADES` | `Trade` | The app | Finance › Portfolio |
| `STOCK_ANALYSIS` | `Analysis` | The app | Finance › Market |

## Transaction

- **Rows:** one per transaction, header in row 1, data from row 2 (`A2:F`).
- **Type:** the sign of Amount alone decides income (positive) or expense (negative).

| Column | Type | Notes |
|---|---|---|
| A — Date | Date | ISO; written `USER_ENTERED` so Statement's formulas see a real date |
| B — Account | Text | A name from `Account` column A |
| C — Payee | Text | Merchant, person or institution |
| D — Category | Text | A category from `Breakdown` column A (the form also accepts new ones) |
| E — Description | Text | Optional; a `Type - ` prefix feeds the Type donuts; `@12345km` feeds Car Service |
| F — Amount | Number | Positive income, negative expense; a typed formula is kept unless the amount changes |

## Account

- **Layout:** `D1` holds net worth (e.g. `=ROUND(SUM(D3:D100),2)`), row 2 the header, accounts from row 3 (`A3:F`).
- **Formulas survive an edit:** the form reads each cell as a formula and sends it back unchanged unless you edit it.
- **Typed formulas:** `=` plus plain arithmetic is evaluated and stored as a number; any other `=` text is stored as a formula.
- **Reconciliation:** `D1` minus Statement's last Cumulative value; non-zero means a balance or a transaction is wrong.

| Column | Type | Notes |
|---|---|---|
| A — Account | Text | Account name; the Transaction form's account list |
| B — Institute | Text | Institution |
| C — Type | Text | `Cash`, `Chequing`, `Saving`, `Credit`, `Investment`, `Person`, `Other`, … |
| D — Balance | Number | Book balance that ties out to transaction history |
| E — Market Value | Number, optional | Cash-out value where it differs; blank shows `—`; never in a formula |
| F — Payment Day | Number, optional | Day of month (1–31) a negative balance is paid; drives the red `Pay <n>d` badge |

- **`Pay <n>d` badge:** shows for 3 days after the Payment Day when the balance is still below 0 and nothing came in since the previous one.

## Statement

- **Formula-driven:** `SUMIFS` over Transaction, one row per month, row 1 the header (read as `A1:ZZ149`).

| Column | Contents |
|---|---|
| A | Month label |
| B | Income |
| C | Expenses |
| D onward | One column per `Breakdown` category, matched by header name |
| Second-to-last | Saved (income − expenses) |
| Last | Cumulative savings |

- **Category columns:** matched by name; `Income` and `Expenses` are skipped even if Breakdown lists them.
- **Saved and Cumulative:** always the last two columns, so a new category column can't break them.
- **Quarter average:** the summary cards average the 3 rows before the active month.

## Breakdown

- **Formula-driven:** per-category, per-type spend; data from row 2 (`A2:F`). The Chart page reads only its Category and Type names.
- **Category list:** column A is the app-wide category list.
- **Types:** a free-text prefix on Transaction's Description, not a Transaction column.
- **Blank Type row:** the category's overall total (the "Untyped" remainder).

| Column | Contents |
|---|---|
| A — Category | Category name |
| B — Type | Type prefix, or blank for the total |
| C — Last Month | Formula |
| D — Last Quarter | Formula |
| E — Last Year | Formula |
| F — Lifelong | Formula |

## eTimeSheet

- **Rows:** one per logged day, data from row 2 (`A2:H`).
- **Holiday:** a weekday with a Task but no times; a weekday with neither is a missed entry.

| Column | Notes |
|---|---|
| A — Company | Text |
| B — Date | Date |
| C — Day | Weekday name |
| D — Start | `HH:MM` |
| E — End | `HH:MM` |
| F — Break | Minutes |
| G — Duration | Hours worked |
| H — Task | Note; a holiday's name |

## Contact

- **Rows:** one per contact, data from row 2 (`A2:U`), written `RAW`.
- **Starting point:** `scripts/merge_contacts.py` builds a deduplicated list to paste in.

| Columns | Fields |
|---|---|
| A–C | First, Middle, Last |
| D–F | Prefix, Tags, Birthday |
| G–I | Phone 1, Phone 2, Phone 3 |
| J–K | Email 1, Email 2 |
| L–P | Street, City, Region, Postal, Country |
| Q–T | Website, LinkedIn, Telegram, Telegram 2 |
| U | Note |

## Travel

- **Rows:** one per movement, data from row 2 (`A2:H`), written `RAW`.
- **Stays:** each Arrival pairs with its next Departure; an open final Arrival counts up to today.

| Column | Notes |
|---|---|
| A — Country/City | Place |
| B — Port | Airport, station or crossing |
| C — Type | `Arrival` or `Departure` |
| D — Via | Carrier or route |
| E — Date | Date |
| F — Time | `HH:MM` |
| G — Reason | Text |
| H — Detail | Text |

## Application

| Column | Notes |
|---|---|
| A — Delay | Number of days (0 shows nothing) |
| B — Date | Date |
| C — Action | Status text |
| D — Type | Set on an application's first row |
| E — App Number | Set on an application's first row |

- **Grouping:** a row with Type and App Number starts an application; the rows under it are its status updates.
- **Footer:** rows whose Action says "Total" are footer formulas and skipped.
- **New applications:** inserted at row 2 so the footer formulas shift down intact.

## LeetCode

- **Rows:** one per solve, written `RAW`; columns found by header, a missing one added after the last used column.
- **Roadmap:** the LeetCode link (or Problem name) ticks the problem off the NeetCode 250 roadmap.

| Header | Notes |
|---|---|
| Date | Date solved |
| Problem | Problem name |
| Category | Roadmap category, e.g. Arrays & Hashing |
| Difficulty | `Easy`, `Medium`, `Hard` |
| LeetCode | Problem link |
| NeetCode Page | Link; an old `NeetCode Video` header is renamed on the next save |
| YouTube Video | Link |
| Duration | The video's minutes; an old `Video Minutes` header is renamed on the next save |
| Notes | Text |

## Watchlist

| Column | Notes |
|---|---|
| A — Symbol | `AAPL`, `SHOP.TO` (TSX) or `XYZ.V` (TSXV) |
| B — Name | Company name |
| C — Exchange | Listing exchange |
| D — Currency | Trading currency |
| E — Notes | Text |
| F — Alerts | JSON of alert rules and dismissals (`RAW`); blank when none |

## Trade

- **Rows:** one per trade, written `RAW`.
- **Split:** Quantity is the ratio (new ÷ old) and Price is blank.

| Column | Notes |
|---|---|
| A — Date | Date |
| B — Account | Account name |
| C — Symbol | Ticker |
| D — Action | `Buy`, `Sell` or `Split` |
| E — Quantity | Shares, or the split ratio |
| F — Price | Per share |
| G — Fees | Commission |
| H — Currency | Trade currency |
| I — Notes | Text |
| J — FX to CAD | Rate on the day; 1 for CAD |

## Analysis

- **Append-only:** the newest row per Symbol is the one Market shows.

| Column | Notes |
|---|---|
| A — Date | Analysis date |
| B — Symbol | Ticker |
| C — Verdict | Signal |
| D — Score | Number |
| E — Close | Closing price |
| F — Stop | Trailing stop |
| G — Report | Full text |

## Setting

- **Columns:** A Key, B Value, C Notes (Notes is never read), data from row 2 (`A2:C`).
- **Optional:** a missing tab or row falls back to the built-in default.
- **Written `RAW`:** a computed value round-trips exactly.
- **Shared:** rows Ledger doesn't use are left as they are and not shown in Settings.
- **Keys:** every key, its default and its page are listed in [Configuration](../development/configuration.md).

## Related

- [Data access](../development/data-access.md): Sheets read/write rules, batching, quota, caching.
- [Configuration](../development/configuration.md): `CONFIG`, `Setting` keys and browser storage.
- [Conventions](conventions.md): names, units, dates and hover format.
