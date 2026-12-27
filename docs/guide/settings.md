# Settings

[Docs](../README.md) › Guide

Settings is a section of its own at `/setting/`, opened from the account menu rather than a tab or tile.

## At a glance

- **Where:** the account menu (your avatar, bottom-left on the bottom bar); there's no Settings tab or home card.
- **Settings** (`/setting/`): every key Ledger uses, in five tabs, with a CSV export.
- **Changes apply live:** a saved setting takes effect without a reload.

## Settings

### What it shows

- **AI & Keys:** a box each for the AI provider, its API key and model, and the stock data keys, with a link to get each key. Keys are hidden until 👁️; only the chosen provider's boxes show.
- **Table (the other tabs):** Note, Key, Value, alphabetical; Note and Value are cut at 32 characters, the full text on hover and in Edit.
- **Tabs:** one group at a time, each with its own address.

| Tab | Address | Keys |
|---|---|---|
| AI & Keys | `/setting/ai/` (also bare `/setting/`) | `AI_*`, `*_API_KEY`, `*_MODELS`, tokens and secrets |
| AI Responses | `/setting/responses/` | `INSIGHT_FINANCE_JSON`: `{"LAST_GENERATED_AT", "LAST_RESULT"}`, an answer and its time |
| General | `/setting/general/` | Every other key: recurring expenses, `MARKET_*`, `PORTFOLIO_*`, sales tax, birth date |
| Display | `/setting/display/` | `SHOW_*` |
| All | `/setting/all/` | Every key Ledger uses |

- **Only Ledger's keys:** the Setting tab can be shared with another app; its rows are neither listed nor changed here.
- **Secrets:** keys ending in `API_KEY`, `_TOKEN` or `_SECRET` are hidden; 👁️ reveals one for this session, 🙈 hides it.

### Actions

- **AI & Keys:** 💾 saves every box, ♻️ brings the saved values back.
- **➕ Add** a setting (the other tabs); ✏️ edits a row (`/setting/<key>/`), 🗑️ deletes it.
- **Value:** a multi-line box, trimmed on save.
- **Export Transactions:** downloads every transaction as CSV, whatever the filters.

### Rules & calculations

- **Notes fill themselves:** a blank Note is filled with the app's default note for that key on save and on load.
- **Insight's answer** used to be two rows, `FINANCIAL_INSIGHT_LAST_*`; the JSON row is written from them once, and they stay in the sheet, unread and unlisted.
- **Obsolete keys** are removed from the tab on load.
- **AI provider:** `AI_PROVIDER` is `groq` (default) or `openrouter`, each with its own key and models setting.
  - **Models:** `GROQ_MODELS` or `OPENROUTER_MODELS` as JSON with a `"text"` model; the model box writes it and keeps any other model in the row.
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
| `assets/script/settings.js` | Settings tabs, AI & Keys boxes, form, default notes and secret masking |
| `assets/script/csv.js` | Export Transactions |

## Related

- [Navigation](navigation.md): the account menu and display switches.
- [Configuration](../development/configuration.md): what each setting key does.
- [Data model](../reference/data-model.md): every sheet tab, column by column.
