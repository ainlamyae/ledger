// Section pages as a hub and pages: /finance/ shows its glance cards and one tile per
// block, /finance/account/ that block alone under a breadcrumb. Moving between them
// rewrites the address (router.js owns history). The home page keeps every section.
// A wide screen gets a sidebar of every page; a phone the tiles and breadcrumb.

function pageNavSections() {
  return [...document.querySelectorAll('#main-nav a[data-section]')].map((link) => ({
    id: link.dataset.section,
    label: link.textContent.trim(),
    href: link.getAttribute('href'),
    panels: [...document.querySelectorAll(`#${link.dataset.section} > .panel[data-route]`)],
  }));
}

function navSection(id) {
  return pageNavSections().find((s) => s.id === id);
}

function pageHref(section, panel) {
  return soloPanel(section.id) ? section.href : `${section.href}${panel.dataset.route}/`;
}

// A tile or sidebar link to a block's page.
function setPageLink(el, section, panel) {
  el.href = pageHref(section, panel);
  el.dataset.section = section.id;
  el.dataset.route = panel.dataset.route;
}

// A plain left click; a modified one (new tab, window) is left to the browser.
function isPlainClick(event) {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0);
}

// Same section: switch in place. Another section is another page load.
function onPageLinkClick(event, sectionId, panel) {
  if (!window.ledgerSectionPage || window.ledgerSectionPage.section !== sectionId) return;
  if (!isPlainClick(event)) return;
  event.preventDefault();
  // Close an open form page first or the page stays hidden under it.
  if (routedForms.length) closeFormPages(panel, panel ? () => navigateSectionPage(panel) : null);
  else navigateSectionPage(panel);
}

// A hub's tile order, by page route; unlisted tiles go last.
const TILE_ORDER = {
  finance: ['chart', 'transaction', 'recurring', 'account'],
  market: ['watchlist', 'portfolio', 'insight'],
};

// Tile colour (.page-tile[data-kind]); unlisted stay gray.
const TILE_KINDS = {
  'finance/chart': 'chart',
  'market/watchlist': 'chart',
  'market/stock': 'ai',
  'market/insight': 'ai',
};

// A tile's icon, by "<section>/<page>".
const TILE_ICONS = {
  'finance/chart': '📈',
  'finance/transaction': '🧾',
  'finance/recurring': '🔁',
  'finance/account': '🏦',
  'market/watchlist': '👀',
  'market/portfolio': '💼',
  'market/insight': '🤖',
  'track/leetcode': '🧩',
  'track/work-time': '⏱️',
  'track/car-service': '🚗',
  'track/travel': '✈️',
  'track/application': '📨',
  'track/contact': '👥',
  'setting/settings': '⚙️',
};

// Pages with no tile or sidebar link; their addresses still open.
const PAGES_WITHOUT_TILES = [
  'finance/breakdown',
];

function pageHasTile(section, panel) {
  return !PAGES_WITHOUT_TILES.includes(`${section.id}/${panel.dataset.route}`);
}

// A tile link; `setup` sets its attributes before the title goes in.
function createTile(className, label, setup) {
  const tile = document.createElement('a');
  tile.className = className;
  setup(tile);
  const title = document.createElement('span');
  title.className = 'page-tile-title';
  title.textContent = label;
  tile.appendChild(title);
  return tile;
}

// A section's tiles and sidebar links alike, in TILE_ORDER.
function sectionEntries(section) {
  const order = TILE_ORDER[section.id] || [];
  const rank = (e) => (order.includes(e.key) ? order.indexOf(e.key) : order.length);
  return section.panels
    .filter((panel) => pageHasTile(section, panel) && !panel.dataset.tileHost)
    .map((panel) => ({ key: panel.dataset.route, label: routedHeadingText(panel), panel }))
    .sort((a, b) => rank(a) - rank(b));
}

// Sets an entry's link attributes and click handling on `el`.
function setEntryLink(el, section, entry) {
  setPageLink(el, section, entry.panel);
  el.addEventListener('click', (event) => onPageLinkClick(event, section.id, entry.panel));
}

