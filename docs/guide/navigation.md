# Navigation

[Docs](../README.md) › Guide

How you move around Ledger: hubs and pages, the sidebar and bottom bar, addresses, forms, motion, shortcuts, offline use and the Amounts switch.

## At a glance

- **Hubs and pages:** `/finance/`, `/market/` and `/track/` are hubs of glance cards and tiles; each tile opens one page. `/setting/` has no hub: it is the Settings page itself.
- **Breadcrumb:** the only heading, starting at **Ledger** (`Ledger / Finance / Transaction / Log`); every step is a link.
- **Every width:** a bottom bar with your account button; **wide screens (≥1180px)** also get a left sidebar listing every section and page.
- **Forms are pages:** Log, Add, Edit and views replace the page under their own address; ❌ closes them.
- **Every view has an address:** reload, Back, Forward or a shared link land on the same page, form or row.

## What it shows

### Hubs and tiles

- **Hub:** the section's glance cards, then one card titled with the section's name holding a tile per page: an icon with its name under it, four a row.
- **Tile colour says what it opens:**

| Colour | Opens | Tiles |
|---|---|---|
| Gray | A sheet's rows | Transaction, Recurring, Account, Portfolio, LeetCode, Work Time, Car Service, Travel, Application, Contact, Settings |
| Orange | Charts | Chart, Watch List |
| Purple | An AI read | Insight, Stock and Snapshot |

- **Order:** Finance: Chart, Transaction, Recurring, Account. Market: Watch List, Portfolio, Insight (`TILE_ORDER`).
- **Tiles elsewhere:** Stock's tile sits on Insight's page beside Snapshot; Breakdown has no tile but `/finance/breakdown/` opens.
- **Badges:** a small red pill on an icon's corner and after its breadcrumb, e.g. `5d`, `A<T $13`, `AC.TO<20.16`.
  - Each badge is explained on its page's guide; the Work Time badge opens today's day.

### Sidebar and bottom bar

- **Sidebar (wide screens):** **Ledger** at the top, then each section with the same entries, names and order as its tile cards, then **Settings**; the current one is white on blue.
  - **Hide it:** the button beside **Ledger**, or Ctrl+. (⌘. on a Mac); the choice is kept in this browser.
- **Bottom bar:** pinned to the bottom at every width; your avatar (or a glowing 🔑 sign-in) sits at its left and opens the account menu. It has no page links: tiles, the breadcrumb and the sidebar lead everywhere.
- **Breadcrumb:** stays at the top while you scroll; on wide screens its icon hides or shows the sidebar.
- **Action bar:** a page's buttons in one place and order, ❌ at the right end, in the bottom bar at every width.
  - **❌** is on every page but the home page and goes back to the page you came from; opened from a link or bookmark, it goes up a level.
  - It replaces the plain bar on every page but home, and scrolls sideways when long.
- **Footer:** `© ALI — Ledger v…` in a slim strip at the bottom; the version changes with each release.

### Account menu

- **Items:** Refresh data, Clear cache, Works offline, Amounts, then Rename Ledger file, Switch spreadsheet, Open in Google Sheets, Sign out.
- **Last load:** "Updated 11:00:44" sits under your name and email.
- **Enable notifications:** shown until answered; lets Chrome show Work Time, Car Service and Recurring daily reminders.
- **Clear cache:** re-downloads the app's own files and reloads, for when the browser still runs an older version.

## Actions

### Keyboard shortcuts

