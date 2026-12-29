// Recurring: the entries in RECURRING_EXPENSES
// ({"Home Rent":{"category":"Housing","kind":"alert"}}), each one's next date predicted
// from its past expenses. `alert` (a bill, a medicine) badges the tile and notifies before
// it's due; `restock` (groceries) only shows a buy-by date.

const RECURRING_KEY = 'RECURRING_EXPENSES';
const RECURRING_KINDS = ['alert', 'restock'];

// An alert badges from this many days before its date until RECURRING_LATE_DAYS after,
// the window Accounts uses for a missed payment (PAYMENT_BADGE_DAYS).
const RECURRING_ALERT_DAYS = 2;
const RECURRING_LATE_DAYS = PAYMENT_BADGE_DAYS;

// A gap in this range, with every charge within RECURRING_DAY_SLACK of one day of the
// month, repeats on that day (rent on the 1st) rather than every N days.
const RECURRING_MONTHLY_GAP = [26, 35];
const RECURRING_DAY_SLACK = 2;

// Only purchases this many days before the last one set its frequency.
const RECURRING_WINDOW_DAYS = 365;

// Restock items whose dates fall within this many days of a stack's first date join it.
const RECURRING_STACK_DAYS = 2;

const RECURRING_NOTIFIED_KEY = 'ledger_last_recurring_notified';

