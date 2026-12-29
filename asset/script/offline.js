// Works offline (the account menu's switch). While it is on, this device keeps the app's
// files (sw.js serves them) and a copy of the sheet's tabs. A transaction logged without
// internet waits here and is sent once there is a connection; other changes need one.

const OFFLINE_KEY = 'ledger_offline';
// Transactions not in the sheet yet: [{ spreadsheetId, row, ...TRANSACTION_FIELDS, updateBalance, sameBefore }].
const OFFLINE_TRANSACTIONS_KEY = 'ledger_offline_transactions';
const OFFLINE_FILES_KEY = 'ledger_offline_files'; // { version, at } of the kept app files
const APP_CACHE = 'ledger-app'; // sw.js's too
const SHEET_CACHE = 'ledger-sheet';
const OFFLINE_RENEW_MS = 24 * 60 * 60 * 1000;
const RESUME_CHECK_MS = 10 * 1000;
// Never reloads by itself more often, whatever the connection does.
const RESUME_RELOAD_GAP_MS = 60 * 1000;
const RESUME_RELOAD_KEY = 'ledger_offline_reload_at';

// This page began without Google, so it can't sign in until it reloads.
let startedOffline = false;
// The connection was lost since the last full load.
let resumeWanted = false;
// Ranges whose latest read came from the copy, and when that copy was taken.
const rangesFromCopy = new Set();
let copyTakenAt = null;

function offlineModeOn() {
  try {
    return localStorage.getItem(OFFLINE_KEY) === '1';
  } catch {
    return false;
  }
}

function offlineNow() {
  return offlineModeOn() && (startedOffline || navigator.onLine === false);
}

// What is on screen may be older than the sheet, its row numbers included.
function usingOfflineCopy() {
  return rangesFromCopy.size > 0;
}

