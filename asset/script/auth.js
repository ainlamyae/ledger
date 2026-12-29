const TOKEN_STORAGE_KEY = 'ledger_token';
const CONSENTED_STORAGE_KEY = 'ledger_consented';
// drive.file sees only files the app created or the user picked, not the whole
// Drive. userinfo.email/profile only show the account's name/avatar in the header.
const SHEETS_SCOPE = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
].join(' ');

let tokenClient = null;
let accessToken = null;
let authChangeHandler = () => {};
// Set for the mobile return-to-tab retry, so its failure stays quiet.
let pendingSilent = false;
// Tokens last ~1hr with no refresh token (that needs a server-held secret). At
// expiry the page renews in the same window (redirect renewal, below) when it
// can do so unnoticed; otherwise it turns signed-out.
let expiryTimer = null;
// Less life than this left and ensureAccessToken() asks for a new token, so a
// form isn't opened on one that dies before Save.
const TOKEN_MIN_REMAINING_MS = 2 * 60 * 1000;
// Used when GIS's response leaves out expires_in.
const DEFAULT_TOKEN_LIFETIME_S = 3600;
const MOBILE_UA_PATTERN = /Mobi|Android|iPhone|iPad|IEMobile/i;
// Silent retries the mobile sign-in makes on returning to the tab.
const MOBILE_SILENT_RETRY_LIMIT = 3;

// Redirect renewal: the whole page goes to Google's authorize endpoint and comes
// straight back with a token in the URL fragment. Unlike GIS's popup it runs in
// the page's own window, so it sees the Google session that window keeps; on an
// iPhone home-screen app the popup opens in a separate browser that often has
// none. With prompt=none Google shows nothing and answers at once: a token while
// its session lasts (weeks to months), or an error that falls back to 🔑.
const OAUTH_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
// The one redirect URI, registered on the OAuth client: the app root. The page
// the user was on comes back through the pending record, not the URI.
const APP_ROOT_URL = new URL('.', document.baseURI).href;
// The signed-in email, passed as login_hint so Google picks the right account
// without asking when the browser holds several. Cleared on sign-out.
const ACCOUNT_HINT_STORAGE_KEY = 'ledger_account_hint';
// When the last silent renewal failed, and whether Google said sign-in is needed.
const SILENT_RENEW_BLOCK_KEY = 'ledger_silent_renew_block';
// sessionStorage: { state, returnTo, silent, startedAt } for the redirect in flight.
const REDIRECT_PENDING_KEY = 'ledger_auth_redirect';
// sessionStorage: when this tab last left for a silent renewal (loop guard).
const SILENT_RENEW_LAST_KEY = 'ledger_silent_renew_at';
// Back on the app with less life than this left, it renews before a tap needs it.
const RENEW_AHEAD_MS = 5 * 60 * 1000;
// A silent renewal that failed for another reason (offline, server) isn't retried sooner.
const SILENT_RENEW_COOLDOWN_MS = 10 * 60 * 1000;
// Never two silent renewals from one tab within this, whatever comes back.
const SILENT_RENEW_MIN_GAP_MS = 60 * 1000;
// A pending record older than this is from an abandoned attempt.
const REDIRECT_PENDING_MAX_AGE_MS = 10 * 60 * 1000;
// Google's prompt=none answers meaning only an interactive sign-in will do; no
// silent retry until one succeeds.
const SIGN_IN_REQUIRED_ERRORS = ['login_required', 'interaction_required', 'consent_required', 'account_selection_required'];
const STANDALONE_QUERY = '(display-mode: standalone)';
// True while this page is navigating away to finish a redirect: nothing boots.
let leavingPage = false;
// Set once initAuth runs, so a return-to-app renewal never fires before boot.
let authStarted = false;

// Callers parked on an in-flight requestAccessToken. GIS reports through one
// shared callback, so every waiter is resolved by whichever request lands.
let authWaiters = [];
// Whether a requestToken() call is outstanding, so overlapping callers join it
// instead of starting a second request whose result they'd be handed.
let tokenRequestInFlight = false;