// The setting -> [{ description, category, kind }]; an unknown kind is null. A bare kind
// ("Home Rent":"alert", the first JSON form) has no category. Throws on a value that
// isn't a JSON object, so nothing overwrites it unseen.
function recurringEntries() {
  const raw = getSettingString(RECURRING_KEY, null);
  if (!raw) return [];
  const parsed = /^\s*\{/.test(raw) ? JSON.parse(raw) : recurringCommaForm(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(`${RECURRING_KEY} isn't a JSON object`);
  return Object.entries(parsed)
    .map(([description, value]) => {
      const fields = value && typeof value === 'object' ? value : { kind: value };
      const kind = String(fields.kind ?? '').trim().toLowerCase();
      return {
        description: description.trim(),
        category: String(fields.category ?? '').trim(),
        kind: RECURRING_KINDS.includes(kind) ? kind : null,
      };
    })
    .filter((e) => e.description);
}

// The comma form the key first held ("Home Rent:alert, Milk:restock") still reads; the
// next save writes it back as JSON. Anything else isn't a list, so it throws.
function recurringCommaForm(raw) {
  const parts = raw.split(',').map((part) => part.trim()).filter(Boolean);
  if (!parts.every((part) => /^[^:]+:\s*\w+$/.test(part))) throw new Error(`${RECURRING_KEY} isn't a JSON object`);
  return Object.fromEntries(parts.map((part) => {
    const at = part.lastIndexOf(':');
    return [part.slice(0, at).trim(), part.slice(at + 1).trim()];
  }));
}

// Parsed once per setting value, so each entry keeps one identity for routedRowEdit's
// addresses. Bad JSON lists nothing; the tables say why instead.
let recurringCache = { raw: undefined, entries: [], error: null };

function recurringList() {
  const raw = getSettingString(RECURRING_KEY, null);
  if (raw !== recurringCache.raw) {
    try {
      recurringCache = { raw, entries: recurringEntries(), error: null };
    } catch (err) {
      recurringCache = { raw, entries: [], error: `${RECURRING_KEY} isn't valid JSON (${err.message}) — fix it on the Setting page.` };
    }
  }
  return recurringCache;
}

function recurringEntryFor(description) {
  const key = description.trim().toLowerCase();
  return recurringList().entries.find((e) => e.description.toLowerCase() === key) || null;
}

// The whole description as a word or phrase, ignoring case: "Rent" isn't in "Rental".
function recurringNamePattern(description) {
  const escaped = description.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}\\p{N}])${escaped}($|[^\\p{L}\\p{N}])`, 'iu');
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// The entry's expenses: its description in the Payee or Description and, when it has
// one, its Category. One per date (same-day rows summed), oldest first.
function recurringPurchases(entry) {
  const pattern = recurringNamePattern(entry.description);
  const category = entry.category.toLowerCase();
  const byDate = new Map();
  allTransactions
    .filter((t) => t.amount < 0 && /^\d{4}-\d{2}-\d{2}$/.test(t.date)
      && (!category || t.category.trim().toLowerCase() === category)
      && (pattern.test(t.payee) || pattern.test(t.description)))
    .forEach((t) => {
      const day = byDate.get(t.date) || { date: t.date, amount: 0, account: t.account };
      day.amount += t.amount;
      byDate.set(t.date, day);
    });
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

// { status } when it can't be predicted, else { every, monthDay, next, days, amount, account }.
function predictRecurring(entry, today) {
  if (!entry.kind) return { status: 'Kind must be "alert" or "restock"' };
  const all = recurringPurchases(entry);
  if (!all.length) return { status: 'No purchase found' };
  if (all.length < 2) return { status: 'Needs one more purchase' };

  // Today's habit, not the long-run one: the year up to the last purchase, or the last
  // two purchases when that year holds fewer.
  const last = all.at(-1);
  const cutoff = isoDatePlusDays(last.date, -RECURRING_WINDOW_DAYS);
  const recent = all.filter((p) => p.date > cutoff);
  const purchases = recent.length < 2 ? all.slice(-2) : recent;
  const amount = median(purchases.map((p) => p.amount));
  // The amount stands for the quantity: what was bought before the last purchase was
  // used up by it, so spend over that span is the rate a purchase runs out at, and
  // ten times the usual buy lasts ten times as long.
  const spanDays = daysBetween(purchases[0].date, last.date);
  const spent = purchases.slice(0, -1).reduce((sum, p) => sum - p.amount, 0);
  const lasts = (purchase) => (spanDays > 0 ? Math.round(-purchase / (spent / spanDays)) : 0);
  const every = lasts(amount);
  // A charge on one day of the month (rent on the 1st) comes due then, whatever it cost.
  const gaps = purchases.slice(1).map((p, i) => daysBetween(purchases[i].date, p.date));
  const monthDays = purchases.map((p) => Number(p.date.slice(8, 10)));
  const monthDay = Math.round(median(monthDays));
  const gap = median(gaps);
  const monthly = gap >= RECURRING_MONTHLY_GAP[0] && gap <= RECURRING_MONTHLY_GAP[1]
    && monthDays.every((d) => Math.abs(d - monthDay) <= RECURRING_DAY_SLACK);
  const next = monthly
    ? isoFromDate(paymentDueDate(monthDay, 1, dateFromIso(last.date)))
    : isoDatePlusDays(last.date, lasts(last.amount));
  return {
    every,
    monthDay: monthly ? monthDay : null,
    next,
    days: daysBetween(today, next),
    amount,
    account: last.account,
  };
}

function recurringEveryText(p) {
  return p.monthDay ? `monthly, day ${p.monthDay}` : `every ${pluralCount(p.every, 'day')}`;
}

function recurringDaysText(days) {
  if (days < 0) return `Overdue ${-days}d`;
  return days === 0 ? 'Today' : `${days}d`;
}

// Per non-credit account, everything due in the badge window against its balance:
// name -> shortfall (> 0). Accounts with a payment day are credit cards: skipped.
function recurringShortfalls(alerts) {
  const owed = new Map();
  alerts.filter((a) => a.days <= RECURRING_ALERT_DAYS && a.days >= -RECURRING_LATE_DAYS).forEach((a) => {
    owed.set(a.account, (owed.get(a.account) || 0) - a.amount);
  });
  const short = new Map();
  owed.forEach((total, name) => {
    const account = allAccounts.find((acc) => acc.name === name);
    if (account && account.paymentDay === null && account.balance < total) short.set(name, total - account.balance);
  });
  return short;
}

// ✏️ and 🗑️, as on Watch List.
function recurringActionsCell(item) {
  const td = document.createElement('td');
  td.className = 'row-actions-cell';
  td.append(
    makeRowActionButton({ emoji: '✏️', title: 'Edit', onClick: () => editRecurring(item.entry) }),
    makeRowActionButton({ emoji: '🗑️', title: 'Delete', onClick: () => deleteRecurringEntry(item.entry) }),
  );
  return td;
}

// Soonest first; overdue items share one stack at the top.
function recurringStacks(items) {
  const stacks = [];
  items.forEach((item) => {
    const top = stacks.at(-1);
    const overdue = item.days < 0;
    if (top && (overdue ? top.overdue : !top.overdue && daysBetween(top.next, item.next) <= RECURRING_STACK_DAYS)) {
      top.items.push(item);
    } else {
      stacks.push({ next: item.next, days: item.days, overdue, items: [item] });
    }
  });
  return stacks;
}

// Both cards: Category, Description, Every, Next, In, Usual, Account, ✏️🗑️. `stacked`
// (Restock) draws a line where a buy-by stack starts, as between receipts.
function renderRecurringTable(bodyId, items, { shortfalls, error, empty, stacked }) {
  const body = document.getElementById(bodyId);
  body.innerHTML = '';
  if (error || !items.length) {
    body.appendChild(renderEmptyRow(8, error || empty));
    return;
  }
  const predicted = items.filter((i) => !i.status);
  const starts = new Set(stacked ? recurringStacks(predicted).map((s) => s.items[0]) : []);
  const ordered = stacked ? recurringStacks(predicted).flatMap((s) => s.items) : predicted;
  [...ordered, ...items.filter((i) => i.status)].forEach((item, index) => {
    const tr = document.createElement('tr');
    if (index && (starts.has(item) || (item.status && !items[index - 1]?.status))) tr.classList.add('recurring-stack-start');
    if (item.status) {
      tr.append(makeCell(item.category), makeCell(item.description), makeCell(item.status), recurringActionsCell(item));
      tr.children[2].colSpan = 5;
      body.appendChild(tr);
      return;
    }
    const amountCell = makeCell(formatCurrency(item.amount));
    amountCell.className = amountSignClass(item.amount);
    const account = allAccounts.find((acc) => acc.name === item.account);
    const accountCell = makeCell(account ? `${item.account} ${formatCurrency(account.balance)}` : item.account);
    if (shortfalls.has(item.account)) {
      accountCell.className = 'expense';
      accountCell.title = `Short by ${formatCurrency(shortfalls.get(item.account))} for what's due in the next ${RECURRING_ALERT_DAYS} days`;
    }
    tr.append(makeCell(item.category), makeCell(item.description), makeCell(recurringEveryText(item)), makeCell(shortYearDate(item.next)),
      makeCell(recurringDaysText(item.days)), amountCell, accountCell, recurringActionsCell(item));
    body.appendChild(tr);
  });
}

