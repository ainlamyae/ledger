// The home page's tiles, and each page's breadcrumb, buttons and sidebar. A section has no
// page of its own (Setting is one): its pages are at the root, /account/, /travel/. Moving
// between a section's pages rewrites the address (router.js owns history).
// A wide screen gets a sidebar of every page; a phone the tiles and breadcrumb.

function pageNavSections() {
  return Object.entries(APP_SECTIONS).map(([id, { name, path }]) => ({
    id,
    label: name,
    href: path,
    panels: [...document.querySelectorAll(`#${id} > .panel[data-route]`)],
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

// A page's entry in the list (route.js).
function listedPage(section, panel) {
  return APP_SECTIONS[section.id].pages.find((page) => page.route === panel.dataset.route) ?? {};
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

// Tiles and sidebar links alike, in the user's order (display.js): the home page's main
// card ('home') or Track's ('track'), without the hidden ones.
function listEntries(name) {
  return displayList(name).filter((item) => !item.hidden).map(({ id, sectionId, name: label, icon, tint }) => {
    const section = navSection(sectionId);
    return { label, icon, tint, section, panel: section.panels.find((panel) => panel.dataset.route === id) };
  });
}

// Setting has no tile: its links are the breadcrumb's icon and the sidebar's.
function settingEntry() {
  const section = navSection('setting');
  return { label: APP_SECTIONS.setting.name, section, panel: section.panels[0] };
}

// Sets an entry's link attributes and click handling on `el`.
function setEntryLink(el, { section, panel }) {
  setPageLink(el, section, panel);
  el.addEventListener('click', (event) => onPageLinkClick(event, section.id, panel));
}

const tileCards = []; // { groupId, card, grid, entries() } for refreshPageNav

function fillTileCard({ groupId, card, grid, entries }) {
  const tiles = entries().map((entry) => {
    const tile = createTile('page-tile icon-tile', entry.label, (el) => {
      if (entry.tint) el.dataset.kind = entry.tint;
      const icon = Object.assign(document.createElement('span'), { className: 'page-tile-icon', textContent: entry.icon });
      icon.setAttribute('aria-hidden', 'true');
      el.appendChild(icon);
    });
    setEntryLink(tile, entry);
    return tile;
  });
  grid.replaceChildren(...tiles);
  card.hidden = !tiles.length || (groupId === 'track' && homeCardHidden('track'));
}

// A card of tiles, under its group's glance cards if it has any, headed by `title`.
function buildTileCard(groupId, entries, label, title) {
  const card = document.createElement('div');
  card.className = 'card';
  card.append(Object.assign(document.createElement('h3'), { textContent: title }));
  const grid = document.createElement('nav');
  grid.className = 'page-tiles icon-tiles';
  grid.setAttribute('aria-label', label);
  card.append(grid);
  const group = document.getElementById(groupId);
  group.insertBefore(card, group.querySelector(':scope > .panel'));
  tileCards.push({ groupId, card, grid, entries });
  fillTileCard(tileCards.at(-1));
}

// A page with a `host` has its tile there (Stock's among Insight's modes).
function buildHostedTiles(section) {
  section.panels.filter((panel) => listedPage(section, panel).host).forEach((panel) => {
    const { host, tint } = listedPage(section, panel);
    const tile = createTile('page-tile', routedHeadingText(panel), (el) => {
      if (tint) el.dataset.kind = tint;
    });
    setEntryLink(tile, { section, panel });
    document.getElementById(host).appendChild(tile);
  });
}

// The tiles and sidebar again, after their order changes (applyDisplay).
function refreshPageNav() {
  if (!window.ledgerSectionPage) showHomeCards();
  tileCards.forEach(fillTileCard);
  fillSideNav();
  markSideNav(window.ledgerSectionPage ? currentRoutedPanel() : null);
  renderPageBadges();
}

// --- Badges ("A<T $13.40", "28d", "Log") on a tile's corner and after its breadcrumb.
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

// "Ledger / Travel": every level above the current one links back.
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

// Setting's icon at the breadcrumb's right end, opposite the logo.
function crumbSettingLink() {
  const { icon, name } = APP_SECTIONS.setting;
  const link = Object.assign(document.createElement('a'), { className: 'page-crumb-icon page-crumb-setting', textContent: icon, title: name });
  link.setAttribute('aria-label', name);
  setEntryLink(link, settingEntry());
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
  crumb.append(crumbIcon(), current, crumbSettingLink());
  const dashboard = document.getElementById('dashboard');
  dashboard.insertBefore(crumb, dashboard.firstChild);
}

function buildPageCrumb(section) {
  const group = document.getElementById(section.id);
  const crumb = createCrumb('page-crumb');
  // On a view's page (Insight's Plan) the block is a link too, back to its page.
  const block = document.createElement('a');
  block.className = 'page-crumb-block';
  block.hidden = true;
  block.addEventListener('click', (event) => onPageLinkClick(event, section.id, section.panels.find((p) => p.dataset.route === block.dataset.route)));
  const blockSeparator = crumbSeparator('page-crumb-block');
  blockSeparator.hidden = true;
  const current = document.createElement('span');
  current.className = 'page-crumb-current';
  crumb.append(crumbIcon(), crumbHomeLink(), crumbSeparator(), block, blockSeparator, current);
  if (section.id !== 'setting') crumb.append(crumbSettingLink());
  group.insertBefore(crumb, group.firstChild);
}

function buildSideNav() {
  const aside = document.createElement('aside');
  aside.id = 'side-nav';
  aside.className = 'side-nav';
  aside.setAttribute('aria-label', 'Pages');
  // The links scroll inside the sidebar.
  const links = document.createElement('div');
  links.className = 'side-nav-links';
  aside.appendChild(links);
  document.body.appendChild(aside);
  document.body.classList.add('with-side-nav');
  fillSideNav();
  initSideNavToggle();
}

// Same entries and order as home's tiles: the main card's and Setting, then Track over its own.
function fillSideNav() {
  const link = (entry, child) => {
    const a = document.createElement('a');
    a.className = `side-nav-page${child ? ' side-nav-child' : ''}`;
    if (child) a.style.setProperty('--depth', 1);
    setEntryLink(a, entry);
    a.textContent = entry.label;
    return a;
  };
  // Track's name only heads its links.
  const heading = Object.assign(document.createElement('span'), { className: 'side-nav-page side-nav-section', textContent: APP_SECTIONS.track.name });
  document.querySelector('.side-nav-links').replaceChildren(
    ...[...listEntries('home'), settingEntry()].map((entry) => link(entry, false)),
    heading,
    ...listEntries('track').map((entry) => link(entry, true)),
  );
}

// The logo row's toggle, remembered in this browser (theme-boot.js reads it too).
const SIDE_NAV_KEY = 'ledger_side_nav';
// The width from which there is a sidebar (style.css).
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

// Marks the current page in the sidebar.
function markSideNav(panel) {
  const sectionId = window.ledgerSectionPage?.section ?? null;
  document.querySelectorAll('#side-nav a').forEach((link) => {
    const current = link.dataset.section === sectionId && panel?.dataset.route === link.dataset.route;
    link.classList.toggle('active', current);
    if (current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

// The sidebar's mark, the bottom bar and the breadcrumb.
function updatePageNav(panel) {
  const sectionId = window.ledgerSectionPage?.section ?? null;
  markSideNav(panel);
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
  buildSideNav();
  // Home: the main card under the glance cards, then Track's.
  if (!window.ledgerSectionPage) {
    document.documentElement.classList.add('home-hub');
    buildHomeCrumb();
    showHomeCards();
    buildTileCard('finance', () => listEntries('home'), 'Finance pages', APP_SECTIONS.finance.name);
    buildTileCard('track', () => listEntries('track'), 'Track pages', APP_SECTIONS.track.name);
    // Their tiles are on the main card.
    ['market', 'setting'].forEach((id) => { document.getElementById(id).hidden = true; });
    renderPageBadges();
    return;
  }
  const section = sections.find((s) => s.id === window.ledgerSectionPage.section);
  if (!section) return;
  document.documentElement.classList.add('section-pages');
  section.panels.forEach(groupHeaderActions);
  section.panels.forEach(liftPageActions);
  section.panels.forEach(liftSelectionBar);
  buildHostedTiles(section);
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

// "Ledger / Travel / Log" over a form page; its links close the form.
function updateFormCrumb(panel, steps) {
  const crumb = document.getElementById('form-crumb');
  const section = navSection(window.ledgerSectionPage?.section);
  if (!crumb || !section) return;
  crumb.textContent = '';
  crumb.append(crumbIcon(), crumbHomeLink());
  if (!isCardSection(section.id)) crumb.append(crumbSeparator(), formCrumbLink(section.label, section.href, () => closeFormPages(null)));
  const blockHref = panel && pageHref(section, panel);
  // Setting's block is its section, so it isn't named twice.
  if (panel && !soloPanel(section.id)) {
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

function currentActionBar() {
  if (!window.ledgerSectionPage) return null;
  const formBar = document.querySelector('html[data-form-page] .modal.form-page .modal-actions');
  if (formBar) return formBar;
  const panel = document.querySelector(`#${window.ledgerSectionPage.section} > .panel.page-active`);
  if (!panel) return null;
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
  // Opened by its address: up a level. A view to its block, a block home.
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
