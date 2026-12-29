// Every page of the app is a stub that loads this file, which fetches app.html (the only
// copy of the markup), rebuilds it here and, on any page but home, hides every section but
// the address's own (route.js).

(function () {
  // Pinned absolute, so the router's pushState can't shift relative URLs.
  const base = document.querySelector('base');
  base.href = base.href;

  // Path below the app root: "<block>/<button>", or "<wrapper>/<button>" for Setting (router.js).
  const [SLUG, ...ROUTE] = location.pathname
    .slice(new URL(base.href).pathname.length)
    .split('/')
    .filter((part) => part && part !== 'index.html');

  // Finance, Market and Track were pages, with theirs below them: an old link goes to the
  // new address, or home if its page is gone.
  if (['finance', 'market', 'track'].includes(SLUG)) {
    const [page, ...rest] = ROUTE.map((slug, i) => (i === 0 && slug === 'market' ? 'stock' : slug));
    const listed = Object.values(APP_SECTIONS).some((s) => s.pages.some(({ route }) => route === page));
    const path = listed ? [page, ...rest].map((slug) => `${slug}/`).join('') : '';
    location.replace(new URL(`${path}${location.search}${location.hash}`, base.href));
    return;
  }

  // Start-up steps, registered instead of window.load (long past by the time the
  // scripts arrive), once the app's own have loaded. Route steps run first, so the page
  // shows the right view straight away. Google's script may still be coming (initAuth).
  const bootSteps = [];
  const routeSteps = [];

  window.ledgerPage = {
    onBoot(step) {
      bootSteps.push(step);
    },
    onRoute(step) {
      routeSteps.push(step);
    },
  };

  // The page's section (route.js), or none for the home page: ledgerSectionPage is only
  // there on the others.
  const sections = Object.entries(APP_SECTIONS);
  const [SECTION, { card = false } = {}] = sections.find(([, s]) => (s.path ? s.path === `${SLUG}/` : s.pages.some((page) => page.route === SLUG))) ?? [];
  if (SECTION) window.ledgerSectionPage = { slug: SLUG, route: ROUTE, section: SECTION, card };

  // Content stays hidden until the route steps have run (style.css).
  document.documentElement.dataset.routing = '';

  // Raw attribute values only: the parsed document's base is this page's URL, so
  // its resolved node.src would point inside this section's directory.
  function reviveScript(node) {
    const script = document.createElement('script');
    for (const { name, value } of node.attributes) script.setAttribute(name, value);
    script.textContent = node.textContent;
    // A created script defaults to async; app.html's order is load-bearing, so
    // only the ones marked async stay that way.
    if (!node.hasAttribute('async')) script.async = false;
    return script;
  }

  // `ordered` collects the in-order scripts alone: the app's own, not Google's async ones.
  function appendScript(node, parent, ordered) {
    const script = reviveScript(node);
    if (script.src && !script.async) {
      ordered.push(new Promise((resolve) => {
        // error resolves too: a 404 leaves the page half-built, as on the home page,
        // rather than hanging before the boot steps.
        script.addEventListener('load', resolve, { once: true });
        script.addEventListener('error', resolve, { once: true });
      }));
    }
    parent.appendChild(script);
  }

  function adoptHead(source, ordered) {
    const stylesheets = new Set(
      [...document.head.querySelectorAll('link[rel="stylesheet"]')].map((l) => l.getAttribute('href')),
    );

    [...source.head.children].forEach((node) => {
      // The stub's own <base>, <title> and stylesheet (fetched alongside app.html) stay.
      if (node.tagName === 'BASE' || node.tagName === 'TITLE') return;
      if (node.tagName === 'LINK' && stylesheets.has(node.getAttribute('href'))) return;
      if (node.tagName === 'SCRIPT') {
        // The stub's own head already ran it (motion.js, theme-boot.js).
        if (node.getAttribute('src') && document.head.querySelector(`script[src="${node.getAttribute('src')}"]`)) return;
        appendScript(node, document.head, ordered);
        return;
      }
      document.head.appendChild(document.importNode(node, true));
    });
  }

  // Everything but the scripts, which must be recreated to run and go in last, after
  // showOnly, so no renderer sees the other sections visible.
  function adoptBody(source) {
    const scripts = [];
    [...source.body.childNodes].forEach((node) => {
      if (node.tagName === 'SCRIPT') {
        scripts.push(node);
        return;
      }
      document.body.appendChild(document.importNode(node, true));
    });
    return scripts;
  }

  // Hidden, not removed: loadDashboard still renders into every wrapper.
  function showOnly(sectionId) {
    document.documentElement.dataset.section = sectionId;

    document.querySelectorAll('#dashboard .panel-group').forEach((group) => {
      group.hidden = group.id !== sectionId;
    });

  }

  function showLoadError(message) {
    document.body.innerHTML = '';
    const note = document.createElement('p');
    note.className = 'status status-error page-note';
    note.textContent = `Couldn't load this page: ${message}. `;
    const home = document.createElement('a');
    home.href = '.';
    home.textContent = 'Open Ledger';
    note.appendChild(home);
    document.body.appendChild(note);
  }

  async function build() {
    // Relative to the stub's <base>, so this is the one app.html at the root.
    // Always checked with the server, but sent again only if it changed.
    const response = await fetch('app.html', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`app.html returned ${response.status}`);
    if (SLUG && !SECTION) throw new Error(`"${SLUG}" isn't one of the app's pages`);
    const source = new DOMParser().parseFromString(await response.text(), 'text/html');

    // Adds the rest of app.html's head (page-boot.js runs before the body's scripts).
    const ordered = [];
    adoptHead(source, ordered);

    if (document.readyState === 'loading') {
      await new Promise((resolve) => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
    }

    const scripts = adoptBody(source);
    if (SECTION) showOnly(SECTION);
    scripts.forEach((node) => appendScript(node, document.body, ordered));

    await Promise.all(ordered);
    routeSteps.forEach((step) => step());
    delete document.documentElement.dataset.routing;
    // Its cards come in the way the load went (motion.js).
    window.Motion?.enterPage();

    bootSteps.forEach((step) => step());
  }

  build().catch((err) => {
    delete document.documentElement.dataset.routing;
    console.error('Section page failed to load:', err);
    showLoadError(err.message);
  });
}());