// Asks the site itself: navigator.onLine is also true on a network without internet.
function siteReachable() {
  return fetch(`favicon.svg?ping=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    .then((res) => res.ok, () => false);
}

// --- The sheet's copy --------------------------------------------------------

// The tab list, kept beside the tabs' own ranges.
const TAB_LIST = 'tabs';

// Every read a page makes: [range, params].
function offlineReads() {
  return [
    ...[SETTINGS_RANGE, REPORT_RANGE, BALANCE_RANGE, REPORT_TYPE_NAMES_RANGE, TRANSACTIONS_RANGE, ...TRANSACTION_OPTION_RANGES,
      ACCOUNTS_RANGE, BREAKDOWN_RANGE, WORK_TIME_RANGE, CONTACTS_RANGE, TRAVEL_RANGE, APPLICATIONS_RANGE,
      WATCHLIST_RANGE(), TRADES_RANGE(), ANALYSIS_RANGE()].map((range) => [range, VALUE_PARAMS]),
    [ACCOUNT_BALANCE_CELLS_RANGE, ACCOUNT_FORMULA_PARAMS],
  ];
}

function copyUrl(range) {
  return new URL(`offline-copy/${getActiveSpreadsheetId()}/${encodeURIComponent(range)}`, document.baseURI).href;
}

// `live()`'s answer, kept on the device while Works offline is on; without a connection,
// the one kept last.
async function liveOrCopied(range, live) {
  if (!offlineModeOn()) return live();
  if (offlineNow()) return copiedValues(range);
  try {
    const response = await live();
    await keepValues(range, response);
    return response;
  } catch (err) {
    if (!err.unreachable) throw err;
    return copiedValues(range);
  }
}

// API keys stay in the sheet, out of every copy.
function withoutSecrets(range, response) {
  if (range !== SETTINGS_RANGE) return response;
  return { ...response, values: (response.values || []).filter(([key]) => !isSecretSettingKey(cellText(key).trim())) };
}

async function keepValues(range, live) {
  rangesFromCopy.delete(range);
  if (range !== TAB_LIST && !offlineReads().some(([kept]) => kept === range)) return;
  const response = withoutSecrets(range, live);
  try {
    const cache = await caches.open(SHEET_CACHE);
    await cache.put(copyUrl(range), new Response(JSON.stringify({ at: Date.now(), response })));
  } catch (err) {
    console.warn('Keeping the offline copy failed:', err);
  }
}

async function copiedValues(range) {
  resumeWanted = true;
  watchForConnection();
  const kept = await (await caches.open(SHEET_CACHE)).match(copyUrl(range));
  if (!kept) throw new Error("You're offline, and this page isn't on this device yet.");
  const { at, response } = await kept.json();
  // Neither of these is used for a row number, so nothing is written wrongly by them.
  if (range !== TAB_LIST && range !== ACCOUNT_BALANCE_CELLS_RANGE) rangesFromCopy.add(range);
  copyTakenAt = at;
  return response;
}

// The tabs this page didn't read itself, once a day.
async function completeSheetCopy() {
  const cache = await caches.open(SHEET_CACHE);
  const { sheets } = await getSpreadsheetMetadata();
  const tabs = sheets.map((s) => sheetRange(s.properties.title, ''));
  const due = [];
  for (const read of offlineReads()) {
    // Some tabs exist only once first used.
    if (!tabs.some((tab) => read[0].startsWith(tab))) continue;
    const kept = await cache.match(copyUrl(read[0]));
    if (!kept || Date.now() - (await kept.json()).at > OFFLINE_RENEW_MS) due.push(read);
  }
  await Promise.all(due.map(([range, params]) => getValues(range, params)));
}

// --- The tab's copy ----------------------------------------------------------
//
// The sheet as this browser tab last read it, in sessionStorage: gone when the tab closes
// or on sign-out. A page opens on it at once while the sheet is read again
// (loadFromTabCopy, app.js). Until that answers, nothing is edited or written from it.
const TAB_COPY_PREFIX = 'ledger_tab_copy_';
// What is on screen came from the copy and isn't checked yet.
let tabCopyShown = false;
// 'same' or 'changed' once the sheet has answered, 'failed' if it couldn't.
let sheetChecked = Promise.resolve('same');
// Answers a load already holds, by read (sheet.js, readKey).
let readyReads = null;

const tabCopyKey = (read) => `${TAB_COPY_PREFIX}${getActiveSpreadsheetId()}/${read}`;
// The rows, or the tab list, as text.
function tabCopyText(read, response) {
  return JSON.stringify(read === TAB_LIST_READ ? response : { values: withoutSecrets(JSON.parse(read)[0], response).values || [] });
}

function keepTabCopy(read, response) {
  if (offlineModeOn()) return;
  const key = tabCopyKey(read);
  // After the page is drawn.
  setTimeout(() => {
    if (!isSignedIn()) return;
    try {
      sessionStorage.setItem(key, tabCopyText(read, response));
    } catch {
      clearTabCopy(); // too big for this browser: pages wait for the sheet
    }
  });
}

// Read -> its copy as text, for all this page read last time, or null unless all are there.
function readTabCopy() {
  const noted = readStoredJson(localStorage, window.ledgerFirstReads.key);
  if (!noted?.reads.length || noted.sheet !== getActiveSpreadsheetId()) return null;
  try {
    const kept = new Map(noted.reads.map((read) => [read, sessionStorage.getItem(tabCopyKey(read))]));
    return [...kept.values()].includes(null) ? null : kept;
  } catch {
    return null;
  }
}

function clearTabCopy() {
  try {
    Object.keys(sessionStorage).filter((key) => key.startsWith(TAB_COPY_PREFIX)).forEach((key) => sessionStorage.removeItem(key));
  } catch { /* blocked storage held nothing */ }
}

// --- The app's copy ----------------------------------------------------------

// The files app.html names, those loaded on first use, then the pages that lead to
// them, so what is kept always belongs together; older ones go last. Again only after an
// update, or a day.
async function keepAppFiles() {
  const cache = await caches.open(APP_CACHE);
  const at = (path) => new URL(path, document.baseURI).href;
  const kept = readStoredJson(localStorage, OFFLINE_FILES_KEY);
  if (kept?.version === APP_VERSION && Date.now() - kept.at < OFFLINE_RENEW_MS && await cache.match(at('app.html'))) return;

  const res = await fetch('app.html', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`app.html returned ${res.status}`);
  const html = await res.text();
  const page = new DOMParser().parseFromString(html, 'text/html');
  const files = [...page.querySelectorAll('script[src], link[rel="stylesheet"]'), ...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"], script[src*="section-page.js"]')]
    .map((el) => at(el.getAttribute('src') || el.getAttribute('href')))
    .concat(CHART_GEO_URL, WORLD_TOPOLOGY_URL)
    .filter((url) => url.startsWith(at('.')) || url.startsWith('https://cdn.jsdelivr.net/'));
  await Promise.all(files.map(async (url) => {
    // Its address changes with its version (?v=, @).
    if (/[?@]/.test(url) && await cache.match(url)) return;
    await cache.add(new Request(url, { cache: 'no-cache' }));
  }));
  const pages = [at('.'), at('404.html')];
  await cache.addAll(pages.map((url) => new Request(url, { cache: 'no-cache' })));
  await cache.put(at('app.html'), new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  const current = new Set([...files, ...pages, at('app.html')]);
  await Promise.all((await cache.keys()).filter(({ url }) => !current.has(url)).map((request) => cache.delete(request)));
  writeStoredJson(localStorage, OFFLINE_FILES_KEY, { version: APP_VERSION, at: Date.now() });
}

// --- Transactions waiting to be sent -----------------------------------------
// Each has a negative `row` until the sheet gives it a real one.

const everyOfflineTransaction = () => readStoredJson(localStorage, OFFLINE_TRANSACTIONS_KEY) ?? [];

function offlineTransactions() {
  const spreadsheetId = getActiveSpreadsheetId();
  return everyOfflineTransaction().filter((t) => t.spreadsheetId === spreadsheetId);
}

function writeOfflineTransactions(list) {
  if (!writeStoredJson(localStorage, OFFLINE_TRANSACTIONS_KEY, list)) throw new Error("This browser's storage is full or blocked.");
  updateOfflineMenu();
}

// A new one, or the waiting `row` changed. Returns its row.
function keepTransactionOffline(transaction, row = null) {
  const list = everyOfflineTransaction();
  if (row === null) {
    const kept = { ...transaction, spreadsheetId: getActiveSpreadsheetId(), row: Math.min(-Date.now(), ...list.map((t) => t.row - 1)) };
    writeOfflineTransactions([...list, kept]);
    return kept.row;
  }
  if (!list.some((t) => t.row === row)) throw new Error('This one is already in your sheet. Close it and open it from the list.');
  writeOfflineTransactions(list.map((t) => (t.row === row ? { ...t, ...transaction } : t)));
  return row;
}

function dropOfflineTransactions(rows) {
  writeOfflineTransactions(everyOfflineTransaction().filter((t) => !rows.includes(t.row)));
}

function sameTransaction(a, b) {
  return TRANSACTION_FIELDS.every((field) => (field === 'amount'
    ? Math.abs(a.amount - b.amount) < 0.005
    : String(a[field] ?? '').trim() === String(b[field] ?? '').trim()));
}

// How many rows of the sheet read exactly like `t`.
function countInSheet(t) {
  return allTransactions.filter((s) => s.row > 0 && sameTransaction(s, t)).length;
}

const transactionCountText = (n) => `${n} transaction${n === 1 ? '' : 's'}`;

let sendingOffline = null;

// One run at a time, over every open tab, so none is added twice.
function sendOfflineTransactions() {
  if (!offlineTransactions().length || offlineNow()) return Promise.resolve();
  sendingOffline ??= (navigator.locks
    ? navigator.locks.request('ledger-offline-transactions', { ifAvailable: true }, (lock) => (lock ? sendEachOfflineTransaction() : undefined))
    : sendEachOfflineTransaction()
  ).finally(() => { sendingOffline = null; });
  return sendingOffline;
}

async function sendEachOfflineTransaction() {
  let sent = 0;
  const problems = [];
  try {
    // Track and Setting never loaded these.
    if (!accountsDataLoaded) await initAccountManager();
    if (!transactionsDataLoaded) await initTransactions();
    for (const { row } of offlineTransactions()) {
      await refreshTransactions(true);
      if (usingOfflineCopy()) throw new Error('the connection was lost');
      const t = offlineTransactions().find((kept) => kept.row === row);
      if (!t) continue;
      // An earlier try whose answer was lost may have arrived: then there is one more like it.
      const same = countInSheet(t);
      if (t.sameBefore === undefined || same <= t.sameBefore) {
        keepTransactionOffline({ sameBefore: same }, row);
        await appendValues(TRANSACTIONS_RANGE, [transactionRowValues(t)]);
      }
      // Out of the queue before the balance moves, so that never happens twice.
      dropOfflineTransactions([row]);
      sent += 1;
      if (!t.updateBalance) continue;
      try {
        await refreshAccountsList(true);
        const result = await addToAccountBalance(t.account, t.amount);
        if (!result.writable) problems.push(`${t.account}'s balance was left as it is: ${result.reason}`);
      } catch (err) {
        problems.push(`${t.account}'s balance couldn't be updated by ${formatCurrency(t.amount)}: ${err.message}`);
      }
    }
  } catch (err) {
    problems.push(`Couldn't send ${transactionCountText(offlineTransactions().length)}: ${err.message}. Will try again.`);
  }
  if (sent) await refreshTransactions(true).catch(() => {});
  const text = [sent ? `Sent to your sheet: ${transactionCountText(sent)}.` : '', ...problems].filter(Boolean).join(' ');
  if (text) showToast(text, problems.length > 0);
}

