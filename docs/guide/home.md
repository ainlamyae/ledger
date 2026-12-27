# Home

[Docs](../README.md) › Guide

The home page (`/`) is an overview of every section: each section's glance cards and its page tiles.

## At a glance

- **Glance cards:** Finance's summary cards, the same ones its hub shows.
- **Tiles:** one card per section, titled with its name, holding a tile per page; a tile opens that page.
- **Badges:** tiles carry the same red badges as on the hubs (overdue logs, stale reads, met alerts).

## What it shows

- **Finance:** Net Worth, Monthly Cash Flow, Monthly Income, Monthly Expenditure, then a Cumulative Net Worth line.
  - See [Finance — Overview](finance/overview.md#summary).
- **Track:** tiles only (LeetCode, Work Time, Car Service, Travel, Application).
- **Settings:** no card here; it opens from the account menu (see [Navigation](navigation.md)).

## Actions

- **Open a page:** click a tile.

## Data

- **Read:** only what the glance cards need, plus Transaction, eTimeSheet, LeetCode, Watchlist and Analysis for tile badges.
- **Columns:** see the [data model](../reference/data-model.md).

## Code

| File | Role |
|---|---|
| `index.html` | The home page and every section's markup |
| `assets/script/page-nav.js` | Tile cards and badges (`buildPageTiles`, `setPageBadge`) |
| `assets/script/app.js` | Boot, summary cards and the show/hide switches |

## Related

- [Navigation](navigation.md): hubs, sidebar, tab bar and the account menu.
- [Finance — Overview](finance/overview.md): the glance cards.
