// Which cards the home page shows, and which icons, in what order: its main card's, then
// Track's. Set on Setting, in one row of the Setting tab, LEDGER_DISPLAY_JSON (DISPLAY_JSON
// is Health's):
//   { "icons": 8, "card": { "order": [...], "hidden": [...] }, "home": {...}, "track": {...} },
// cards by HOME_CARDS' id, icons by route (route.js). No row: everything, in the app's own
// order. The sidebar follows the icons.
//
// Hiding only leaves something off the screen: an icon's page still opens by its address.

const DISPLAY_KEY = 'LEDGER_DISPLAY_JSON';
// The device's copy, so the next load starts in the right order instead of jumping to it.
const DISPLAY_STORAGE_KEY = 'ledger_display';

// The home page's cards, by data-card in app.html. The main card isn't one: it has Setting.
const HOME_CARDS = [
  { id: 'summary', name: 'Summary' },
  { id: 'track', name: 'Track' },
];

const iconPages = (onMainCard) => Object.entries(APP_SECTIONS).flatMap(([sectionId, section]) => (
  (section.route ? [section] : section.pages)
    .filter((page) => page.tile !== false && !page.host && Boolean(section.home || page.home) === onMainCard)
    // Setting always shows: it is the way back to this list.
    .map((page) => ({ id: page.route, sectionId, name: page.name, icon: page.icon, tint: page.tint, locked: sectionId === 'setting' }))
));

// Each list Setting offers, in the app's own order.
const DISPLAY_LISTS = { card: HOME_CARDS, home: iconPages(true), track: iconPages(false) };
const DISPLAY_TITLES = { card: 'Home Card', home: 'Finance Icon', track: 'Track Icon' };

let displayText = '';
try { displayText = localStorage.getItem(DISPLAY_STORAGE_KEY) ?? ''; } catch (e) {}

// One list as `text` has it: every icon in its order, each with `hidden`. One the text
// doesn't know (new since it was saved) goes after the one it follows in the app's order.
function displayList(name, text = displayText) {
  const items = DISPLAY_LISTS[name];
  const saved = parseJsonObject(text)?.[name] ?? {};
  const ids = (list) => (Array.isArray(list) ? [...new Set(list)] : []).filter((id) => items.some((item) => item.id === id));
  const order = ids(saved.order);
  items.forEach((item, i) => {
    if (!order.includes(item.id)) order.splice(i ? order.indexOf(items[i - 1].id) + 1 : 0, 0, item.id);
  });
  const hidden = ids(saved.hidden);
  return order.map((id) => items.find((item) => item.id === id))
    .map((item) => ({ ...item, hidden: !item.locked && hidden.includes(item.id) }));
}

// Icons a row: the number picked, or null for as many as fit (style.css, .icon-tiles).
const ICON_ROW_COUNTS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
function pickedIconRow(text = displayText) {
  const count = parseJsonObject(text)?.icons;
  return ICON_ROW_COUNTS.includes(count) ? count : null;
}

function applyIconRow() {
  const count = pickedIconRow();
  document.documentElement.style.setProperty('--icon-row', count ?? '');
  document.documentElement.style.setProperty('--icon-min', count ? '3.75rem' : '');
}
applyIconRow();

const homeCardHidden = (id) => displayList('card').find((card) => card.id === id).hidden;

// Home's cards but Track's, whose tiles fillTileCard draws. A row with none left goes too.
function showHomeCards() {
  document.querySelectorAll('#dashboard [data-card]').forEach((card) => { card.hidden = homeCardHidden(card.dataset.card); });
  document.querySelectorAll('#dashboard .cards:has(> [data-card])').forEach((row) => { row.hidden = !row.querySelector(':scope > :not([hidden])'); });
}

