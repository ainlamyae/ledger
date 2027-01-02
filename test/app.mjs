/* Drives the app in headless Chrome against test/fake-google.js, with the made-up sheet of
   test/sample-sheet.js, so no Google account or sheet is touched.

     node test/app.mjs             every group, side by side
     node test/app.mjs save copy   only the groups named

   Needs Node.js 22+, Chrome or Edge, and Internet for
   Chart.js. CHROME: the browser's path; SHOTS: a folder to keep pictures in. */
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const FAKE = readFileSync(join(ROOT, 'test/fake-google.js'), 'utf8');
const SAMPLE = readFileSync(join(ROOT, 'test/sample-sheet.js'), 'utf8');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Static files, with 404.html for the rest, as GitHub Pages answers.
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif' };
const serveFile = (req, res) => {
  let file = join(ROOT, normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (file.endsWith(sep)) file += 'index.html';
  const found = file.startsWith(ROOT) && existsSync(file) && statSync(file).isFile();
  res.writeHead(found ? 200 : 404, { 'Content-Type': found ? TYPES[extname(file)] || 'text/plain' : 'text/html' });
  res.end(readFileSync(found ? file : join(ROOT, '404.html')));
};
const server = createServer(serveFile);
await new Promise((r) => { server.listen(0, 'localhost', r); });
const SITE = `http://localhost:${server.address().port}/`;
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
const profile = mkdtempSync(join(tmpdir(), 'ledger-test-'));
const chrome = spawn(CHROME, ['--headless=new', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1400,900', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const endpoint = await new Promise((resolve) => {
  let log = '';
  chrome.stderr.on('data', (d) => { const m = (log += d).match(/listening on (ws:\S+)/); if (m) resolve(m[1]); });
});
const ws = new WebSocket(endpoint);
await new Promise((r) => { ws.onopen = r; });
let lastId = 0;
const waiting = new Map();
const listeners = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id) { waiting.get(m.id)(m); waiting.delete(m.id); } else listeners.get(m.sessionId)?.(m);
};
const command = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++lastId;
  waiting.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});