// Tile badge and a once-a-day notification for alerts in the badge window.
function updateRecurringReminder(alerts, shortfalls, today) {
  const due = alerts.filter((a) => a.days <= RECURRING_ALERT_DAYS && a.days >= -RECURRING_LATE_DAYS);
  if (!due.length) {
    setPageBadge('finance', 'recurring', null);
    return;
  }
  const days = due[0].days;
  const text = days < 0 ? `Late ${-days}d` : `Due ${days}d`;
  const lines = due.map((a) => `${a.description} ${shortYearDate(a.next)} ${formatCurrency(a.amount)}`);
  shortfalls.forEach((gap, name) => lines.push(`${name} short by ${formatCurrency(gap)}`));
  setPageBadge('finance', 'recurring', { text, title: `Due soon:\n${lines.join('\n')}` });
  notifyOncePerDay(RECURRING_NOTIFIED_KEY, today, `${text}: ${due.map((a) => a.description).join(', ')}`);
}

// Called whenever transactions, accounts or the tracked entries change.
function renderRecurring() {
  if (!transactionsDataLoaded || !document.getElementById('recurring-alert-body')) return;
  const today = isoFromDate(new Date());
  const { entries, error } = recurringList();
  const predicted = entries.map((e) => ({ ...e, entry: e, ...predictRecurring(e, today) }));
  const bySoonest = (a, b) => (a.status ? 1 : 0) - (b.status ? 1 : 0) || (a.next || '').localeCompare(b.next || '');
  // An entry without a kind lists under Alert, so its message is seen.
  const alerts = predicted.filter((p) => p.kind !== 'restock').sort(bySoonest);
  const restock = predicted.filter((p) => p.kind === 'restock').sort(bySoonest);
  const shortfalls = accountsDataLoaded ? recurringShortfalls(alerts.filter((a) => !a.status)) : new Map();
  renderInBlock('recurring', 'alerts', () => renderRecurringTable('recurring-alert-body', alerts, {
    shortfalls, error, empty: 'Nothing tracked as an alert yet — click ➕, or 🔁 on a transaction.',
  }));
  renderInBlock('recurring', 'restock', () => renderRecurringTable('recurring-restock-body', restock, {
    shortfalls: new Map(), error, empty: 'Nothing tracked as a restock yet — click ➕, or 🔁 on a transaction.', stacked: true,
  }));
  updateRecurringReminder(alerts.filter((a) => !a.status), shortfalls, today);
}