// A card of tiles under its title.
function createTileCard(section, title, entries) {
  const grid = document.createElement('nav');
  grid.className = 'page-tiles icon-tiles';
  grid.setAttribute('aria-label', `${title} pages`);
  entries.forEach((entry) => {
    const tile = createTile('page-tile icon-tile', entry.label, (el) => {
      const kind = TILE_KINDS[`${section.id}/${entry.key}`];
      if (kind) el.dataset.kind = kind;
      const icon = Object.assign(document.createElement('span'), { className: 'page-tile-icon', textContent: TILE_ICONS[`${section.id}/${entry.key}`] ?? '📄' });
      icon.setAttribute('aria-hidden', 'true');
      el.appendChild(icon);
    });
    setEntryLink(tile, section, entry);
    grid.appendChild(tile);
  });
  const card = document.createElement('div');
  card.className = 'card';
  const heading = document.createElement('h3');
  heading.textContent = title;
  card.append(heading, grid);
  return card;
}

// The same card on the home page and the section's hub.
function buildPageTiles(section) {
  const card = createTileCard(section, section.label, sectionEntries(section));
  // data-tile-host puts a tile elsewhere (Stock's among Insight's modes).
  section.panels.filter((panel) => pageHasTile(section, panel) && panel.dataset.tileHost).forEach((panel) => {
    const host = document.getElementById(panel.dataset.tileHost);
    if (!host) return;
    const tile = createTile('page-tile', routedHeadingText(panel), (el) => {
      const kind = TILE_KINDS[`${section.id}/${panel.dataset.route}`];
      if (kind) el.dataset.kind = kind;
    });
    setEntryLink(tile, section, { key: panel.dataset.route, panel });
    host.appendChild(tile);
  });
  document.getElementById(section.id).insertBefore(card, section.panels[0] || null);
  renderPageBadges();
}

// --- Badges ("A<T $13", "28d", "Log") on a tile's corner and after its breadcrumb.
// `badge` is { text, title, record? } (record: the row it opens), or null to clear.
const pageBadges = new Map(); // "<section id>/<block slug>" -> badge

function setPageBadge(sectionId, route, badge) {
  if (badge) pageBadges.set(`${sectionId}/${route}`, badge);
  else pageBadges.delete(`${sectionId}/${route}`);
  renderPageBadges();
}

function placeBadge(parent, sectionId, route) {
  parent.querySelector(':scope > .page-badge')?.remove();
  const badge = pageBadges.get(`${sectionId}/${route}`);
  if (!badge) return;
  const el = document.createElement('span');
  el.className = 'page-badge';
  el.textContent = badge.text;
  el.title = badge.title;
  if (badge.record) {
    el.classList.add('page-badge-action');
    el.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      openBadgeRecord(sectionId, route, badge.record);
    });
  }
  parent.appendChild(el);
}

// Today's day as a page: in place on its own section's pages, else by its address.
function openBadgeRecord(sectionId, route, record) {
  const panel = document.querySelector(`#${sectionId} > .panel[data-route="${route}"]`);
  if (window.ledgerSectionPage?.section === sectionId) openRecordRoute(panel, record);
  else location.href = routeUrl(panel, [{ slug: record }]);
}

function renderPageBadges() {
  document.querySelectorAll('.page-tile[data-route]').forEach((tile) => {
    placeBadge(tile, tile.dataset.section, tile.dataset.route);
  });
  // The loop above clears Insight's tiles too; their age badges go back on.
  renderInsightAgeBadges();
  const sectionId = window.ledgerSectionPage?.section;
  const crumb = sectionId && document.querySelector(`#${sectionId} > .page-crumb`);
  if (!crumb) return;
  const panel = document.documentElement.dataset.page === 'block' ? currentRoutedPanel() : null;
  if (panel) placeBadge(crumb, sectionId, panel.dataset.route);
  else crumb.querySelector(':scope > .page-badge')?.remove();
}