function requestToken(params) {
  tokenRequestInFlight = true;
  tokenClient.requestAccessToken(params);
}

function resolveAuthWaiters(token) {
  const waiters = authWaiters;
  authWaiters = [];
  waiters.forEach((resolve) => resolve(token));
}

function loadStoredToken() {
  const raw = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (!raw) return null;

  const { token, expiresAt } = JSON.parse(raw);
  if (Date.now() >= expiresAt) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    return null;
  }
  return { token, expiresAt };
}

function storeToken(token, expiresInSeconds) {
  const expiresAt = Date.now() + (expiresInSeconds || DEFAULT_TOKEN_LIFETIME_S) * 1000;
  localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify({ token, expiresAt }));
  localStorage.setItem(CONSENTED_STORAGE_KEY, '1');
  // Any successful sign-in means Google has a session again: silent renewal may resume.
  removeStoredKey(localStorage, SILENT_RENEW_BLOCK_KEY);
  scheduleTokenExpiry(expiresAt);
}

// At expiry: another tab's newer token wins; else a silent same-window renewal
// when nothing would be lost; else signed-out quietly, no popup.
function scheduleTokenExpiry(expiresAt) {
  clearTimeout(expiryTimer);
  expiryTimer = setTimeout(() => {
    const stored = loadStoredToken();
    if (stored) {
      adoptToken(stored);
      return;
    }
    if (renewSilently()) return;
    accessToken = null;
    authChangeHandler(null);
  }, Math.max(expiresAt - Date.now(), 0));
}

// A token another tab signed in with, taken over without a request of our own.
function adoptToken(stored) {
  const wasSignedOut = !accessToken;
  accessToken = stored.token;
  scheduleTokenExpiry(stored.expiresAt);
  if (wasSignedOut) authChangeHandler(accessToken);
}

// Signing in on one ledger tab signs in the others.
window.addEventListener('storage', (event) => {
  if (event.key !== TOKEN_STORAGE_KEY || !tokenClient) return;
  const stored = loadStoredToken();
  if (stored && stored.token !== accessToken) adoptToken(stored);
});

// ---- Redirect renewal ----