// Writes RECURRING_EXPENSES with `description` set to { category, kind } (null removes
// it), dropping `oldDescription` too on a rename; a value that isn't valid JSON throws
// first, so it's never overwritten.
function saveRecurringEntry(description, value, oldDescription = description) {
  const drop = new Set([description, oldDescription].map((d) => d.trim().toLowerCase()));
  const entries = recurringEntries().filter((e) => !drop.has(e.description.toLowerCase()));
  if (value) entries.push({ description: description.trim(), category: value.category.trim(), kind: value.kind });
  return saveSettingValues({
    [RECURRING_KEY]: JSON.stringify(Object.fromEntries(entries.map((e) => [e.description, { category: e.category, kind: e.kind }]))),
  });
}

// --- 🔁 on the transaction form: tracks the row's Category and Description, asking
// alert or restock with confirm() as 🗑️ does. Once tracked it reads ✅, and a second click stops tracking.

// The Description names an item, the Payee a biller: Description first.
function recurringFormDescription() {
  return document.getElementById('tx-description').value.trim() || document.getElementById('tx-payee').value.trim();
}

function syncRecurringTrackBtn() {
  const btn = document.getElementById('tx-track-btn');
  const entry = recurringEntryFor(recurringFormDescription());
  const title = entry?.kind
    ? `Tracked on Recurring as ${entry.kind} — click to stop tracking`
    : 'Track this on Recurring as an alert or a restock';
  btn.textContent = entry?.kind ? '✅' : '🔁';
  btn.title = title;
  btn.setAttribute('aria-label', entry?.kind ? 'Stop tracking' : 'Track');
}

// OK on the first asks for alert; Cancel there offers restock; Cancel on both, nothing.
function askRecurringKind(description) {
  if (confirm(`Track "${description}" with a reminder ${RECURRING_ALERT_DAYS} days before it's due?`)) return 'alert';
  if (confirm(`Track "${description}" as a restock (a buy-by date, no reminder)?`)) return 'restock';
  return null;
}