// "Ledger / Finance / Account": every level above the current one links back.
function createCrumb(className, id = null) {
  const crumb = document.createElement('nav');
  if (id) crumb.id = id;
  crumb.className = className;
  crumb.setAttribute('aria-label', 'Breadcrumb');
  return crumb;
}

function crumbIcon() {
  const link = document.createElement('a');
  link.className = 'page-crumb-icon';
  link.href = routerRoot;
  const icon = document.createElement('img');
  icon.src = 'favicon.svg';
  icon.alt = '';
  icon.width = 20;
  icon.height = 20;
  link.appendChild(icon);
  setupCrumbIcon(link);
  return link;
}

function crumbHomeLink() {
  const home = document.createElement('a');
  home.href = routerRoot;
  home.textContent = 'Ledger';
  return home;
}

function crumbSeparator(className = '') {
  const span = document.createElement('span');
  if (className) span.className = className;
  span.textContent = '/';
  return span;
}

// The home page's own: "Ledger" alone, as the current level.
function buildHomeCrumb() {
  const crumb = createCrumb('page-crumb');
  const current = document.createElement('span');
  current.className = 'page-crumb-current';
  current.textContent = 'Ledger';
  crumb.append(crumbIcon(), current);
  const dashboard = document.getElementById('dashboard');
  dashboard.insertBefore(crumb, dashboard.firstChild);
}

function buildPageCrumb(section) {
  const group = document.getElementById(section.id);
  const crumb = createCrumb('page-crumb');
  // On the hub the section is the current level, so its link and separator hide.
  const back = document.createElement('a');
  back.className = 'page-crumb-back';
  back.href = section.href;
  back.textContent = section.label;
  back.addEventListener('click', (event) => onPageLinkClick(event, section.id, null));
  // On a view's page (Insight's Plan) the block is a link too, back to its page.
  const block = document.createElement('a');
  block.className = 'page-crumb-block';
  block.hidden = true;
  block.addEventListener('click', (event) => onPageLinkClick(event, section.id, section.panels.find((p) => p.dataset.route === block.dataset.route)));
  const blockSeparator = crumbSeparator('page-crumb-block');
  blockSeparator.hidden = true;
  const current = document.createElement('span');
  current.className = 'page-crumb-current';
  // A solo section's block is the section, so it isn't named twice.
  if (group.hasAttribute('data-solo')) crumb.append(crumbHomeLink(), crumbSeparator(), block, blockSeparator, current);
  else crumb.append(crumbHomeLink(), crumbSeparator(), back, crumbSeparator('page-crumb-back'), block, blockSeparator, current);
  crumb.prepend(crumbIcon());
  group.insertBefore(crumb, group.firstChild);
}

function buildSideNav(sections) {
  const aside = document.createElement('aside');
  aside.id = 'side-nav';
  aside.className = 'side-nav';
  aside.setAttribute('aria-label', 'Pages');
  // The links scroll inside the sidebar.
  const links = document.createElement('div');
  links.className = 'side-nav-links';
  aside.appendChild(links);
  sections.forEach((section) => {
    const solo = soloPanel(section.id);
    const heading = document.createElement('a');
    heading.className = 'side-nav-page side-nav-section';
    heading.href = section.href;
    heading.dataset.section = section.id;
    heading.textContent = section.label;
    heading.addEventListener('click', (event) => onPageLinkClick(event, section.id, solo));
    links.appendChild(heading);
    // Settings is one page, so its heading is the link.
    if (solo) return;
    // Same entries and order as the section's tiles.
    sectionEntries(section).forEach((entry) => {
      const link = document.createElement('a');
      link.className = 'side-nav-page side-nav-child';
      link.style.setProperty('--depth', 1);
      setEntryLink(link, section, entry);
      link.textContent = entry.label;
      links.appendChild(link);
    });
  });
  document.body.appendChild(aside);
  document.body.classList.add('with-side-nav');
  initSideNavToggle();
}

// The logo row's toggle, remembered in this browser (theme-boot.js reads it too).
const SIDE_NAV_KEY = 'ledger_side_nav';
// The width from which there is a sidebar (styles.css).
const SIDE_NAV_WIDE_QUERY = '(min-width: 1180px)';

