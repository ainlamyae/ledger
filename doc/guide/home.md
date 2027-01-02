# Home

[Docs](../README.md) › Guide

The home page (`/`): Finance's Summary card and the page icons.

## At a glance

- **Summary:** shown only here.
- **Icons:** one card, Finance, for the main pages and one for Track; an icon opens its page. [Setting](setting.md) picks which show, and in what order.
- **Badges:** red pills on the icons (overdue logs, stale reads, met alerts).
- **Hide a card:** untick it under **Home Card** on [Setting](setting.md).

## What it shows

- **Order:** Summary, Finance, then Track.
- **Summary:** net worth, and what the month earned and spent.
  - See [Finance — Overview](finance/overview.md#summary).
- **Finance:** Chart, Transaction, Account, Recurring, Portfolio, Watch List, Insight and Car Service.
- **Setting:** ⚙️ at the right of the breadcrumb, opposite the logo, on every page.
- **Track:** Work Time, Travel, Application and Contact.

## Actions

- **Open a page:** click a tile.

## Data

- **Read:** only what the Summary card needs, plus Transaction, eTimeSheet, Watchlist and Analysis for tile badges.
- **Setting keys:** `LEDGER_DISPLAY_JSON` on the Setting tab.
- **Columns:** see the [data model](../reference/data-model.md).

## Code

| File | Role |
|---|---|
| `app.html` | The home page's and every section's markup |
| `asset/script/page-nav.js` | Icon cards and badges (`buildTileCard`, `setPageBadge`) |
| `asset/script/display.js` | Which cards and icons show, and the icons' order |
| `asset/script/app.js` | Boot and the summary card |

## Related

- [Navigation](navigation.md): tiles, sidebar, bottom bar and the account menu.
- [Finance — Overview](finance/overview.md): the Summary card.