| Key | Does |
|---|---|
| `/` | Filter transactions by payee (goes to the Transaction page if needed) |
| `n` | Log a transaction (opens Transaction's Log form) |
| `Esc` | Close a form or menu |
| `?` | Show or hide the shortcuts help |
| Ctrl+. / ⌘. | Hide or show the sidebar |

- **While typing:** shortcuts are ignored inside a field.

### Theme and amounts

- **Theme:** light or dark, always as the phone or computer is set; it changes with it, and there is no switch.
- **Amounts:** off masks money, contact details and Settings values (for reading over a shoulder).
- **Before sign-in:** Amounts works from this browser's last value; once signed in, the Setting tab's `SHOW_AMOUNTS` rules.

### Working offline

- **Turn it on:** the account menu's **Works offline**, once per device, while online. Off by default, because it keeps a copy of your sheet on the device.
- **Without internet:** every page opens from that copy, and the account menu says when it was taken.
- **New transactions** save on the device, and are sent once there is a connection (open the app; a sign-in may be needed). The account menu counts those waiting; an unsent one can still be edited or deleted.
- **Everything else** (editing or deleting what is in the sheet, other pages' forms) needs a connection.
- **Turning it off, or signing out,** removes the copy; the switch stays on while transactions wait, and sign-out asks first.

### Forms

- **Save never closes:** 💾 shows "Saved" in a toast and the form stays open; an Add becomes the new row's Edit.
- **Close:** ❌, Back, Esc or a breadcrumb step close a form and return to where you were scrolled.
- **Stacked forms:** a form opened from another shows on top; closing returns to the first.
- **Slow actions:** the button shows `…` and ignores clicks until done (saves, deletes, AI calls).
- **Deletes:** many show an Undo toast (↩️); yes/no questions use the browser's confirm box.
- **Messages:** results, progress and errors appear as a toast at the top, under the breadcrumb; errors are red and stay longer.

### Exports and printing

- **Export Transactions:** a button on the Settings page; downloads every row as CSV.
- **Print:** drops navigation, buttons and range pickers; a chart is never split across sheets.

## Rules & calculations

### Addresses

| Kind | Example |
|---|---|
| Page / form | `/finance/chart/`, `/finance/account/transfer/`, `/track/work-time/log/` |
| View | `/market/insight/snapshot/` |
| Row Edit | `/market/watchlist/aapl/`, `/track/work-time/2026-10-03/` |
| Row duplicate | `/finance/transaction/2026-10-05-grocer/duplicate/` |
| Bulk Edit | `/finance/transaction/bulk-edit/` |

- **Row names:** a row uses its label or date; repeats get `-2`, `-3`… in sheet order.
- **Filters in the address:** LeetCode's Problems filter follows a `#` (`/track/leetcode/#type=trees`), so a reload keeps it; changing it adds no Back step.
- **Reloading a form address** opens straight onto that form once data loads; signed out, it waits for sign-in.
- **Running locally:** row addresses need `scripts/serve.py` (see [Getting started](../development/getting-started.md)).
- **Full list:** [Site map](../reference/site-map.md).

### Motion

- **Down / up:** going a level deeper (section → page → form) slides the old screen up and the new one in from below; back up reverses it.
- **Sideways:** moving on the same level (next section, next page) slides left or right in menu order.
- **Back and Forward:** follow the same rules, worked out from where you are and where you land.
- **What moves:** only cards and fields; the breadcrumb, bars, sidebar and background stay put.

### Layout and accessibility

- **One layout:** it reflows by width; there is no separate mobile site.
- **iPhone:** tapping a field never zooms the page; pinch-zoom still works.
- **Dialogs:** focus is trapped inside and returned on close; focus rings stay visible.
- **Hidden pages** are taken out of the tab order and find-in-page.

## Code

| File | Role |
|---|---|
| `assets/script/page-nav.js` | Hubs, tiles, sidebar, action bar and badges |
| `assets/script/router.js` | Addresses, history and forms as pages |
| `assets/script/section-page.js` | Builds a section page from the home page's markup |
| `assets/script/motion.js` | Every slide, the toast and confetti |
| `assets/script/app.js` | Shortcuts, Amounts switch, account menu and toasts |
| `assets/script/offline.js`, `sw.js` | Works offline |

## Related

- [Home](home.md): the overview page.
- [Site map](../reference/site-map.md): every address and breadcrumb.
- [Design system](../reference/design-system.md): colours, buttons and tables.