function onRecurringTrackClick() {
  const btn = document.getElementById('tx-track-btn');
  const description = recurringFormDescription();
  if (!description) {
    showToast('Fill in the Description or Payee to track it.', true);
    return;
  }
  const tracked = !!recurringEntryFor(description)?.kind;
  const kind = tracked ? null : askRecurringKind(description);
  if (!tracked && !kind) return;
  const value = kind ? { category: document.getElementById('tx-category').value, kind } : null;
  withButtonBusy(btn, () => trackRecurringEntry(description, value));
}

async function trackRecurringEntry(description, value) {
  const previous = getSettingString(RECURRING_KEY, '');
  try {
    await saveRecurringEntry(description, value);
  } catch (err) {
    showToast(`Not saved — ${description}: ${err.message}`, true);
    return;
  }
  syncRecurringTrackBtn();
  renderRecurring();
  const undo = () => saveSettingValues({ [RECURRING_KEY]: previous })
    .then(() => { syncRecurringTrackBtn(); renderRecurring(); })
    .catch((err) => showToast(`Undo failed: ${err.message}`, true));
  showUndoToast(`Saved — ${description} ${value ? `tracked as ${value.kind}` : 'no longer tracked'}`, undo);
}

// --- ➕ / ✏️ form and 🗑️ on the Recurring page, as Watch List's.

let editRecurring = null;
let editingRecurringDescription = null;

function openRecurringForm(entry = null) {
  editingRecurringDescription = entry?.description ?? null;
  document.getElementById('recurring-category').value = entry?.category || '';
  document.getElementById('recurring-description').value = entry?.description || '';
  document.getElementById('recurring-kind').value = entry?.kind || 'alert';
  clearFieldError('recurring-form-error');
  document.getElementById('recurring-modal').hidden = false;
}

function closeRecurringForm() {
  document.getElementById('recurring-modal').hidden = true;
  editingRecurringDescription = null;
}

async function submitRecurringForm() {
  const fail = (message) => showFieldError('recurring-form-error', message);
  const description = document.getElementById('recurring-description').value.trim();
  const category = document.getElementById('recurring-category').value;
  const kind = document.getElementById('recurring-kind').value;
  if (!description) return fail('Enter a Description, as it appears in a transaction\'s Description or Payee.');
  const clash = recurringEntryFor(description);
  if (clash && clash.description.toLowerCase() !== (editingRecurringDescription || '').toLowerCase()) {
    return fail(`${clash.description} is already tracked.`);
  }
  try {
    await saveRecurringEntry(description, { category, kind }, editingRecurringDescription || description);
    renderRecurring();
    const saved = recurringEntryFor(description);
    openRecurringForm(saved);
    stayOnSavedForm('recurring-modal', { slug: routeSlug(saved.description), label: saved.description });
    showFormSaved('recurring-form-error');
  } catch (err) {
    fail(err.message);
  }
}

async function deleteRecurringEntry(entry) {
  await confirmAndDelete(`Stop tracking ${entry.description}? Its transactions stay.`, async () => {
    const previous = getSettingString(RECURRING_KEY, '');
    await saveRecurringEntry(entry.description, null);
    renderRecurring();
    showUndoToast(`${entry.description} removed.`, async () => {
      try {
        await saveSettingValues({ [RECURRING_KEY]: previous });
        renderRecurring();
      } catch (err) {
        showToast(`Failed to restore: ${err.message}`, true);
      }
    });
  }, "Couldn't remove it");
}

function setupRecurring() {
  document.getElementById('add-recurring-btn').addEventListener('click', () => openRecurringForm());
  editRecurring = routedRowEdit('recurring', () => recurringList().entries, (e) => e.description, openRecurringForm);
  document.getElementById('recurring-cancel-btn').addEventListener('click', closeRecurringForm);
  onFormSubmit('recurring-form', submitRecurringForm);
  document.getElementById('tx-track-btn').addEventListener('click', onRecurringTrackClick);
  ['tx-payee', 'tx-description'].forEach((id) => document.getElementById(id).addEventListener('input', syncRecurringTrackBtn));
  registerPageShow('recurring', renderRecurring);
}