let passed = 0;
let failed = 0;
async function tab(group) {
  const { browserContextId } = await command('Target.createBrowserContext');
  const { targetId } = await command('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await command('Target.attachToTarget', { targetId, flatten: true });
  const cdp = (method, params) => command(method, params, sessionId);
  const errors = [];
  listeners.set(sessionId, (m) => {
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/ERR_BLOCKED_BY_CLIENT/.test(m.params.entry.text)) errors.push(`${m.params.entry.text} ${m.params.entry.url || ''}`);
    if (m.method === 'Page.javascriptDialogOpening') { errors.push(`dialog: ${m.params.message}`); cdp('Page.handleJavaScriptDialog', { accept: true }); }
  });
  await Promise.all(['Page', 'Runtime', 'Log', 'Network'].map((d) => cdp(`${d}.enable`)));
  await cdp('Network.setBlockedURLs', { urls: ['*accounts.google.com*', '*apis.google.com*'] });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: group === 'signedout' ? FAKE : FAKE + SAMPLE });
  const t = {
    cdp, errors,
    check(name, ok) { if (ok) passed++; else failed++; console.log(`${ok ? '  ok  ' : '  FAIL'} ${group}: ${name}`); },
    async eval(expression) {
      const r = await cdp('Runtime.evaluate', { expression: `(() => { const $ = (s) => document.querySelector(s); const shown = (s) => !!$(s)?.checkVisibility(); return (${expression}); })()`, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(`${expression}: ${r.exceptionDetails.exception?.description}`);
      return r.result.value;
    },
    async until(expression, ms = 15000) {
      for (const end = Date.now() + ms; ; await sleep(80)) {
        if (errors.some((e) => /^Section page failed/.test(e))) throw new Error(errors.join('\n'));
        try { if (await t.eval(expression)) return; } catch (e) { if (Date.now() > end) throw e; }
        if (Date.now() > end) throw new Error(`timed out: ${expression}\n${errors.join('\n')}`);
      }
    },
    async open(path) {
      await cdp('Page.navigate', { url: SITE + path });
      await t.until(`location.href.startsWith(${JSON.stringify(SITE + path.split(/[?#]/)[0])}) && document.readyState === 'complete' && !!$('#dashboard') && !('routing' in document.documentElement.dataset) && typeof tokenClient !== 'undefined' && !!tokenClient`);
    },
    loaded: () => t.until('dashboardDataLoaded'),
    click: (s) => t.eval(`($(${JSON.stringify(s)}).click(), true)`),
    set: (s, v) => t.eval(`(() => { const e = $(${JSON.stringify(s)}); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`),
    async phone() {
      await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
    },
    async shot(name) {
      if (process.env.SHOTS) writeFileSync(join(process.env.SHOTS, `${name}.png`), Buffer.from((await cdp('Page.captureScreenshot')).data, 'base64'));
    },
  };
  return t;
}

// Every page folder script/page.cjs writes from the page list, with its breadcrumb and title.
const { APP_SECTIONS } = createRequire(import.meta.url)('../asset/script/route.js');
const PAGES = Object.values(APP_SECTIONS).flatMap(({ path, name, card, children = [], pages }) => {
  const above = card ? [] : [name];
  return [
    ...(card ? [] : [{ path, trail: above }]),
    ...children.map((c) => ({ path: `${path}${c.route}/`, trail: [...above, c.name] })),
    ...pages.flatMap((p) => [
      { path: `${path}${p.route}/`, trail: [...above, p.name] },
      ...(p.children ?? []).map((c) => ({ path: `${path}${p.route}/${c.route}/`, trail: [...above, p.name, c.name] })),
    ]),
  ];
});
const sheet = (tab) => `JSON.parse(localStorage.__fake_sheet).sheets.find((s) => s.title === '${tab}').rows`;
const change = (js) => `(() => { const b = JSON.parse(localStorage.__fake_sheet); const rows = (x) => b.sheets.find((s) => s.title === x).rows; ${js}; localStorage.__fake_sheet = JSON.stringify(b); return true; })()`;
const CRUMB = `[...document.querySelectorAll('.page-crumb')].filter((e) => e.checkVisibility()).map((e) => [...e.children].filter((c) => c.checkVisibility() && !c.matches('.page-badge, .page-crumb-icon')).map((c) => c.textContent).join('')).join()`;
const NO_FORM = `![...document.querySelectorAll('.modal')].some((m) => m.checkVisibility())`;
const noErrors = (t) => {
  const own = t.errors.filter((e) => !/status of 404|twelvedata|net::ERR_/.test(e));
  t.check('no script errors', !own.length || console.log(own.slice(0, 4)));
};

async function showsEvery(t, pages) {
  const wrong = [];
  for (const { path, trail } of pages) {
    await t.open(path); await t.loaded();
    await t.until(`${CRUMB} === ${JSON.stringify(['Ledger', ...trail].join('/'))}`, 4000).catch(async () => wrong.push(`${path}: ${await t.eval(CRUMB)}`));
    const [address, title] = await t.eval(`[location.pathname, document.title]`);
    if (address !== `/${path}` || title !== [...trail, 'Ledger'].join(' — ')) wrong.push(`${path}: ${address} ${title}`);
  }
  t.check(`${pages.length} pages show their address, breadcrumb and title`, !wrong.length || console.log(wrong));
  noErrors(t);
}
const share = (n) => PAGES.filter((_, i) => i % 3 === n);

const GROUPS = {
  async structure(t) {
    const run = spawnSync(process.execPath, [join(ROOT, 'script/page.cjs'), '--check'], { encoding: 'utf8' });
    t.check('every page folder, 404.html, app.html and sitemap.xml match the page list', run.status === 0 || console.log(run.stderr));
  },
  async signedout(t) {
    await t.open('');
    t.check('the key shows, with every icon', await t.eval(`shown('#signin-btn') && [...document.querySelectorAll('.icon-tile')].filter((e) => e.checkVisibility()).length === 12`));
    t.check('nothing was read', await t.eval(`!__requests.length`));
    await t.click('#signin-btn'); await t.until(`shown('#file-gate')`);
    t.check('signed in, it asks for a spreadsheet', await t.eval(`shown('#select-sheet-btn') && shown('#get-template-btn') && !shown('#dashboard')`));
    noErrors(t);
  },
  async copyright(t) {
    await t.open(''); await t.loaded();
    await t.click('.site-footer a[href="copyright/"]');
    await t.until(`location.pathname === '/copyright/' && document.querySelectorAll('#license h3').length > 5`);
    const words = readFileSync(join(ROOT, 'LICENSE.md'), 'utf8').replace(/\|---.*\r?\n/, '').replace(/\]\([^)]*\)|[\s#*|<>[\]]/g, '');
    t.check('© opens Copyright, which shows LICENSE.md word for word', await t.eval(`document.getElementById('license').textContent.replace(/\\s/g, '')`) === words);
    t.check('the © there stays, Ledger goes home', await t.eval(`[...document.querySelectorAll('.site-footer a')].map((a) => a.pathname).join() === '/copyright/,/,/'`));
    await sleep(700); await t.shot('copyright');
    await t.phone(); await sleep(300); t.check('fits a phone', await t.eval(`document.documentElement.scrollWidth <= 390`)); await t.shot('copyright-phone');
    noErrors(t);
  },
  async home(t) {
    await t.open(''); await t.loaded(); await sleep(300);
    t.check('home is named Ledger alone', await t.eval(`document.title === 'Ledger' && ${CRUMB} === 'Ledger'`));
    t.check('no link to /finance/, /market/ or /track/', await t.eval(`![...document.querySelectorAll('a')].some((a) => /^\\/(finance|market|track)(\\/|$)/.test(a.pathname))`));
    t.check('Setting is at the right of the breadcrumb, opposite the logo', await t.eval(`(() => { const [logo, gear] = [...document.querySelectorAll('.page-crumb > .page-crumb-icon')]; const c = gear.parentNode.getBoundingClientRect(), a = logo.getBoundingClientRect(), b = gear.getBoundingClientRect(); return !$('.icon-tile[data-section="setting"]') && gear.textContent === '⚙️' && new URL(gear.href).pathname === '/setting/' && Math.abs((a.left - c.left) - (c.right - b.right)) < 1 && Math.abs((a.top + a.bottom) - (b.top + b.bottom)) < 4; })()`));
    const want = Object.values(APP_SECTIONS).flatMap((s) => (s.route ? [{ home: s.home, address: s.path }] : s.pages.filter((p) => p.tile !== false && !p.host).map((p) => ({ home: s.home || p.home, address: `${s.path}${p.route}/` })))).sort((a, b) => Number(Boolean(b.home)) - Number(Boolean(a.home))).map((p) => `/${p.address}`).join();
    t.check('a tile for every page, in the list order', await t.eval(`[...document.querySelectorAll('.icon-tile')].filter((e) => e.checkVisibility()).map((e) => new URL(e.href).pathname).join()`) === want.replace('/setting/,', ''));
    t.check('the sidebar has the same pages', await t.eval(`[...document.querySelectorAll('#side-nav a:not(.side-nav-section)')].map((e) => new URL(e.href).pathname).join()`) === want);
    t.check('net worth with its chart, the icons, then Track', await t.eval(`(() => { const top = (e) => e.getBoundingClientRect().top; const tops = [$('#net-worth').closest('.card'), $('#finance-glance-spend-chart').closest('.card'), ...[...document.querySelectorAll('.icon-tiles')].map((e) => e.closest('.card'))].map(top); return tops.length === 4 && tops[0] === tops[1] && tops.every((y, i) => i < 2 || y > tops[i - 1]); })()`));
    t.check('its top names look alike', await t.eval(`new Set([...document.querySelectorAll('.side-nav-page:not(.side-nav-child)')].map((e) => { const c = getComputedStyle(e); return [c.fontSize, c.color, c.display].join(); })).size === 1`));
    const month = `${sheet('Statement')}.find((r) => r[0] === isoFromDate(new Date()).slice(0, 7))`;
    t.check('Net worth comes from the sheet', await t.eval(`(() => { return $('#net-worth').textContent === formatCurrency(${sheet('Account')}[0][3]); })()`));
    t.check('Earnings, Spend and Net Income, then the month by category', await t.eval(`(() => { const r = ${month}; const { labels, datasets } = financeCharts['finance-glance-category-chart'].data; const sum = datasets[0].data.reduce((a, b) => a + b, 0); return $('#month-earnings').textContent === formatCurrency(r[1]) && $('#month-spend').textContent === formatCurrency(r[2]) && $('#month-net').textContent === formatCurrency(r.at(-2)) && labels.length > 0 && Math.abs(sum - r[2]) < 0.01; })()`));
    t.check('the spending line ends today at the month\'s total', await t.eval(`(() => { const { labels, datasets } = financeCharts['finance-glance-spend-chart'].data; const d = datasets[0].data; return d.length === new Date().getDate() + 1 && d[0] === 0 && d.at(-1) === ${month}[2] && labels.length >= 29; })()`));
    t.check('the whole month before is behind it, in gray', await t.eval(`(() => { const m = monthSpendByDay([{ date: '2026-01-31', amount: -7 }, { date: '2026-02-10', amount: -5 }], '2026-02-12'); const [now, before] = financeCharts['finance-glance-spend-chart'].data.datasets; return m.length === 31 && m.spent.length === 13 && m.spentBefore.length === 32 && m.spentBefore.at(-1) === 7 && before.data.at(-1) > 0 && before.borderColor !== now.borderColor; })()`));
    t.check('its note is the gap by the same day', await t.eval(`(() => { const report = currentReport; const says = (spent, before) => { renderSummaryCards({ ...report, monthSpend: { ...report.monthSpend, when: 'this month', spent: [0, spent], spentBefore: [0, before, 900] } }); const el = $('#expenses-note'); return el.textContent + el.classList.contains('ws-down'); };
      try { return [says(100, 400), says(450, 400), says(400.2, 400)].join(); } finally { renderSummaryCards(report); } })()`) === '$300 less than last monthfalse,$50 more than last monthtrue,Same as last monthfalse');
    t.check('a finished month is last month, an older one by name', await t.eval(`[['2026-03-02', 'last month'], ['2026-06-02', 'in 2026-02']].every(([today, when]) => { const m = monthSpendByDay([{ date: '2026-02-10', amount: -5 }], today); return m.when === when && m.spent.length === 29 && m.spent.at(-1) === 5; }) && monthSpendByDay([]) === null`));
    t.check('its corners are every card\'s', await t.eval(`new Set([...document.querySelectorAll('#dashboard .card, .ws-tile')].filter((e) => e.checkVisibility()).map((e) => getComputedStyle(e).borderRadius)).size === 1`));
    t.check('the month in one row under the net worth, then spent and the ring', await t.eval(`(() => { const tiles = [...document.querySelectorAll('.ws-tile')]; const at = tiles.map((e) => e.getBoundingClientRect()); const row = ['#month-earnings', '#month-spend', '#month-net'].map((id) => Math.round($(id).getBoundingClientRect().top)); return tiles.length === 2 && new Set(row).size === 1 && row[0] > $('#net-worth').getBoundingClientRect().bottom && row[0] < at[0].top && new Set(at.map((r) => Math.round(r.top))).size === 1 && ['#finance-glance-spend-chart', '#finance-glance-category-chart'].every((id, i) => tiles[i].contains($(id))); })()`));
    t.check('each category has its own emoji, sized to its slice', await t.eval(`(() => { const all = ['Housing', 'Transportation', 'Grocery', 'Personal', 'Household', 'Fee', 'Medical'].map(categoryEmoji); return new Set(all).size === 7 && all.slice(0, 3).join('') === '🏠🚗🍎' && categoryEmoji('Zzz') === '💵' && ringEmojiSize(200, 28) === 20 && ringEmojiSize(12, 28) < 12 && ringEmojiSize(5, 28) === 0; })()`));
    await t.shot('home');
    await t.click('#privacy-toggle'); await t.until(`$('#net-worth').textContent.includes('*')`);
    t.check('the Amounts switch hides every amount', await t.eval(`!/\\d/.test($('.finance-summary-card').innerText)`));
    await t.until(`${sheet('Setting')}.some((r) => r[0] === 'SHOW_AMOUNTS' && Number(r[1]) === 0)`); await t.open(''); await t.loaded(); await sleep(300);
    t.check('and they stay hidden on the next visit', await t.eval(`$('#net-worth').textContent.includes('*') && !$('#privacy-toggle').checked`));
    await t.click('#privacy-toggle'); await t.until(`/\\d/.test($('#net-worth').textContent)`);
    await t.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] }); await sleep(300); await t.shot('home-dark');
    await t.phone(); await sleep(400);
    t.check('fits a phone, nothing cut off', await t.eval(`document.documentElement.scrollWidth <= 390 && [...document.querySelectorAll('.ws-tile > span, .ws-month span, .ws-worth-value')].every((e) => e.scrollWidth <= e.clientWidth) && [...document.querySelectorAll('.ws-note')].every((e) => e.offsetHeight < 24)`));
    await t.shot('home-phone-dark');
    await t.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }); await sleep(300);
    await t.shot('home-phone');
    noErrors(t);
  },
  async display(t) {
    const tiles = `[...document.querySelectorAll('.icon-tile')].filter((e) => e.checkVisibility()).map((e) => e.dataset.route).join()`;
    const side = `[...document.querySelectorAll('#side-nav a:not(.side-nav-section)')].map((e) => e.dataset.route).join()`;
    const saved = `${sheet('Setting')}.filter((r) => r[0] === 'LEDGER_DISPLAY_JSON').map((r) => r[1])`;
    const row = (list, id) => `#display-${list} li[data-id="${id}"]`;
    const save = async () => { await t.eval(`($('#undo-toast-message').textContent = '', true)`); await t.click('#setting-save-btn'); await t.until(`$('#undo-toast-message').textContent === 'Saved' && !$('#setting-save-btn').dataset.busy`); };
    const page = async () => { await t.open('setting/'); await t.loaded(); await t.until(`shown('#display-home li')`); await sleep(300); };
    const main = 'chart,transaction,account,recurring,portfolio,watchlist,insight,car-service';
    await t.open(''); await t.loaded(); const own = await t.eval(tiles);
    t.check('the main card: Finance, with Car Service last', await t.eval(`(() => { const card = $('.icon-tiles').closest('.card'); return card.querySelector('h3').textContent === 'Finance' && [...card.querySelectorAll('.icon-tile')].map((e) => e.dataset.route).join(); })()`) === main);
    await page();
    t.check("the ends don't move past", await t.eval(`$('#display-home li:first-child button').disabled && $('#display-home li:last-child button:last-child').disabled`));
    await t.click(`${row('home', 'account')} button`); await t.click(`${row('home', 'recurring')} input`);
    await t.click(`${row('track', 'work-time')} button:last-child`); await t.click(`${row('track', 'travel')} input`);
    await t.shot('display'); await save();
    const next = 'chart,account,transaction,portfolio,watchlist,insight,car-service,settings,work-time,application,contact';
    t.check('saved in its own row, and the sidebar follows at once', await t.eval(`${saved}.length === 1 && ${side} === '${next}'`));
    await t.open(''); await t.loaded(); t.check('home follows it', await t.eval(tiles) === next.replace('settings,', '')); await t.shot('display-home');
    const cards = `[...document.querySelectorAll('#dashboard .card h3')].filter((e) => e.checkVisibility()).map((e) => e.textContent).join()`;
    const flip = async (...ids) => { await page(); for (const id of ids) await t.click(`${row('card', id)} input`); await save(); await t.open(''); await t.loaded(); await sleep(300); };
    t.check('every card shows', await t.eval(cards) === 'Summary,Finance,Track');
    await flip('track');
    t.check('the unticked card is gone', await t.eval(cards) === 'Summary,Finance');
    await t.shot('display-card');
    await flip('summary');
    t.check('all unticked: only the icons, right under the breadcrumb', await t.eval(`${cards} === 'Finance' && ${tiles}.endsWith('car-service') && $('.icon-tiles').getBoundingClientRect().top < 120`));
    await flip('summary', 'track');
    t.check('ticked again: all back', await t.eval(cards) === 'Summary,Finance,Track');
    // Icons a row: how many, and whether a name or an icon leaves its tile or the page.
    const iconRow = async (width) => {
      await t.cdp('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false }); await sleep(200);
      return t.eval(`(() => { const range = document.createRange(); const grids = [...document.querySelectorAll('.icon-tiles')]; const all = [...document.querySelectorAll('.icon-tile')].filter((e) => e.checkVisibility());
        const whole = all.every((e) => { range.selectNodeContents(e.querySelector('.page-tile-title')); const r = range.getBoundingClientRect(), b = e.getBoundingClientRect(); return r.width <= b.width + .5 && e.querySelector('.page-tile-icon').offsetWidth <= b.width + .5 && b.right <= document.documentElement.clientWidth; });
        return [...new Set(grids.map((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length))].join('/') + (whole ? '' : 'cut'); })()`);
    };
    await t.eval(`(applyDisplay(''), true)`);
    const auto = []; for (const width of [320, 393, 768, 1024, 1440]) auto.push(await iconRow(width));
    console.log('icons a row at 320, 393, 768, 1024, 1440:', auto.join());
    t.check('Auto fits more icons on a wider screen, in both cards', auto.every((n, i) => Number(n) >= (i ? Number(auto[i - 1]) : 4)) && Number(auto[4]) >= 9);
    await t.shot('icons-wide');
    await t.eval(`(applyDisplay('{"icons":6}'), true)`);
    const fixed = [await iconRow(1440), await iconRow(768), await iconRow(393), await iconRow(320)];
    t.check('a picked number holds where it fits', fixed[0] === '6' && fixed[1] === '6' && fixed.slice(2).every((n) => Number(n) >= 4) || console.log(fixed));
    t.check('a number not offered is Auto', await t.eval(`['50', '"x"'].every((v) => { applyDisplay('{"icons":' + v + '}'); return pickedIconRow() === null && !document.documentElement.style.getPropertyValue('--icon-row'); })`));
    await iconRow(1400); await page(); await t.set('#display-icons', '8'); await save();
    t.check('Setting saves the number', await t.eval(`JSON.parse(${saved}[0]).icons === 8 && $('#display-icons').value === '8'`)); await t.shot('icons-setting');
    await t.open(''); await t.loaded(); t.check('and home has it', await iconRow(1400) === '8');
    await page(); await t.set('#display-icons', ''); await save(); t.check('Auto again', await t.eval(`pickedIconRow() === null`));
    await t.open('recurring/'); await t.loaded(); t.check('a hidden page still opens by its address', await t.eval(`${CRUMB} === 'Ledger/Recurring'`));
    await t.open('setting/'); await t.loaded(); await t.until(`shown('#display-home li')`);
    t.check('the list comes back as saved', await t.eval(`[...$('#display-home').children].map((e) => e.dataset.id).slice(0, 3).join() === 'chart,account,transaction' && !$('${row('home', 'recurring')} input').checked`));
    await t.eval(change(`rows('Setting').push(['DISPLAY_JSON', '{"theme":"dark"}', ''])`));
    await page();
    await t.click(`${row('home', 'account')} button:last-child`); await t.click(`${row('home', 'recurring')} input`);
    await t.click(`${row('track', 'travel')} button:last-child`); await t.click(`${row('track', 'travel')} input`); await save();
    t.check("back to the app's order: a blank row, and Health's is untouched", await t.eval(`${saved}.join() === '' && ${sheet('Setting')}.some((r) => r[0] === 'DISPLAY_JSON' && r[1] === '{"theme":"dark"}')`));
    await t.open(''); await t.loaded(); t.check('and home is as it was', await t.eval(tiles) === own);
    t.check("a broken row, or a page it doesn't know, falls back", await t.eval(`(() => { applyDisplay('{oops'); const a = ${tiles}; applyDisplay(JSON.stringify({ home: { order: ['nope', 'chart'], hidden: ['nope'] }, track: 5 })); return a === '${own}' && ${tiles}.split(',').length === 12; })()`));
    await t.eval(`(signOut(), true)`); await sleep(300);
    t.check('sign-out forgets it', await t.eval(`!localStorage.ledger_display && ${tiles} === '${own}'`));
    await t.phone(); await sleep(300); await t.shot('home-phone');
    noErrors(t);
  },
  page1: (t) => showsEvery(t, share(0)),
  page2: (t) => showsEvery(t, share(1)),
  page3: (t) => showsEvery(t, share(2)),
  async move(t) {
    await t.open('chart/'); await t.loaded(); await sleep(300);
    t.check('a dotted line with no size yet draws nothing, without an error', await t.eval(`dottedFill('--ws-green')({ chart: { ctx: null, chartArea: { top: 0, bottom: 0 }, width: 0, height: 0, currentDevicePixelRatio: 1 } }) === 'transparent'`));
    t.check('the Account badge has its cents', await t.eval(`(() => { const kept = privacyMode; privacyMode = false; try { renderReconciliationStatus(-13.4); return accountBadgeParts.reconcile.text; } finally { privacyMode = kept; renderReconciliationStatus(0); } })()`) === 'A<T $13.40');
    t.check('1y is 13 months of net worth', await t.eval(`financeCharts['savings-trend-chart'].data.labels.length === 13`));
    await t.open('account/'); await t.loaded(); await sleep(300);
    t.check('Account has the allocation chart under its table', await t.eval(`financeCharts['account-allocation-chart'].data.labels.length === allAccounts.length && $('#accounts-table').getBoundingClientRect().bottom < $('#account-allocation-chart').getBoundingClientRect().top`));
    await t.shot('account');
    await t.open('chart/'); await t.loaded(); await sleep(300);
    await t.click('#side-nav a[data-route="transaction"]'); await sleep(500);
    t.check('the sidebar switches page in place', await t.eval(`location.pathname === '/transaction/' && ${CRUMB} === 'Ledger/Transaction'`));
    t.check('the breadcrumb is one colour', await t.eval(`new Set([...document.querySelectorAll('.page-crumb a:not(.page-crumb-icon), .page-crumb-current')].filter((e) => e.checkVisibility()).map((e) => getComputedStyle(e).color)).size === 1`));
    await t.click('#add-transaction-btn'); await t.until(`location.pathname === '/transaction/log/'`); await sleep(300);
    await t.eval(`($('#tx-payee').focus(), true)`);
    t.check('Payee suggests only the most used', await t.eval(`$('#tx-payee-options').options.length === 50`));
    const last = await t.eval(`autocompleteValues['tx-payee-options'].at(-1)`); await t.cdp('Input.insertText', { text: last.toLowerCase() });
    t.check('and any other once typed', await t.eval(`[...$('#tx-payee-options').options].some((o) => o.value === ${JSON.stringify(last)})`));
    await t.eval(`(history.back(), true)`); await t.until(`location.pathname === '/transaction/' && ${NO_FORM}`); t.check('Back closes the form', true);
    await t.eval(`(history.back(), true)`); await t.until(`location.pathname === '/chart/'`); t.check('Back again opens the page before', true);
    for (const [old, now] of [['finance/', '/'], ['market/', '/'], ['finance/transaction/', '/transaction/'], ['finance/market/', '/stock/'], ['track/', '/'], ['track/leetcode/', '/'], ['track/travel/', '/travel/'], ['market/watchlist/aapl/', '/watchlist/aapl/']]) {
      await t.cdp('Page.navigate', { url: SITE + old });
      t.check(`the old /${old} opens ${now}`, await t.until(`location.pathname === '${now}' && typeof dashboardDataLoaded !== 'undefined' && dashboardDataLoaded`).then(() => true, () => false));
    }
    await t.until(`shown('#watchlist-form') && $('#watchlist-symbol').value === 'AAPL'`); t.check('a row address opens its form', true);
    await t.cdp('Page.navigate', { url: `${SITE}nowhere/` });
    t.check('an unknown address says so', await sleep(1500).then(() => t.eval(`/isn't one of the app's pages/.test(document.body.innerText)`)));
  },
  async save(t) {
    const fill = async (values) => { for (const [id, value] of Object.entries(values)) await t.set(`#${id}`, value); };
    const has = (tab, js) => t.until(`${sheet(tab)}.some((r) => ${js})`, 8000).then(() => true, () => false);
    const add = async (path, form, values) => { await t.open(path); await t.loaded(); await t.until(`shown('#${form}')`); await fill(values); await t.eval(`($('#${form}').requestSubmit(), true)`); };
    await add('transaction/log/', 'tx-form', { 'tx-date': '2026-01-05', 'tx-account': 'Visa', 'tx-payee': 'New Shop', 'tx-category': 'Fee', 'tx-amount': '-12.5' });
    t.check('Transaction: Log', await has('Transaction', `r[2] === 'New Shop' && r[5] === -12.5`));
    await sleep(600); await t.open('transaction/2026-01-05-new-shop/'); await t.loaded(); await t.until(`shown('#tx-form') && $('#tx-payee').value === 'New Shop'`);
    await t.set('#tx-payee', 'Newer Shop'); await t.eval(`($('#tx-form').requestSubmit(), true)`);
    t.check('Transaction: edit', await has('Transaction', `r[2] === 'Newer Shop' && r[5] === -12.5`) && await t.eval(`!${sheet('Transaction')}.some((r) => r[2] === 'New Shop')`));
    await add('account/add/', 'account-form', { 'account-name': 'Piggy Bank', 'account-institution': 'Home', 'account-type': 'Cash', 'account-balance': '20' });
    t.check('Account: Add', await has('Account', `r[0] === 'Piggy Bank' && r[3] === 20`));
    await add('account/transfer/', 'transfer-form', { 'transfer-from': 'Checking', 'transfer-to': 'Piggy Bank', 'transfer-amount': '30' });
    t.check('Account: Transfer', await has('Account', `r[0] === 'Piggy Bank' && r[3] === 50`));
    await add('watchlist/add/', 'watchlist-form', { 'watchlist-symbol': 'MSFT', 'watchlist-name': 'Microsoft' });
    t.check('Watch List: Add', await has('Watchlist', `r[0] === 'MSFT'`));
    await add('contact/add/', 'contact-form', { 'contact-first': 'Zoe', 'contact-last': 'Zed' });
    t.check('Contact: Add', await has('Contact', `r[0] === 'Zoe' && r[2] === 'Zed'`));
    noErrors(t);
  },
  async copy(t) {
    await t.open('transaction/'); await t.loaded(); await sleep(400);
    // Google's answers wait until `answer`.
    const go = async () => {
      await t.eval(`(localStorage.__fake_hold = '1', true)`);
      await t.cdp('Page.navigate', { url: `${SITE}transaction/` }); await t.until('tabCopyShown === true'); await sleep(200);
    };
    const answer = async () => { await t.eval(`(localStorage.removeItem('__fake_hold'), true)`); await t.loaded(); };
    await go();
    t.check('drawn before Google answers', await t.eval(`!dashboardDataLoaded && document.querySelectorAll('.panel[data-route=transaction] tbody tr').length > 5`));
    await answer(); t.check('then checked: the same', await t.eval(`!tabCopyShown && __requests.filter((r) => /spreadsheets/.test(r)).length <= 3`));
    await t.eval(change(`rows('Transaction').splice(1, 0, ['2020-01-01', 'Visa', 'Inserted', 'Fee', '', -1])`));
    const count = await t.eval(`${sheet('Transaction')}.length`);
    await go(); await t.click('.panel[data-route=transaction] tbody .row-action-btn'); await answer(); await sleep(400);
    t.check('sheet changed elsewhere: a click on an old row opens nothing', await t.eval(NO_FORM));
    t.check('and the page shows the new rows, nothing written', await t.eval(`allTransactions.some((x) => x.payee === 'Inserted' && x.row === 2) && ${sheet('Transaction')}.length === ${count}`));
    await go(); await t.click('#add-transaction-btn'); await answer(); await sleep(500);
    t.check('Log opens once the sheet has answered', await t.eval(`location.pathname === '/transaction/log/'`));
    for (const [path, id] of [['', 'finance-glance-spend-chart'], ['chart/', 'savings-trend-chart']]) {
      await t.open(path); await t.loaded(); await sleep(400);
      await t.eval(change(`rows('Transaction').splice(1, 0, ['2020-01-02', 'Visa', 'Elsewhere', 'Fee', '', -1])`));
      await t.eval(`(localStorage.__fake_hold = '1', true)`);
      await t.cdp('Page.navigate', { url: SITE + path }); await t.until(`tabCopyShown === true && !!financeCharts['${id}']?.data?.labels?.length`);
      await t.eval(`(window.__drawn = financeCharts['${id}'], true)`); await answer();
      t.check(`net worth stays still on ${path || 'home'}`, await t.eval(`financeCharts['${id}'] === __drawn && __drawn.options.animation === false`));
    }
    noErrors(t);
  },
  async secret(t) {
    await t.open('chart/'); await t.loaded();
    await t.eval(change(`rows('Setting').push(['TWELVE_DATA_API_KEY', 'topsecret', ''], ['AI_JSON', '{"x":{"api_key":"alsosecret"}}', ''])`));
    for (const path of ['', 'account/', 'account/', 'chart/']) { await t.open(path); await t.loaded(); await sleep(300); }
    t.check('no API key in the copy', await t.eval(`!/topsecret|alsosecret/.test(JSON.stringify({ ...sessionStorage })) && Object.keys(sessionStorage).some((k) => k.startsWith('ledger_tab_copy_'))`));
    t.check('but they work once the sheet has answered', await t.eval(`currentSettings.TWELVE_DATA_API_KEY === 'topsecret'`));
    await t.eval(change(`b.sheets = b.sheets.filter((s) => s.title !== 'Watchlist')`));
    await t.open(''); await t.loaded(); t.check('a tab removed since is no error', await t.eval(`!$('#dashboard-error') && allWatchlist.length === 0`));
    await t.eval(`(signOut(), true)`); await sleep(400);
    t.check('sign-out clears it all', await t.eval(`![...Object.keys(sessionStorage), ...Object.keys(localStorage)].some((k) => /ledger_(tab_copy|first_reads|token|spreadsheet)/.test(k))`));
    noErrors(t);
  },
  async phone(t) {
    await t.phone(); const wide = [];
    for (const path of ['', 'chart/', 'transaction/', 'account/', 'insight/', 'work-time/', 'travel/', 'setting/']) {
      await t.open(path); await t.loaded(); await sleep(250);
      if (await t.eval(`document.documentElement.scrollWidth > innerWidth`)) wide.push(path);
    }
    t.check('no page is wider than a phone', !wide.length || console.log(wide));
    await t.open('chart/'); await t.loaded(); await t.shot('chart-phone');
    await t.click('.panel.page-active .page-action-close'); await t.until(`!location.pathname.includes('chart')`); t.check('❌ leaves the page', true);
  },
  // In a folder, as on GitHub Pages, on a server that can go away.
  async offline(t) {
    let down = false;
    const site = createServer((req, res) => {
      if (down || !req.url.startsWith('/ledger/')) { req.socket.destroy(); return; }
      req.url = req.url.slice('/ledger'.length);
      serveFile(req, res);
    });
    await new Promise((r) => { site.listen(0, 'localhost', r); });
    const root = `http://localhost:${site.address().port}/ledger/`;
    const ready = `document.readyState === 'complete' && typeof dashboardDataLoaded !== 'undefined' && dashboardDataLoaded && !('routing' in document.documentElement.dataset)`;
    const open = async (path) => { await t.eval(`(window.__left = true)`); await t.cdp('Page.navigate', { url: root + path }); await t.until(`!window.__left && ${ready}`, 20000); };
    const connect = async (on) => { down = !on; if (!on) site.closeAllConnections(); await t.cdp('Network.emulateNetworkConditions', { offline: !on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); };
    await open('watchlist/aapl/'); t.check('a row address works in a folder', await t.until(`shown('#watchlist-form')`).then(() => true, () => false));
    await open('');
    await t.eval(`($('#offline-switch').click(), true)`);
    await t.until(`localStorage.ledger_offline === '1' && !!localStorage.ledger_offline_files`, 20000);
    await open('transaction/'); await sleep(1500);
    await connect(false); await open('transaction/');
    t.check('without internet a page opens with its rows', await t.eval(`allTransactions.length > 1000 && usingOfflineCopy()`));
    await open('chart/'); t.check('and another', await t.eval(`${CRUMB} === 'Ledger/Chart' && financeCharts['savings-trend-chart'].data.labels.length === 13`));
    await open('transaction/log/'); await t.until(`shown('#tx-form')`);
    for (const [id, value] of Object.entries({ 'tx-date': '2026-02-02', 'tx-account': 'Visa', 'tx-payee': 'Offline Shop', 'tx-category': 'Fee', 'tx-amount': '-3' })) await t.set(`#${id}`, value);
    await t.eval(`($('#tx-form').requestSubmit(), true)`);
    await t.until(`/Offline Shop/.test(localStorage.ledger_offline_transactions ?? '')`); t.check('a transaction waits on the device', true);
    await open('transaction/'); await connect(true);
    t.check('and is sent once online', await t.until(`${sheet('Transaction')}.some((r) => r[2] === 'Offline Shop')`, 30000).then(() => true, () => false));
    site.closeAllConnections(); site.close();
  },
};

const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(GROUPS);
await Promise.all(names.map(async (name) => {
  try { await GROUPS[name](await tab(name)); } catch (e) { failed++; console.log(`  FAIL ${name}: ${e.message}`); }
}));
console.log(`${passed} passed, ${failed} failed`);
chrome.kill();
server.close();
await sleep(500);
try { rmSync(profile, { recursive: true, force: true }); } catch { /* Windows may still hold it */ }
process.exit(failed ? 1 : 0);
