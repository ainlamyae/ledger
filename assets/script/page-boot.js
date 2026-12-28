// index.html's start-up, before first paint (after theme-boot.js).

// Always start at the top: panels re-render fresh on every load.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

// Bulbs start hidden unless this browser last had them on, so a row
// turned off doesn't flash before the Settings tab loads (app.js's SWITCHES_KEY).
try {
    var ledgerSwitches = JSON.parse(localStorage.getItem('ledger_switches') || 'null');
    // Main page only: section pages run this too.
    if (!window.ledgerSectionPage && !(ledgerSwitches && ledgerSwitches.SHOW_BULBS === 1)) {
        document.documentElement.setAttribute('data-bulbs-pref', 'hidden');
    }
} catch (e) {}

// The hub/page layout before first paint; page-nav.js and router.js fill in the rest.
if (!window.ledgerSectionPage) {
    document.documentElement.classList.add('home-hub');
} else {
    document.documentElement.classList.add('section-pages');
    document.documentElement.dataset.page = window.ledgerSectionPage.route.length ? 'block' : 'hub';
}

// A service worker only while Works offline is on (offline.js).
let worksOffline = false;
try { worksOffline = localStorage.getItem('ledger_offline') === '1'; } catch (e) {}
if (worksOffline && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Works offline: no service worker —', err));
} else if ('serviceWorker' in navigator) {
    // Otherwise remove one a browser still has, with its cache, and reload once so the page
    // comes straight from the server. Ledger's own only: Health shares this site.
    navigator.serviceWorker.getRegistrations().then(async (registrations) => {
        const own = registrations.filter((reg) => reg.scope === new URL('.', document.baseURI).href);
        if (!own.length) return;
        await Promise.all(own.map((reg) => reg.unregister()));
        if ('caches' in window) {
            const keys = (await caches.keys()).filter((key) => key.startsWith('ledger'));
            await Promise.all(keys.map((key) => caches.delete(key)));
        }
        window.location.reload();
    }).catch(() => {});
}