// Storage can be blocked or full: these never throw.
function readStoredJson(storage, key) {
  try {
    const raw = storage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStoredJson(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function removeStoredKey(storage, key) {
  try {
    storage.removeItem(key);
  } catch {
    // Blocked storage held nothing to remove.
  }
}

// An open form or dialog may hold typing that leaving the page would lose.
function isFormOpen() {
  return Boolean(document.querySelector('.modal:not([hidden])'));
}

// Phones and home-screen apps, where GIS's popup opens a separate browser.
function prefersRedirectSignIn() {
  return MOBILE_UA_PATTERN.test(navigator.userAgent)
    || navigator.standalone === true
    || Boolean(window.matchMedia?.(STANDALONE_QUERY).matches);
}

function silentRenewBlocked() {
  const block = readStoredJson(localStorage, SILENT_RENEW_BLOCK_KEY);
  if (block && (block.signInRequired || Date.now() - block.at < SILENT_RENEW_COOLDOWN_MS)) return true;
  const lastAttempt = Number(readStoredJson(sessionStorage, SILENT_RENEW_LAST_KEY)) || 0;
  return Date.now() - lastAttempt < SILENT_RENEW_MIN_GAP_MS;
}

// Only someone who signed in here before, on a visible page, with nothing open
// and a network to reach Google over.
function canRenewSilently() {
  return Boolean(localStorage.getItem(CONSENTED_STORAGE_KEY))
    && !document.hidden
    && !isFormOpen()
    && navigator.onLine !== false
    && !silentRenewBlocked();
}

// Leaves for a prompt=none renewal if it can; returns whether the page is leaving.
function renewSilently() {
  if (leavingPage || !canRenewSilently()) return false;
  // No loop guard without storage, so no silent renewal either.
  if (!writeStoredJson(sessionStorage, SILENT_RENEW_LAST_KEY, Date.now())) return false;
  return redirectForToken({ silent: true });
}

function randomState() {
  return [...crypto.getRandomValues(new Uint8Array(16))]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

// Sends the page to Google's authorize endpoint. Silent: prompt=none and a
// history replace, so Back never lands on Google. Interactive: Google's normal
// screens, consent only the first time. Returns false if it couldn't leave.
function redirectForToken({ silent }) {
  const state = randomState();
  const pending = { state, returnTo: location.href, silent, startedAt: Date.now() };
  // Without the record the answer can't be checked, so it would be thrown away.
  if (!writeStoredJson(sessionStorage, REDIRECT_PENDING_KEY, pending)) return false;

  const params = new URLSearchParams({
    client_id: CONFIG.CLIENT_ID,
    redirect_uri: APP_ROOT_URL,
    response_type: 'token',
    scope: SHEETS_SCOPE,
    include_granted_scopes: 'true',
    state,
  });
  const hint = localStorage.getItem(ACCOUNT_HINT_STORAGE_KEY);
  if (hint) params.set('login_hint', hint);
  if (silent) params.set('prompt', 'none');
  else if (!localStorage.getItem(CONSENTED_STORAGE_KEY)) params.set('prompt', 'consent');

  leavingPage = true;
  const url = `${OAUTH_AUTHORIZE_URL}?${params}`;
  if (silent) location.replace(url);
  else location.assign(url);
  return true;
}

// Google's answer arrives on the app root as #access_token=…&state=… or
// #error=…&state=…. Runs as this file loads, before the router reads the address.
function consumeRedirectResponse() {
  if (!location.hash.includes('state=')) return;
  const params = new URLSearchParams(location.hash.slice(1));
  const token = params.get('access_token');
  const error = params.get('error');
  if (!token && !error) return;

  // The token never stays in the address bar or the history entry.
  history.replaceState(history.state, '', location.href.split('#')[0]);

  const pending = readStoredJson(sessionStorage, REDIRECT_PENDING_KEY);
  removeStoredKey(sessionStorage, REDIRECT_PENDING_KEY);
  // Only the answer to this tab's own request counts, so a crafted link can't
  // plant another account's token.
  const state = params.get('state');
  if (!pending || !state || pending.state !== state
      || Date.now() - pending.startedAt > REDIRECT_PENDING_MAX_AGE_MS) {
    console.warn('Ignored a sign-in response this tab did not ask for.');
    return;
  }

  if (token) {
    storeToken(token, Number(params.get('expires_in')) || 0);
  } else {
    if (pending.silent) {
      writeStoredJson(localStorage, SILENT_RENEW_BLOCK_KEY, {
        at: Date.now(),
        signInRequired: SIGN_IN_REQUIRED_ERRORS.includes(error),
      });
    }
    if (!pending.silent || !SIGN_IN_REQUIRED_ERRORS.includes(error)) console.warn('Sign-in redirect failed:', error);
  }

  // Back to the page the user was on, if it was another one of ours.
  let target = null;
  try {
    target = new URL(pending.returnTo);
  } catch {
    // Unreadable: stay on the app root.
  }
  if (target && target.origin === location.origin && target.href.split('#')[0] !== location.href.split('#')[0]) {
    leavingPage = true;
    location.replace(target.href);
  }
}

// Back on the app (or restored from the back-forward cache) with the token gone
// or nearly so: renew now, before a tap needs it.
function renewOnReturn(event) {
  if (event.type === 'pageshow' && !event.persisted) return;
  if (!authStarted || leavingPage || document.hidden) return;
  const stored = loadStoredToken();
  if (stored && stored.expiresAt - Date.now() > RENEW_AHEAD_MS) {
    if (stored.token !== accessToken) adoptToken(stored);
    return;
  }
  renewSilently();
}
document.addEventListener('visibilitychange', renewOnReturn);
window.addEventListener('pageshow', renewOnReturn);

// A Google window may open only inside the user's own click; a popup from a timer
// or a background read is what used to appear unasked. No API: assume a click.
function hasUserActivation() {
  return navigator.userActivation ? navigator.userActivation.isActive : true;
}

// gsi/client loads `async`, so it may not have arrived yet: wait for its load event.
function waitForGoogleIdentity() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  const script = document.querySelector('script[src^="https://accounts.google.com/gsi/client"]');
  return new Promise((resolve) => script.addEventListener('load', resolve, { once: true }));
}

// Whether it came.
const GOOGLE_IDENTITY_WAIT_MS = 6000;

function googleIdentityLoads() {
  const loaded = () => Boolean(window.google?.accounts?.oauth2);
  if (loaded()) return Promise.resolve(true);
  const script = document.querySelector('script[src^="https://accounts.google.com/gsi/client"]');
  return new Promise((resolve) => {
    const done = () => resolve(loaded());
    script.addEventListener('load', done, { once: true });
    script.addEventListener('error', done, { once: true });
    setTimeout(done, GOOGLE_IDENTITY_WAIT_MS);
  });
}

// Ends the outstanding request; returns whether it was the quiet mobile retry.
function finishTokenRequest() {
  const wasSilent = pendingSilent;
  pendingSilent = false;
  tokenRequestInFlight = false;
  return wasSilent;
}

// A failure leaves whatever token is still held; its expiry timer signs out.
function reportTokenFailure(message, detail, wasSilent) {
  console.error(message, detail);
  resolveAuthWaiters(null);
  if (!accessToken) authChangeHandler(null, { ...detail, silent: wasSilent });
}

async function initAuth(onAuthChange) {
  authChangeHandler = onAuthChange;
  // Finishing a redirect: the page is about to be replaced, so load nothing.
  if (leavingPage) return;
  authStarted = true;
  const stored = loadStoredToken();
  accessToken = stored?.token || null;

  // Gone or nearly gone: renew in this window before loading anything, so
  // the page isn't loaded only to leave a moment later.
  const remaining = stored ? stored.expiresAt - Date.now() : 0;
  if (remaining <= RENEW_AHEAD_MS && renewSilently()) return;

  // Signed out in another tab.
  if (!localStorage.getItem(CONSENTED_STORAGE_KEY)) clearTabCopy();

  // A token in hand reads the sheet now; Google's script is only needed for the next one.
  const started = Boolean(accessToken) && !offlineModeOn();
  if (started) {
    scheduleTokenExpiry(stored.expiresAt);
    authChangeHandler(accessToken);
  }

  // Works offline: no internet, or Google's script didn't come.
  if (offlineModeOn() && (navigator.onLine === false || !await googleIdentityLoads())) {
    startedOffline = true;
    authChangeHandler(null);
    return;
  }

  await waitForGoogleIdentity();

  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CONFIG.CLIENT_ID,
    scope: SHEETS_SCOPE,
    callback: (response) => {
      const wasSilent = finishTokenRequest();
      if (response.error) {
        reportTokenFailure('OAuth error:', response, wasSilent);
        return;
      }
      const wasSignedIn = accessToken !== null;
      accessToken = response.access_token;
      storeToken(accessToken, response.expires_in);
      resolveAuthWaiters(accessToken);
      // A renewal mid-session keeps the page as it is; only a sign-in loads it.
      if (!wasSignedIn) authChangeHandler(accessToken);
    },
    // Popup closed or blocked.
    error_callback: (err) => reportTokenFailure('OAuth flow error:', err, finishTokenRequest()),
  });

  if (started) return;
  if (accessToken) {
    scheduleTokenExpiry(stored.expiresAt);
    authChangeHandler(accessToken);
    return;
  }

  // No token: signed-out view with the 🔑 icon. No window opens on page load.
  authChangeHandler(null);
}

function signIn() {
  // Phones and home-screen apps sign in in this window, which also leaves the
  // Google session here for later silent renewals. Not with a form open: its
  // typing would be lost, so the popup below serves that Save instead.
  if (prefersRedirectSignIn() && !isFormOpen() && redirectForToken({ silent: false })) return;

  // First-timers need 'consent'; a returning user's '' lets GIS reuse the
  // browser's Google session, often with no UI or one account-picker click.
  const hasConsented = localStorage.getItem(CONSENTED_STORAGE_KEY);
  requestToken({ prompt: hasConsented ? '' : 'consent' });

  // On mobile GIS opens a new tab with no window.opener, so the token never posts
  // back. Back on this tab the browser has a Google session, so a silent request
  // succeeds. Deliberately not via requestToken(): it never parks waiters.
  if (MOBILE_UA_PATTERN.test(navigator.userAgent)) {
    let attempts = 0;
    const retryOnReturn = () => {
      if (document.hidden || isSignedIn()) return;
      if (++attempts > MOBILE_SILENT_RETRY_LIMIT) {
        document.removeEventListener('visibilitychange', retryOnReturn);
        return;
      }
      pendingSilent = true;
      tokenClient.requestAccessToken({ prompt: 'none' });
    };
    document.addEventListener('visibilitychange', retryOnReturn);
  }
}

function signOut() {
  if (!confirmLosingOfflineTransactions()) return;
  clearTimeout(expiryTimer);
  if (accessToken && window.google?.accounts?.oauth2) {
    google.accounts.oauth2.revoke(accessToken, () => {});
  }
  accessToken = null;
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  // A different person may sign in next on this browser: they need their own
  // consent, and mustn't inherit this user's spreadsheet.
  localStorage.removeItem(CONSENTED_STORAGE_KEY);
  removeStoredKey(localStorage, ACCOUNT_HINT_STORAGE_KEY);
  removeStoredKey(localStorage, SILENT_RENEW_BLOCK_KEY);
  removeStoredKey(sessionStorage, REDIRECT_PENDING_KEY);
  removeStoredKey(sessionStorage, SILENT_RENEW_LAST_KEY);
  // Nothing of this user's sheet stays on the device.
  turnOfflineModeOff().catch((err) => console.warn('Removing the offline copy failed:', err));
  clearTabCopy();
  applyDisplay('');
  Object.keys(localStorage).filter((key) => key.startsWith(FIRST_READS_PREFIX)).forEach((key) => localStorage.removeItem(key));
  clearActiveSpreadsheetId();
  clearMarketCache();
  authChangeHandler(null);
}

// For the header's name/avatar, and the email kept as the renewal's login_hint;
// data access stays on drive.file.
async function fetchUserInfo() {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return null;
  const info = await res.json();
  if (info.email) {
    try {
      localStorage.setItem(ACCOUNT_HINT_STORAGE_KEY, info.email);
    } catch {
      // Without a hint Google may ask which account; nothing else changes.
    }
  }
  return info;
}

// A token good for the next couple of minutes, or null; awaited before a form
// opens so Save doesn't hit a 401. A stored token with life left (maybe another
// tab's) comes straight back. Otherwise sign-in runs, but only inside the user's
// click; `interactive: false` never opens a window.
function ensureAccessToken({ interactive = true } = {}) {
  const stored = loadStoredToken();
  if (stored && stored.expiresAt - Date.now() > TOKEN_MIN_REMAINING_MS) {
    if (stored.token !== accessToken) adoptToken(stored);
    return Promise.resolve(stored.token);
  }

  if (!tokenClient || !interactive || !hasUserActivation()) return Promise.resolve(null);
  // One popup, opened synchronously in the click.
  return requestTokenAndWait(signIn);
}

// Parks the caller on the shared GIS callback, calling `start` only when no
// request is outstanding: a second click joins the open one rather than racing it.
function requestTokenAndWait(start) {
  return new Promise((resolve) => {
    authWaiters.push(resolve);
    if (!tokenRequestInFlight) start();
  });
}

function getAccessToken() {
  return accessToken;
}

function isSignedIn() {
  return accessToken !== null;
}

// Before anything reads the address: take a token Google just sent back.
consumeRedirectResponse();
