// In every page's head, before the other scripts: asks Google for what this page read last
// time (noted by sheet.js), so the answers come while the scripts load. sheet.js takes
// each answer, or asks itself.
(function () {
  const slug = location.pathname.slice(new URL(document.querySelector('base')?.href ?? '.', location.href).pathname.length).split('/')[0].replace('index.html', '');
  const key = `ledger_first_reads_${slug}`;
  const answers = new Map(); // read (sheet.js, readKey) -> Promise of its answer, or null
  window.ledgerFirstReads = { key, answers };
  try {
    const { token, expiresAt } = JSON.parse(localStorage.getItem('ledger_token')) ?? {};
    const { sheet, reads } = JSON.parse(localStorage.getItem(key)) ?? {};
    if (!sheet || sheet !== localStorage.getItem('ledger_spreadsheet_id')) return;
    if (!(expiresAt - Date.now() > 60000) || localStorage.getItem('ledger_offline') === '1') return;

    const ask = (path) => fetch(`https://sheets.googleapis.com/v4/spreadsheets/${sheet}${path}`, {
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    }).then((res) => (res.ok ? res.json() : null), () => null);

    // One request for each way of reading cells, and one for the tab list.
    const batches = new Map();
    reads.forEach((read) => {
      const [range, params] = JSON.parse(read);
      if (!params) answers.set(read, ask('?fields=sheets.properties'));
      else batches.set(JSON.stringify(params), [...(batches.get(JSON.stringify(params)) ?? []), { read, range }]);
    });
    batches.forEach((items, params) => {
      const query = new URLSearchParams(JSON.parse(params));
      items.forEach(({ range }) => query.append('ranges', range));
      const batch = ask(`/values:batchGet?${query}`);
      items.forEach(({ read }, i) => answers.set(read, batch.then((body) => (body ? body.valueRanges?.[i] ?? null : null))));
    });
  } catch { /* nothing noted, or storage is blocked: sheet.js asks as usual */ }
}());
