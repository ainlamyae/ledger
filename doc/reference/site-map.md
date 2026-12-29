# Site map

[Docs](../README.md) › Reference

Every address in Ledger, with the breadcrumb step that names it.

## At a glance

- **Four levels:** home, page, then views, forms and rows, then sub-pages.
- **One build:** every address loads the same `app.html`; a page folder holds only a stub.
- **Row addresses:** have no stub; GitHub Pages serves `404.html`, which loads the app and opens the row.
- **Breadcrumbs:** each node's name is its step, as in `Ledger / Transaction / 2026-10-05-grocer / Duplicate`.
- **Order:** the app's own; the slide direction follows it. The tiles and sidebar can be reordered on [Setting](../guide/setting.md).

## Levels

| Level | What it is | Example breadcrumb | Address |
|---|---|---|---|
| 0 | Home, with every page's tile | Ledger | `/` |
| 1 | Page | Ledger / Transaction | `/transaction/` |
| 2 | View, a page's own tile or tab | … / Insight / Snapshot | `/insight/snapshot/` |
| 2 | Form, opened by a header button | … / Transaction / Log | `/transaction/log/` |
| 2 | Row, a table row's own form | … / Transaction / 2026-10-05-grocer | `/transaction/2026-10-05-grocer/` |
| 3 | Sub-page, inside a row | … / 2026-10-05-grocer / Duplicate | `/transaction/2026-10-05-grocer/duplicate/` |

## Placeholders

- **`<…>`:** filled per row with a slug: lowercase words joined by hyphens (`Home Rent` → `home-rent`).
- **Repeats:** a second row with the same slug gets `-2`, then `-3`, in sheet order.
- **Stubs:** every address without a placeholder has its own `index.html` and a line in `sitemap.xml`.
- **Left out of `sitemap.xml`:** row addresses, which would publish sheet data.

## Old addresses

- **Old addresses:** anything under `/finance/`, `/market/` or `/track/` goes to the same page without that step; the three alone go to home.

## Home

| Breadcrumb | Kind | Address | Opened by |
|---|---|---|---|
| Ledger | Home | `/` | Logo, breadcrumb |

## Finance

| Breadcrumb | Kind | Address | Opened by |
|---|---|---|---|
| Chart | Page | `/chart/` | Tile |
| Transaction | Page | `/transaction/` | Tile |
| Log | Form | `/transaction/log/` | 📝 |
| Bulk Edit | Form | `/transaction/bulk-edit/` | ✏️ Edit Selected (no stub) |
| `<date>-<payee>` | Row | `/transaction/<row>/` | Row ✏️ |
| Duplicate | Sub-page | `/transaction/<row>/duplicate/` | Row 📋 |
| Account | Page | `/account/` | Tile |
| Transfer | Form | `/account/transfer/` | 🔀 |
| Add | Form | `/account/add/` | ➕ |
| `<account>` | Row | `/account/<account>/` | Row ✏️ |
| Recurring | Page | `/recurring/` | Tile |
| Add | Form | `/recurring/add/` | ➕ |
| `<description>` | Row | `/recurring/<description>/` | Row ✏️ |
| Breakdown | Page | `/breakdown/` | Address only |
| Add | Form | `/breakdown/add/` | ➕ |
| `<category>-<type>` | Row | `/breakdown/<row>/` | Row ✏️ |

## Market

| Breadcrumb | Kind | Address | Opened by |
|---|---|---|---|
| Portfolio | Page | `/portfolio/` | Tile |
| Log | Form | `/portfolio/log/` | 📝 |
| `<date>-<action>-<symbol>` | Row | `/portfolio/<row>/` | Row ✏️ |
| Watch List | Page | `/watchlist/` | Tile |
| Add | Form | `/watchlist/add/` | ➕ |
| `<symbol>` | Row | `/watchlist/<symbol>/` | Row ✏️ |
| Stock | Page | `/stock/` | Tile in Insight's card |
| Insight | Page | `/insight/` | Tile |
| Snapshot | View | `/insight/snapshot/` | Mode tile |

## Track

| Breadcrumb | Kind | Address | Opened by |
|---|---|---|---|
| Work Time | Page | `/work-time/` | Tile |
| Log | Form | `/work-time/log/` | 📝 |
| `<date>` | Row | `/work-time/<date>/` | Row ✏️; any date, logged or not |
| Car Service | Page | `/car-service/` | Tile |
| Travel | Page | `/travel/` | Tile |
| Log | Form | `/travel/log/` | 📝 |
| `<date>-<place>` | Row | `/travel/<row>/` | Row ✏️ |
| Application | Page | `/application/` | Tile |
| Log | Form | `/application/log/` | 📝 |
| `<type>-<number>` | Row | `/application/<row>/` | Row ✏️ |
| Contact | Page | `/contact/` | Tile |
| Add | Form | `/contact/add/` | ➕ |
| `<name>` | Row | `/contact/<name>/` | Row ✏️ |

## Setting

One page with every setting; its forms are right below it.

| Breadcrumb | Kind | Address | Opened by |
|---|---|---|---|
| Setting | Page | `/setting/` | Tile on the home page, sidebar |
| Add | Form | `/setting/add/` | Address only |
| `<key>` | Row | `/setting/<key>/` | Address only; key in lowercase |

## Not in the tree

- **`/copyright/`:** the license and the work of others, from `LICENSE.md`; © in the footer opens it. Not built from `app.html`.
- **Overlay dialogs:** keyboard shortcuts, confirmations and forms opened on the home page.
- **`404.html`:** serves every row address and unknown path.

## Adding a page

- **List:** add the page to `asset/script/route.js`.
- **Folders and sitemap:** run `node script/page.cjs`.
- **Docs:** add the node here and a guide page under [Docs](../README.md).

## Related

- [Navigation](../guide/navigation.md): tiles, sidebar, bottom bar, addresses, forms, motion, shortcuts, offline use.
- [Architecture](../development/architecture.md): system, section pages, boot order, modules, tech stack.
- [Deployment](../development/deployment.md): GitHub Pages, OAuth origin, CSP upkeep.
- [Design system](design-system.md): colours, type, spacing, tables, buttons, charts.