// Shows the layout in `text`, and keeps it on the device for the next load.
function applyDisplay(text) {
  const next = parseJsonObject(text) ? text : '';
  try {
    if (next) localStorage.setItem(DISPLAY_STORAGE_KEY, next);
    else localStorage.removeItem(DISPLAY_STORAGE_KEY);
  } catch (e) {}
  if (next === displayText) return;
  displayText = next;
  applyIconRow();
  refreshPageNav();
}

// The layout the settings just read hold. A failed first read has none at all: it says nothing.
function applySavedDisplay() {
  if (Object.keys(currentSettings).length) applyDisplay(getSettingString(DISPLAY_KEY, ''));
}

// --- Setting's cards: a line per item, ticked to show; an icon's also has ↑ and ↓.

function displayButton(text, label, disabled, onClick) {
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: text, title: label, disabled });
  button.setAttribute('aria-label', label);
  button.addEventListener('click', onClick);
  return button;
}

function fillDisplayList(list, items) {
  const move = (from, by) => {
    const next = [...items];
    next.splice(from + by, 0, ...next.splice(from, 1));
    settingBoxesEdited = true;
    fillDisplayList(list, next);
    // The same button of the moved line, or its other one at an end.
    const [up, down] = list.children[from + by].querySelectorAll('button');
    const [same, other] = by < 0 ? [up, down] : [down, up];
    (same.disabled ? other : same).focus();
  };
  list.replaceChildren(...items.map((item, i) => {
    const row = document.createElement('li');
    row.dataset.id = item.id;
    const label = document.createElement('label');
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: !item.hidden, disabled: Boolean(item.locked) });
    box.addEventListener('change', () => { item.hidden = !box.checked; });
    label.append(box, item.icon ? `${item.icon} ${item.name}` : item.name);
    if (item.locked) label.title = 'Always shown: it leads back here';
    row.append(label);
    // The cards keep their places.
    if (item.icon) row.append(
      displayButton('↑', `Move ${item.name} up`, i === 0, () => move(i, -1)),
      displayButton('↓', `Move ${item.name} down`, i === items.length - 1, () => move(i, 1)),
    );
    return row;
  }));
}

function iconRowCard(text) {
  const card = document.createElement('div');
  card.className = 'panel-section card';
  const select = Object.assign(document.createElement('select'), { id: 'display-icons', title: 'Auto fits as many as the screen has room for' });
  select.setAttribute('aria-label', 'Icons per row');
  select.append(new Option('Auto', ''), ...ICON_ROW_COUNTS.map((count) => new Option(count, count)));
  select.value = pickedIconRow(text) ?? '';
  card.append(Object.assign(document.createElement('h3'), { textContent: 'Icons per Row' }), select);
  return card;
}

function displayCards(text) {
  const lists = Object.entries(DISPLAY_TITLES).map(([name, title]) => {
    const card = document.createElement('div');
    card.className = 'panel-section card';
    const list = Object.assign(document.createElement('ul'), { id: `display-${name}`, className: 'display-list' });
    fillDisplayList(list, displayList(name, text));
    card.append(Object.assign(document.createElement('h3'), { textContent: title }), list);
    return card;
  });
  // After the cards, before the icons it lays out.
  lists.splice(1, 0, iconRowCard(text));
  return lists;
}

// The lists as they stand, as the row's JSON; blank when they are the app's own.
function readDisplayCards() {
  const lists = Object.fromEntries(Object.keys(DISPLAY_LISTS).map((name) => {
    const rows = [...document.getElementById(`display-${name}`).children];
    return [name, {
      order: rows.map((row) => row.dataset.id),
      hidden: rows.filter((row) => !row.querySelector('input').checked).map((row) => row.dataset.id),
    }];
  }));
  const icons = Number(document.getElementById('display-icons').value) || null;
  const own = !icons && Object.entries(DISPLAY_LISTS).every(([name, items]) => !lists[name].hidden.length && lists[name].order.join() === items.map(({ id }) => id).join());
  return own ? '' : JSON.stringify(icons ? { icons, ...lists } : lists);
}
