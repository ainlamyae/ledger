# Settings

[Docs](../README.md) › Guide

Settings is a section of its own at `/setting/`, opened from its tile on the home page.

## At a glance

- **Where:** the **Settings** tile on the home page, or the sidebar on wide screens.
- **Settings** (`/setting/`): a box for every setting on one page, with one 💾 and a CSV export.
- **Changes apply live:** a saved setting takes effect without a reload.

## Settings

### What it shows

- **Cards:** a name, a box and its unit per line; a blank number box shows its default in gray. Hover a line for what it does.

| Card | Boxes | Keys |
|---|---|---|
| AI | Provider, its API key and text model (only the chosen provider's) | `AI_JSON` |
| Stock Prices | Twelve Data, Alpha Vantage and Finnhub keys | `*_API_KEY` |
| Market | Risk per trade, trailing stop, risk-free rate, Market Value | `MARKET_*`, `PORTFOLIO_WRITE_MARKET_VALUE` |
| Personal | Birth date, sales tax | `PROFILE_JSON`, `TAX_RATE_PCT` |

- **Not here:** `RECURRING_EXPENSES` is edited on [Recurring](finance/recurring.md), `SHOW_AMOUNTS` in the account menu; `INSIGHT_FINANCE_JSON` is the app's own.
- **Only Ledger's keys:** the Setting tab can be shared with another app; its rows are neither shown nor changed here.
- **Shared with Health:** both apps use `AI_JSON` and `PROFILE_JSON`, and each keeps the fields it doesn't know. An older sheet's own rows are merged into them once, and deleted after the new row is read back.
- **Secrets:** `AI_JSON`'s keys and any key ending in `API_KEY`, `_TOKEN` or `_SECRET` are hidden until 👁️, each with a link to get one. With **Amounts** off, every box is hidden.

### Actions

- **💾 Save** writes only the boxes you changed; clearing a box goes back to its default.
- **By address:** `/setting/add/` and `/setting/<key>/` still open a form for one key, with its note.
- **Export Transactions:** downloads every transaction as CSV, whatever the filters.

### Rules & calculations

- **Notes fill themselves:** a blank Note is filled with the app's default note for that key on save and on load.
- **Insight's answer** used to be two rows, `FINANCIAL_INSIGHT_LAST_*`; the JSON row is written from them once, and they stay in the sheet, unread and unlisted.
- **Obsolete keys** are removed from the tab on load.
- **AI provider:** Groq (default) or OpenRouter, each with its own key and models.
  - **Models:** JSON with a `"text"` model; the box writes it and keeps any other model in the row.
  - **Example:** `{"text": "openai/gpt-oss-120b"}`; no model is built in.
  - **Errors:** a missing or invalid JSON shows an error naming the setting to fix.

## Data

| Tab | Columns used |
|---|---|
| Setting | Key, Value, Notes |

- **Columns in full:** see the [data model](../reference/data-model.md).

## Code

| File | Role |
|---|---|
| `assets/script/settings.js` | Settings boxes, form, default notes and secret masking |
| `assets/script/csv.js` | Export Transactions |

## Related

- [Navigation](navigation.md): the sidebar, account menu and Amounts switch.
- [Configuration](../development/configuration.md): what each setting key does.
- [Data model](../reference/data-model.md): every sheet tab, column by column.
