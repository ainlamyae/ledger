// Stands in for Google in test/app.mjs: sign-in, Drive and Sheets, with the
// spreadsheet kept in localStorage. Injected before the page's own scripts.
(() => {
  const KEY = '__fake_sheet';
  const load = () => JSON.parse(localStorage.getItem(KEY) || 'null');
  const save = (book) => localStorage.setItem(KEY, JSON.stringify(book));
  const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  window.__requests = [];
  // Offline, Google's script doesn't load and no request is answered.
  if (navigator.onLine) window.google = { accounts: { oauth2: {
    initTokenClient: ({ callback }) => ({ requestAccessToken: () => setTimeout(() => callback({ access_token: 'fake', expires_in: 3600 }), 10) }),
    revoke: () => {},
  } } };

  const colIndex = (letters) => [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
  const colName = (i) => (i >= 26 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
  function parse(range) {
    const m = /^'?(.*?)'?!([A-Z]+)(\d*)(?::([A-Z]+)(\d*))?$/.exec(range);
    return { tab: m[1], c0: colIndex(m[2]), r0: Number(m[3] || 1) - 1, c1: colIndex(m[4] || m[2]), r1: m[4] ? Number(m[5] || 1e6) - 1 : Number(m[3] || 1) - 1 };
  }
  const tabOf = (book, title) => book.sheets.find((s) => s.title === title);
  function read(book, range) {
    const p = parse(range);
    const tab = tabOf(book, p.tab);
    if (!tab) return null;
    const rows = tab.rows.slice(p.r0, p.r1 + 1).map((row) => {
      const cells = (row || []).slice(p.c0, p.c1 + 1).map((v) => v ?? '');
      while (cells.length && cells.at(-1) === '') cells.pop();
      return cells;
    });
    while (rows.length && !rows.at(-1).length) rows.pop();
    const out = { range: `'${p.tab}'!${colName(p.c0)}${p.r0 + 1}:${colName(p.c1)}${Math.max(p.r0 + 1, tab.rows.length)}` };
    if (rows.length) out.values = rows;
    return out;
  }
  const typed = (v, mode) => {
    if (mode === 'RAW' || typeof v !== 'string') return v;
    if (v.startsWith("'")) return v.slice(1);
    return v.trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : v;
  };
  function write(book, range, values, mode) {
    const p = parse(range);
    const tab = tabOf(book, p.tab);
    values.forEach((row, i) => {
      const at = (tab.rows[p.r0 + i] ||= []);
      row.forEach((v, j) => { if (v !== null && v !== undefined) at[p.c0 + j] = typed(v, mode); });
    });
    for (let i = 0; i < tab.rows.length; i++) tab.rows[i] ||= [];
    return p;
  }

  function sheets(url, init) {
    const method = init.method || 'GET';
    const body = init.body ? JSON.parse(init.body) : null;
    const path = decodeURIComponent(url.pathname.replace(/^\/v4\/spreadsheets/, ''));
    if (path === '' && method === 'POST') {
      const cell = (c) => c.userEnteredValue?.numberValue ?? c.userEnteredValue?.stringValue ?? '';
      save({ sheets: body.sheets.map((s, i) => ({ id: i + 1, title: s.properties.title, rows: (s.data?.[0]?.rowData || []).map((r) => r.values.map(cell)) })) });
      return reply({ spreadsheetId: 'fake-id' });
    }
    const book = load();
    const rest = path.replace(/^\/fake-id/, '');
    const mode = url.searchParams.get('valueInputOption');
    if (rest === '' && method === 'GET') {
      return reply({ sheets: book.sheets.map((s, i) => ({ properties: { sheetId: s.id, title: s.title, index: i, gridProperties: { rowCount: 1000, columnCount: 26 } } })) });
    }
    if (rest === '/values:batchGet') {
      const valueRanges = url.searchParams.getAll('ranges').map((r) => read(book, r));
      return valueRanges.includes(null) ? reply({ error: { message: 'Unable to parse range' } }, 400) : reply({ valueRanges });
    }
    if (rest === '/values:batchUpdate') {
      body.data.forEach((d) => write(book, d.range, d.values, body.valueInputOption));
      save(book);
      return reply({});
    }
    if (rest === ':batchUpdate') {
      const replies = body.requests.map((r) => {
        if (r.deleteDimension) {
          const { sheetId, startIndex, endIndex } = r.deleteDimension.range;
          book.sheets.find((s) => s.id === sheetId).rows.splice(startIndex, endIndex - startIndex);
        }
        if (r.addSheet) {
          const id = Math.max(...book.sheets.map((s) => s.id)) + 1;
          book.sheets.push({ id, title: r.addSheet.properties.title, rows: [] });
          return { addSheet: { properties: { sheetId: id } } };
        }
        return {};
      });
      save(book);
      return reply({ replies });
    }
    if (rest.endsWith(':append')) {
      const p = write(book, rest.slice(8, -7), body.values, mode);
      save(book);
      return reply({ updates: { updatedRange: `'${p.tab}'!${colName(p.c0)}${p.r0 + 1}:${colName(p.c1)}${p.r0 + body.values.length}` } });
    }
    if (rest.startsWith('/values/')) {
      if (method === 'PUT') { write(book, rest.slice(8), body.values, mode); save(book); return reply({}); }
      const out = read(book, rest.slice(8));
      return out ? reply(out) : reply({ error: { message: 'Unable to parse range' } }, 400);
    }
    return reply({ error: { message: `fake: ${method} ${path}` } }, 501);
  }

  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, document.baseURI);
    if (!url.hostname.endsWith('googleapis.com')) return realFetch(input, init);
    window.__requests.push(`${init.method || 'GET'} ${url.pathname}`);
    if (!navigator.onLine) throw new TypeError('Failed to fetch');
    if (url.hostname === 'sheets.googleapis.com') {
      const answer = sheets(url, init);
      // A slow Google: reads wait until the test lets them go.
      while (!init.method && localStorage.getItem('__fake_hold')) await new Promise((r) => setTimeout(r, 40));
      // A write that arrives while its answer is lost.
      if (window.__loseWriteAnswer && init.method === 'POST') {
        window.__loseWriteAnswer = false;
        throw new TypeError('Failed to fetch');
      }
      return answer;
    }
    if (url.pathname.endsWith('/userinfo')) return reply({ name: 'Test User', email: 'test@example.com' });
    return reply({ name: 'Ledger' });
  };
})();
