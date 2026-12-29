# Home

[Docs](../README.md) › Guide

The home page (`/`): Finance's glance cards and the page icons.

## At a glance

- **Glance cards:** Summary and Cumulative Net Worth, shown only here.
- **Icons:** one card, Finance, for the main pages and one for Track; an icon opens its page. [Setting](setting.md) picks which show, and in what order.
- **Badges:** red pills on the icons (overdue logs, stale reads, met alerts).
- **Hide a card:** untick it under **Home Card** on [Setting](setting.md).

## What it shows

- **Order:** Summary, Cumulative Net Worth, Finance, then Track.
- **Summary:** Net Worth, Monthly Cash Flow, Monthly Income and Monthly Expenditure.
- **Cumulative Net Worth:** a line with one point per month.
  - See [Finance — Overview](finance/overview.md#summary).
- **Finance:** Chart, Transaction, Account, Recurring, Portfolio, Watch List, Insight, Car Service and Setting.
- **Track:** Work Time, Travel, Application and Contact.

## Actions

- **Open a page:** click a tile.

## Data

- **Read:** only what the glance cards need, plus Transaction, eTimeSheet, Watchlist and Analysis for tile badges.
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
- [Finance — Overview](finance/overview.md): the glance cards.
