// Every page of the app: its address, name, emoji, colour and place. The one list the
// tiles, sidebar and breadcrumb (page-nav.js, router.js) are built from, and from which
// `node script/page.cjs` writes the page folders, 404.html, sitemap.xml and app.html's names.
//
// A section:
//   path      its folder; '' when its pages sit at the root
//   card      no page, address or breadcrumb step of its own: its name is only on home
//   home      its tiles are on home's main card, not on one of its own
//   route     its own page is this block, so it has no pages below it, only `children`
// A page:
//   route     its folder, and its data-route in app.html
//   name      its step in the breadcrumb and the browser tab
//   icon      its tile's emoji
//   tint      its tile's colour (.page-tile[data-kind], style.css); without one, gray
//   children  the pages its own buttons open, one folder deeper
//   tile      false: no tile or sidebar link, only its address
//   host      the element its tile goes in, instead of a card
//   home      its tile is on home's main card, whatever its section's
// The order here is the order on the screen, until the user picks their own (display.js).
const APP_SECTIONS = {
  finance: {
    path: '',
    name: 'Finance',
    card: true,
    home: true,
    pages: [
      { route: 'chart', name: 'Chart', icon: '📈', tint: 'chart' },
      { route: 'transaction', name: 'Transaction', icon: '🧾', children: [{ route: 'log', name: 'Log' }] },
      { route: 'account', name: 'Account', icon: '🏦', children: [{ route: 'transfer', name: 'Transfer' }, { route: 'add', name: 'Add' }] },
      { route: 'recurring', name: 'Recurring', icon: '🔁', children: [{ route: 'add', name: 'Add' }] },
      { route: 'breakdown', name: 'Breakdown', tile: false, children: [{ route: 'add', name: 'Add' }] },
    ],
  },
  market: {
    path: '',
    name: 'Market',
    card: true,
    home: true,
    pages: [
      { route: 'portfolio', name: 'Portfolio', icon: '💼', children: [{ route: 'log', name: 'Log' }] },
      { route: 'watchlist', name: 'Watch List', icon: '👀', tint: 'chart', children: [{ route: 'add', name: 'Add' }] },
      { route: 'insight', name: 'Insight', icon: '🤖', tint: 'ai', children: [{ route: 'snapshot', name: 'Snapshot' }] },
      { route: 'stock', name: 'Stock', tint: 'ai', host: 'financial-insight-mode-actions' },
    ],
  },
  track: {
    path: '',
    name: 'Track',
    card: true,
    pages: [
      { route: 'work-time', name: 'Work Time', icon: '⏱️', children: [{ route: 'log', name: 'Log' }] },
      { route: 'car-service', name: 'Car Service', icon: '🚗', home: true },
      { route: 'travel', name: 'Travel', icon: '✈️', children: [{ route: 'log', name: 'Log' }] },
      { route: 'application', name: 'Application', icon: '📨', children: [{ route: 'log', name: 'Log' }] },
      { route: 'contact', name: 'Contact', icon: '👥', children: [{ route: 'add', name: 'Add' }] },
    ],
  },
  setting: {
    path: 'setting/',
    name: 'Setting',
    route: 'settings',
    icon: '⚙️',
    home: true,
    children: [{ route: 'add', name: 'Add' }],
    pages: [],
  },
};

if (typeof module !== 'undefined') module.exports = { APP_SECTIONS };
