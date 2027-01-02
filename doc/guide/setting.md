# Setting

[Docs](../README.md) › Guide

The page at `/setting/` for every preference, API key and what the home page shows.

## At a glance

- **Where:** the **Setting** tile on the home page, or the sidebar on wide screens.
- **One page:** a box for every setting, with one 💾 and a CSV export.
- **Home page:** tick which cards and icons show, and move the icons.
- **Changes apply live:** a saved setting takes effect without a reload.

## Setting

### What it shows

- **Cards:** a name, a box and its unit per line; a blank number box shows its default in gray. Hover a line for what it does.

| Card | Boxes | Keys |
|---|---|---|
| Home Card | The home page's cards: tick to show | `LEDGER_DISPLAY_JSON` |
| Icons per Row | Auto fits as many as the screen has room for; or 3 to 12 | `LEDGER_DISPLAY_JSON` |
| Finance Icon, Track Icon | The home page's icons: tick to show, ↑ and ↓ to move | `LEDGER_DISPLAY_JSON` |
| AI | Provider, its API key and text model (only the chosen provider's) | `AI_JSON` |
| Stock Price | Twelve Data, Alpha Vantage and Finnhub keys | `*_API_KEY` |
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

- **Hiding an icon** only takes it off the home page and the sidebar: its page still opens by its address. Setting can move but always shows.
- **Icons per Row:** a picked number holds wherever it fits; a narrower screen shows as many as it can.
- **Hiding a card** changes no figure. The Finance card always shows.
- **`LEDGER_DISPLAY_JSON`:** `{"icons": 8, "card": {"order": [...], "hidden": [...]}, "home": {...}, "track": {...}}`, blank for the app's own order. A page added later shows in its usual place. Health's own row is `DISPLAY_JSON`.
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
| `asset/script/setting.js` | Setting boxes, form, default notes and secret masking |
| `asset/script/display.js` | The card and icon lists, and the home page's layout |
| `asset/script/csv.js` | Export Transactions |

## Related

- [Navigation](navigation.md): the sidebar, account menu and Amounts switch.
- [Configuration](../development/configuration.md): what each setting key does.
- [Data model](../reference/data-model.md): every sheet tab, column by column.
