# Finance — Recurring

[Docs](../../README.md) › Guide › Finance

Recurring (`/finance/recurring/`) predicts when each tracked expense comes next, from your own transactions.

## At a glance

- **Alert:** a bill or medicine; the tile badges and Chrome notifies 2 days before it's due.
- **Restock:** a buy-again item; a buy-by date, no reminder.
- **Tracked entries:** a Category and Description each, as on a transaction; added with ➕ here or 🔁 on a transaction.

## What it shows

- **Both cards:** Category, Description, Every, Next, In, Usual, Account.
- **Alert: 2 days before it's due:**
  - **Account:** the last charge's account and its balance; red when what's due from it in the next 2 days exceeds it.
  - **Overdue:** `Overdue 2d` in In once the date passes.
- **Restock: buy-by dates:** soonest first; a line starts each stack of items due within 2 days of each other, overdue ones first.
- **Messages:** `No purchase found` (check the spelling), `Needs one more purchase`, `Kind must be "alert" or "restock"`.
- **Badge:** `Due 2d` on the tile (`Late 1d` once passed); hover lists each item, date, amount and any account short of money.

## Actions

- **➕ Add** (`/finance/recurring/add/`): Category, Description (suggested as on the transaction form) and Kind; 💾 saves to `RECURRING_EXPENSES`.
- **Row buttons:** ✏️ edit (`/finance/recurring/<description>/`; a new Description replaces the old entry), 🗑️ stop tracking with Undo; the transactions stay.
- **🔁 Track** on the transaction form tracks its Category and Description (the Payee when Description is empty):
  - **Asks:** OK on "with a reminder 2 days before it's due?" saves it as alert; Cancel there asks restock; Cancel on both saves nothing.
  - **Saved** to `RECURRING_EXPENSES` at once, with a message and Undo; 🔁 then reads ✅.
  - **✅** (that name is tracked): a click stops tracking, with Undo; it reads 🔁 again.

## Rules & calculations

- **Match:** the Description as a whole word or phrase in a transaction's Description or Payee, ignoring case; only expenses (amount < 0).
  - **Category:** when set, only that Category's transactions count; blank matches any.
  - `Rent` doesn't match `Rental`; `Milk` does match `Almond milk`, so use the fuller name when it matters.
- **Purchases:** one per date; same-day rows are summed.
- **Recent habit:** only the year up to the last purchase counts (the last two purchases if that year holds fewer), so this year's cheese, not five years of it.
- **Quantity:** the amount stands for it, as transactions have no quantity: spend per day = everything bought before the last purchase ÷ the days from the first to the last.
- **Next date:** the last purchase plus how long its amount lasts at that rate, so 10× the usual buy lasts 10× as long; a new purchase resets it.
  - **Monthly on a day:** a median gap of 26–35 days with every charge within 2 days of one day of the month comes due on that day whatever it cost (31 is a short month's last day).
- **Every:** how long the usual (median) amount lasts.
- **Usual:** the median amount.
- **Stacks:** restock items within 2 days of a stack's first date join it.
- **Balance check:** due amounts are summed per account; accounts with a payment day are credit cards and skipped.
- **Badge window:** from 2 days before to 3 days after the date, as Accounts' missed-payment badge; the row stays after that.

## Data

- **Setting:** `RECURRING_EXPENSES`, JSON of Description → `{category, kind}`, e.g. `{"Home Rent":{"category":"Housing","kind":"alert"}}`.
  - **Older forms:** `"Home Rent":"alert"` and `Home Rent:alert` still read (no category); the next save rewrites them.
  - **Not valid JSON:** both tables say so, and 🔁 refuses to save rather than overwrite it.
- **Transaction tab:** read only; nothing is written there.

## Code

| File | Role |
|---|---|
| `assets/script/finance-recurring.js` | Prediction, page, reminder and 🔁 Track |
