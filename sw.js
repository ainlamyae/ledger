// Only while Works offline is on (asset/script/offline.js, page-boot.js): opens the app
// without internet, from the files offline.js keeps. The network always comes first, so
// online it never serves an older file. Google's addresses never pass through here.
const APP_CACHE = 'ledger-app';
// A connection that hangs counts as none, where there is a kept copy.
const NETWORK_WAIT_MS = 4000;
const ROOT = new URL('./', self.location.href);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const own = url.origin === ROOT.origin && url.pathname.startsWith(ROOT.pathname);
  // `ping` is offline.js asking whether there really is a connection.
  if (request.method !== 'GET' || url.searchParams.has('ping')) return;
  if (own || url.origin === 'https://cdn.jsdelivr.net') event.respondWith(networkFirst(request, url));
});

async function networkFirst(request, url) {
  const kept = await keptCopy(request, url);
  if (!kept) return fetch(request);
  let timer;
  const wait = new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('timeout')), NETWORK_WAIT_MS); });
  try {
    return await Promise.race([fetch(request), wait]);
  } catch {
    return kept;
  } finally {
    clearTimeout(timer);
  }
}

// 404.html builds any of the app's addresses, as GitHub Pages uses it for a row's.
async function keptCopy(request, url) {
  const cache = await caches.open(APP_CACHE);
  if (request.mode !== 'navigate') return cache.match(request, { ignoreVary: true });
  const page = url.pathname.slice(ROOT.pathname.length).split('/')[0];
  // A page of its own, which 404.html can't build.
  if (page === 'copyright') return undefined;
  return cache.match(new URL(page && page !== 'index.html' ? '404.html' : './', ROOT).href, { ignoreVary: true });
}