// --- The switch --------------------------------------------------------------

function updateOfflineMenu() {
  const btn = document.getElementById('offline-send-btn');
  if (!btn) return;
  document.getElementById('offline-switch').checked = offlineModeOn();
  const waiting = offlineTransactions().length;
  btn.hidden = !waiting;
  btn.textContent = `${transactionCountText(waiting)} to send`;
}

async function turnOfflineModeOn() {
  if (!('serviceWorker' in navigator) || !('caches' in window)) throw new Error("this browser doesn't support it");
  if (!isSignedIn() || !getActiveSpreadsheetId()) throw new Error('sign in first');
  if (!await siteReachable()) throw new Error('connect to the internet first');
  localStorage.setItem(OFFLINE_KEY, '1');
  await navigator.serviceWorker.register('sw.js');
  await keepAppFiles();
  // Every tab afresh, whatever an earlier use left.
  await caches.delete(SHEET_CACHE);
  resetSheetReads();
  await completeSheetCopy();
  // Asks the browser not to clear it when space runs low; a no changes nothing here.
  navigator.storage?.persist?.().catch(() => {});
}

// Ledger's own only: Health shares this site.
async function removeOwnServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.filter((reg) => reg.scope === routerRoot).map((reg) => reg.unregister()));
}

// Also on sign-out: nothing of the sheet stays on the device.
async function turnOfflineModeOff() {
  [OFFLINE_KEY, OFFLINE_TRANSACTIONS_KEY, OFFLINE_FILES_KEY].forEach((key) => removeStoredKey(localStorage, key));
  rangesFromCopy.clear();
  startedOffline = false;
  resumeWanted = false;
  updateOfflineMenu();
  await removeOwnServiceWorker();
  if ('caches' in window) await Promise.all([APP_CACHE, SHEET_CACHE].map((name) => caches.delete(name)));
}

