# Site map

[Docs](../README.md) › Reference

Every address in Ledger, with the breadcrumb step that names it.

## At a glance

- **Five levels:** home, section, page, then views, forms and rows, then sub-pages.
- **One build:** every address loads the same `index.html`; a page folder holds only a stub.
- **Row addresses:** have no stub; GitHub Pages serves `404.html`, which loads the app and opens the row.
- **Breadcrumbs:** each node's name is its step, as in `Ledger / Finance / Transaction / 2026-10-05-grocer / Duplicate`.
- **Order:** sections, pages and views follow the sidebar, tile and button order; it also sets the slide direction.

## Levels

| Level | What it is | Example breadcrumb | Address |
|---|---|---|---|
| 0 | Home, the Ledger hub | Ledger | `/` |
| 1 | Section, a hub of page tiles | Ledger / Finance | `/finance/` |
| 2 | Page, one block of a section | … / Finance / Transaction | `/finance/transaction/` |
| 3 | View, a page's own tile or tab | … / Insight / Snapshot | `/market/insight/snapshot/` |
| 3 | Form, opened by a header button | … / Transaction / Log | `/finance/transaction/log/` |
| 3 | Row, a table row's own form | … / Transaction / 2026-10-05-grocer | `/finance/transaction/2026-10-05-grocer/` |
| 4 | Sub-page, inside a row | … / 2026-10-05-grocer / Duplicate | `/finance/transaction/2026-10-05-grocer/duplicate/` |

## Placeholders

- **`<…>`:** filled per row with a slug: lowercase words joined by hyphens (`Home Rent` → `home-rent`).
- **Repeats:** a second row with the same slug gets `-2`, then `-3`, in sheet order.
- **Stubs:** every address without a placeholder has its own `index.html` and a line in `sitemap.xml`.
- **Left out of `sitemap.xml`:** row addresses, which would publish sheet data.

## Home

| Breadcrumb | Kind | Address | Opened by |
|---|---|---|---|
| Ledger | Home | `/` | Logo, breadcrumb |

## Finance

| Breadcrumb | Kind | Address | Opened by |
|---|---|---|---|
| Finance | Section | `/finance/` | Breadcrumb, sidebar |
| Chart | Page | `/finance/chart/` | Tile |
| Transaction | Page | `/finance/transaction/` | Tile |
| Log | Form | `/finance/transaction/log/` | 📝 |
| Bulk Edit | Form | `/finance/transaction/bulk-edit/` | ✏️ Edit Selected (no stub) |
| `<date>-<payee>` | Row | `/finance/transaction/<row>/` | Row ✏️ |
| Duplicate | Sub-page | `/finance/transaction/<row>/duplicate/` | Row 📋 |
| Recurring | Page | `/finance/recurring/` | Tile |
| Add | Form | `/finance/recurring/add/` | ➕ |
| `<description>` | Row | `/finance/recurring/<description>/` | Row ✏️ |
| Account | Page | `/finance/account/` | Tile |
| Transfer | Form | `/finance/account/transfer/` | 🔀 |
| Add | Form | `/finance/account/add/` | ➕ |
| `<account>` | Row | `/finance/account/<account>/` | Row ✏️ |
| Breakdown | Page | `/finance/breakdown/` | Address only |
| Add | Form | `/finance/breakdown/add/` | ➕ |
| `<category>-<type>` | Row | `/finance/breakdown/<row>/` | Row ✏️ |

## Market

| Breadcrumb | Kind | Address | Opened by |
|---|---|---|---|
| Market | Section | `/market/` | Breadcrumb, sidebar |
| Portfolio | Page | `/market/portfolio/` | Tile |
| Log | Form | `/market/portfolio/log/` | 📝 |
| `<date>-<action>-<symbol>` | Row | `/market/portfolio/<row>/` | Row ✏️ |
| Watch List | Page | `/market/watchlist/` | Tile |
| Add | Form | `/market/watchlist/add/` | ➕ |
| `<symbol>` | Row | `/market/watchlist/<symbol>/` | Row ✏️ |
| Stock | Page | `/market/stock/` | Tile in Insight's card |
| Insight | Page | `/market/insight/` | Tile |
| Snapshot | View | `/market/insight/snapshot/` | Mode tile |

- **Old addresses:** `/finance/watchlist/`, `/finance/portfolio/`, `/finance/insight/` and `/finance/market/` redirect here.

## Track

| Breadcrumb | Kind | Address | Opened by |
|---|---|---|---|
| Track | Section | `/track/` | Breadcrumb, sidebar |
| LeetCode | Page | `/track/leetcode/` | Tile |
| LeetCode, filtered | Page | `/track/leetcode/#type=<type>&difficulty=<difficulty>&status=<status>` | Problems filter or roadmap node; each part optional |
| Log | Form | `/track/leetcode/log/` | 📝 |
| `<date>-<problem>` | Row | `/track/leetcode/<row>/` | Row ✏️ |
| Work Time | Page | `/track/work-time/` | Tile |
| Log | Form | `/track/work-time/log/` | 📝 |
| `<date>` | Row | `/track/work-time/<date>/` | Row ✏️; any date, logged or not |
| Car Service | Page | `/track/car-service/` | Tile |
| Travel | Page | `/track/travel/` | Tile |
| Log | Form | `/track/travel/log/` | 📝 |
| `<date>-<place>` | Row | `/track/travel/<row>/` | Row ✏️ |
| Application | Page | `/track/application/` | Tile |
| Log | Form | `/track/application/log/` | 📝 |
| `<type>-<number>` | Row | `/track/application/<row>/` | Row ✏️ |
| Contact | Page | `/track/contact/` | Tile |
| Add | Form | `/track/contact/add/` | ➕ |
| `<name>` | Row | `/track/contact/<name>/` | Row ✏️ |

## Settings

A section with one block, so its addresses skip the block slug.

| Breadcrumb | Kind | Address | Opened by |
|---|---|---|---|
| Settings | Section | `/setting/` | Tile on the home page, sidebar |
| Add | Form | `/setting/add/` | Address only |
| `<key>` | Row | `/setting/<key>/` | Address only; key in lowercase |

## Not in the tree

- **Overlay dialogs:** keyboard shortcuts, confirmations and forms opened on the home page.
- **`404.html`:** serves every row address and unknown path.

## Adding a page

- **Stub:** copy a neighbour's `<section>/<page>/index.html`, fixing its `<base>` depth and `<title>`.
- **Sitemap:** run `python scripts/build_sitemap.py`.
- **Docs:** add the node here and a guide page under [Docs](../README.md).

## Related

- [Navigation](../guide/navigation.md): hubs, sidebar, bottom bar, addresses, forms, motion, shortcuts, offline use.
- [Architecture](../development/architecture.md): system, section pages, boot order, modules, tech stack.
- [Deployment](../development/deployment.md): GitHub Pages, OAuth origin, CSP upkeep.
- [Design system](design-system.md): colours, type, spacing, tables, buttons, charts.