function setSideNavOpen(open) {
  const toggle = document.getElementById('side-nav-toggle');
  if (open) delete document.documentElement.dataset.sideNav;
  else document.documentElement.dataset.sideNav = 'closed';
  const label = open ? 'Hide sidebar' : 'Show sidebar';
  toggle.title = label;
  toggle.setAttribute('aria-label', label);
  toggle.setAttribute('aria-expanded', String(open));
  try {
    if (open) localStorage.removeItem(SIDE_NAV_KEY);
    else localStorage.setItem(SIDE_NAV_KEY, 'closed');
  } catch (e) {}
}

function initSideNavToggle() {
  const toggle = document.getElementById('side-nav-toggle');
  if (!toggle) return;
  setSideNavOpen(document.documentElement.dataset.sideNav !== 'closed');
  toggle.addEventListener('click', () => {
    setSideNavOpen(document.documentElement.dataset.sideNav === 'closed');
  });
  // Ctrl+. (⌘. on a Mac).
  document.addEventListener('keydown', (event) => {
    if (event.key !== '.' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    if (!window.matchMedia(SIDE_NAV_WIDE_QUERY).matches) return;
    event.preventDefault();
    toggle.click();
  });
}

// The app icon leading a breadcrumb: with a sidebar (wide screens) it opens or closes it;
// without one it is a link to the main page, which `goHome` may handle in place.
function setupCrumbIcon(link, goHome = null) {
  const wide = window.matchMedia(SIDE_NAV_WIDE_QUERY);
  const label = () => {
    link.title = wide.matches ? 'Show or hide the sidebar' : 'Ledger';
    link.setAttribute('aria-label', link.title);
  };
  label();
  wide.addEventListener('change', label);
  link.addEventListener('click', (event) => {
    if (!wide.matches) {
      goHome?.(event);
      return;
    }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    document.getElementById('side-nav-toggle').click();
  });
}

// Marks the current section and page in the sidebar and fills the breadcrumb.
function updatePageNav(panel) {
  const sectionId = window.ledgerSectionPage?.section ?? null;
  document.querySelectorAll('#side-nav a').forEach((link) => {
    const isSection = link.classList.contains('side-nav-section');
    const current = link.dataset.section === sectionId
      && (isSection ? !panel || panel === soloPanel(sectionId) : panel?.dataset.route === link.dataset.route);
    link.classList.toggle('active', current);
    if (current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  updateActionBar();
  if (sectionId) {
    const section = navSection(sectionId);
    const view = panel && currentRouteView(panel);
    const crumb = document.querySelector(`#${sectionId} > .page-crumb`);
    crumb.querySelectorAll('.page-crumb-block').forEach((el) => { el.hidden = !view; });
    const block = crumb.querySelector('a.page-crumb-block');
    if (view) {
      block.textContent = routedHeadingText(panel);
      block.href = pageHref(section, panel);
      block.dataset.route = panel.dataset.route;
    }
    document.querySelector(`#${sectionId} .page-crumb-current`).textContent = view
      ? view.textContent.trim()
      : (panel ? routedHeadingText(panel) : section.label);
  }
  renderPageBadges();
}

// Runs once, before the router reads the address (bootDashboard, app.js).
function initPageNav() {
  initActionBars();
  liftFormActions();
  const sections = pageNavSections();
  buildSideNav(sections);
  // Home: every section's tiles under its glance cards; each opens that page.
  if (!window.ledgerSectionPage) {
    document.documentElement.classList.add('home-hub');
    buildHomeCrumb();
    sections.forEach(buildPageTiles);
    return;
  }
  const section = sections.find((s) => s.id === window.ledgerSectionPage.section);
  if (!section) return;
  document.documentElement.classList.add('section-pages');
  section.panels.forEach(groupHeaderActions);
  section.panels.forEach(liftPageActions);
  section.panels.forEach(liftSelectionBar);
  buildPageTiles(section);
  buildHubBar(section);
  buildPageCrumb(section);
  // The form pages' crumb; updateFormPage moves it into the open form.
  document.body.appendChild(createCrumb('page-crumb form-crumb', 'form-crumb'));
}

// A form crumb link: a plain click runs onClick in place.
function formCrumbLink(text, href, onClick) {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = text;
  a.addEventListener('click', (event) => {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    onClick();
  });
  return a;
}

// "Ledger / Finance / Transaction / Log" over a form page; its links close the form.
function updateFormCrumb(panel, steps) {
  const crumb = document.getElementById('form-crumb');
  const section = navSection(window.ledgerSectionPage?.section);
  if (!crumb || !section) return;
  crumb.textContent = '';
  crumb.append(crumbIcon(), crumbHomeLink(), crumbSeparator(), formCrumbLink(section.label, section.href, () => closeFormPages(null)));
  const blockHref = panel && pageHref(section, panel);
  if (panel) {
    crumb.append(crumbSeparator(), formCrumbLink(routedHeadingText(panel), blockHref, () => closeFormPages(panel)));
  }
  // Levels between the block and the current one link too.
  steps.forEach((step, i) => {
    if (i < steps.length - 1 && panel) {
      const href = `${blockHref}${steps.slice(0, i + 1).map((s) => `${s.slug}/`).join('')}`;
      crumb.append(crumbSeparator(), formCrumbLink(step.label, href, () => openFormStep(panel, step)));
      return;
    }
    const current = document.createElement('span');
    current.className = 'page-crumb-current';
    current.textContent = step.label;
    crumb.append(crumbSeparator(), current);
  });
}

// --- The bottom bar's buttons, over the plain one. First match: an open form's
// actions, an unlifted visible selection bar, page actions, header group.
const SELECTION_BAR_IDS = ['tx-bulk-actions', 'contacts-bulk-actions'];
const SELECTION_BAR_SELECTOR = SELECTION_BAR_IDS.map((id) => `#${id}`).join(', ');
const VISIBLE_SELECTION_BAR_SELECTOR = SELECTION_BAR_IDS.map((id) => `#${id}:not([hidden])`).join(', ');
const HEADER_ACTIONS_SELECTOR = ':scope > .panel-header > .panel-header-actions';

// Groups a block's header buttons, ending in ❌; wraps a bare <h2> in a .panel-header.
function groupHeaderActions(panel) {
  let header = panel.querySelector(':scope > .panel-header');
  if (!header) {
    const heading = panel.querySelector(':scope > h2');
    if (!heading) return;
    header = document.createElement('div');
    header.className = 'panel-header';
    heading.before(header);
    header.appendChild(heading);
  }
  const buttons = [...header.querySelectorAll(':scope > button')];
  const group = document.createElement('div');
  group.className = 'panel-header-actions';
  if (buttons.length) buttons[0].before(group);
  else header.appendChild(group);
  group.append(...buttons);
  const close = createPageClose();
  close.classList.add('header-action-close');
  group.appendChild(close);
}

function createPageClose() {
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn modal-close page-action-close';
  close.title = 'Close';
  close.setAttribute('aria-label', 'Close');
  close.textContent = '❌';
  return close;
}

// A block's action row (Tune's ♻️ 🔄 💾) joins its header group before ❌.
function liftPageActions(panel) {
  const row = panel.querySelector('.panel-actions[data-page-actions]');
  const group = panel.querySelector(HEADER_ACTIONS_SELECTOR);
  if (!row || !group) return;
  const close = group.querySelector('.header-action-close');
  [...row.children]
    .filter((el) => !el.classList.contains('page-action-close'))
    .forEach((el) => group.insertBefore(el, close));
  row.remove();
}

// A selection bar's buttons lead the header's while rows are ticked.
function liftSelectionBar(panel) {
  const bar = panel.querySelector(SELECTION_BAR_SELECTOR);
  const group = panel.querySelector(HEADER_ACTIONS_SELECTOR);
  if (bar && group) group.prepend(bar);
}

// Each form's actions move to the form's top.
function liftFormActions() {
  document.querySelectorAll('.modal .modal-actions').forEach((bar) => {
    bar.classList.add('modal-actions-top');
    bar.parentElement.prepend(bar);
  });
}

// A hub's bar: just its ❌.
function buildHubBar(section) {
  const bar = document.createElement('div');
  bar.className = 'panel-actions hub-actions';
  bar.appendChild(createPageClose());
  document.getElementById(section.id).appendChild(bar);
}

function currentActionBar() {
  if (!window.ledgerSectionPage) return null;
  const formBar = document.querySelector('html[data-form-page] .modal.form-page .modal-actions');
  if (formBar) return formBar;
  const panel = document.querySelector(`#${window.ledgerSectionPage.section} > .panel.page-active`);
  if (!panel) return document.querySelector(`#${window.ledgerSectionPage.section} > .hub-actions`);
  // A selection bar lifted into the header group shows inside that group's bar.
  const selectionBar = panel.querySelector(VISIBLE_SELECTION_BAR_SELECTOR);
  if (selectionBar && !selectionBar.closest('.panel-header-actions')) return selectionBar;
  return panel.querySelector('.panel-actions[data-page-actions]')
    || panel.querySelector(HEADER_ACTIONS_SELECTOR);
}

// Puts className on el (if any) and off every other element.
function markOnly(className, el) {
  document.querySelectorAll(`.${className}`).forEach((other) => {
    if (other !== el) other.classList.remove(className);
  });
  el?.classList.add(className);
}

function updateActionBar() {
  const bar = currentActionBar();
  markOnly('action-bar', bar);
  // A view hub (Insight before a mode is picked) shows only ❌.
  const panel = bar?.closest('.panel');
  const onHub = !!panel && !!panel.querySelector('[data-route-view]') && !currentRouteView(panel)
    && !bar.closest(SELECTION_BAR_SELECTOR);
  markOnly('action-bar-hub', onHub ? bar : null);
  if (bar) document.documentElement.dataset.actionBar = '1';
  else delete document.documentElement.dataset.actionBar;
}

// Whether Back leads to another of Ledger's pages, not out of the app.
function cameFromLedgerPage() {
  if (window.navigation?.entries) {
    const { currentEntry } = window.navigation;
    const previous = currentEntry && window.navigation.entries()[currentEntry.index - 1];
    return Boolean(previous?.url?.startsWith(routerRoot)) && previous.url !== currentEntry.url;
  }
  return Boolean(history.state?.ledgerPage) || (history.length > 1 && document.referrer.startsWith(routerRoot));
}

// ❌ on a selection bar clears it; elsewhere it goes back to the page before. (A form's ❌ is its Cancel.)
function onPageActionClose(event) {
  const close = event.target.closest('.page-action-close');
  if (!close) return;
  const selectionBar = close.closest(SELECTION_BAR_SELECTOR);
  if (selectionBar) {
    const panel = selectionBar.closest('.panel');
    const selectAll = panel.querySelector('thead input[type="checkbox"]:checked');
    if (selectAll) selectAll.click();
    panel.querySelectorAll('tbody input[type="checkbox"]:checked').forEach((box) => box.click());
    return;
  }
  if (!window.ledgerSectionPage) return;
  if (cameFromLedgerPage()) {
    history.back();
    return;
  }
  // Opened by its address: up a level. A view to its block, a block to the hub, a hub
  // (or a solo block) home.
  const panel = currentRoutedPanel();
  const blockPanel = panel && currentRouteView(panel) ? panel : null;
  if (!panel || (!blockPanel && soloPanel(window.ledgerSectionPage.section))) {
    location.href = routerRoot;
    return;
  }
  navigateSectionPage(blockPanel);
}

function initActionBars() {
  document.addEventListener('click', onPageActionClose);
  SELECTION_BAR_IDS.forEach((id) => {
    const bar = document.getElementById(id);
    if (bar) new MutationObserver(updateActionBar).observe(bar, { attributes: true, attributeFilter: ['hidden'] });
  });
}