async function onOfflineSwitch({ target }) {
  target.disabled = true;
  try {
    if (target.checked) {
      showToast('Getting ready to work offline…');
      await turnOfflineModeOn();
      showToast('Works offline is on.');
    } else if (everyOfflineTransaction().length) {
      showToast(`${transactionCountText(everyOfflineTransaction().length)} must be sent first.`, true);
    } else {
      await turnOfflineModeOff();
      showToast('Works offline is off.');
    }
  } catch (err) {
    await turnOfflineModeOff().catch(() => {});
    showToast(`Couldn't turn on Works offline: ${err.message}.`, true);
  } finally {
    target.disabled = false;
    updateOfflineMenu();
  }
}

// False when the user would rather keep transactions that haven't been sent.
function confirmLosingOfflineTransactions() {
  const waiting = everyOfflineTransaction().length;
  return !waiting || confirm(`Sign out and lose ${transactionCountText(waiting)} not sent yet?`);
}

// --- Back online -------------------------------------------------------------

// After every load (loadDashboard): from the sheet, sends what waits and renews both copies.
async function afterOfflineLoad() {
  updateOfflineMenu();
  if (!offlineModeOn()) return;
  if (offlineNow() || usingOfflineCopy()) {
    showToast(copyTakenAt ? `You're offline. Sheet from ${localTimestamp(new Date(copyTakenAt))}.` : "You're offline.");
    return;
  }
  resumeWanted = false;
  await sendOfflineTransactions();
  Promise.all([keepAppFiles(), completeSheetCopy()]).catch((err) => console.warn('Renewing the offline copy failed:', err));
}

let resuming = false;

async function resumeOnline() {
  if (!resumeWanted || resuming || !offlineModeOn() || document.hidden || navigator.onLine === false) return;
  // An open form is finished first: signing in again leaves the page, and its row may move.
  if (isFormOpen()) return;
  resuming = true;
  try {
    if (!await siteReachable()) return;
    if (startedOffline) {
      if (Date.now() - (Number(readStoredJson(sessionStorage, RESUME_RELOAD_KEY)) || 0) < RESUME_RELOAD_GAP_MS) return;
      if (writeStoredJson(sessionStorage, RESUME_RELOAD_KEY, Date.now())) location.reload();
      return;
    }
    if (loadStoredToken()) {
      await loadDashboard(true);
      return;
    }
    if (renewSilently()) return;
    resumeWanted = false;
    handleAuthChange(null);
    if (offlineTransactions().length) showToast(`Sign in to send ${transactionCountText(offlineTransactions().length)}.`);
  } finally {
    resuming = false;
  }
}

// The check runs only while a connection is awaited.
let resumeTimer = null;

function watchForConnection() {
  resumeTimer ??= setInterval(() => {
    if (resumeWanted) {
      resumeOnline();
      return;
    }
    clearInterval(resumeTimer);
    resumeTimer = null;
  }, RESUME_CHECK_MS);
}

function initOffline() {
  updateOfflineMenu();
  document.getElementById('offline-switch').addEventListener('change', onOfflineSwitch);
  window.addEventListener('offline', () => {
    if (!offlineModeOn()) return;
    resumeWanted = true;
    watchForConnection();
    showToast("You're offline. New transactions save on this device.");
  });
  window.addEventListener('online', resumeOnline);
  document.addEventListener('visibilitychange', resumeOnline);
}
