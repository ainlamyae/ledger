// A signed-in user's sheet with made-up rows, for test/app.mjs: four years of transactions,
// and future months in Statement as its formulas give them. Put in once a browser.
(() => {
  if (localStorage.__sampled) return;
  localStorage.__sampled = '1';
  localStorage.ledger_token = JSON.stringify({ token: 'fake', expiresAt: Date.now() + 3e6 });
  localStorage.ledger_consented = '1';
  localStorage.ledger_spreadsheet_id = 'fake-id';
  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const cats = ['Housing', 'Transportation', 'Grocery', 'Personal', 'Household', 'Fee', 'Medical'];
  const now = new Date(); const start = new Date(now.getFullYear() - 4, now.getMonth(), 1);
  const tx = [['Date', 'Account', 'Payee', 'Category', 'Description', 'Amount']]; const st = [['Month', 'Income', 'Expenses', ...cats, 'Saved', 'Cumulative']];
  let cum = 0, n = 0;
  for (let m = new Date(start); m <= now; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const by = cats.map(() => 0); let inc = 0;
    for (let d = new Date(m); d.getMonth() === m.getMonth() && d <= now; d.setDate(d.getDate() + 1)) {
      if (d.getDate() === 1 || d.getDate() === 15) { tx.push([iso(d), 'Checking', 'Employer', 'Income', 'Pay', 2600]); inc += 2600; }
      for (let k = 0; k < 2; k++) { n++; const c = n * 7 % cats.length; const a = c === 0 ? 45 : 10 + (n * 37) % 80; tx.push([iso(d), n % 3 ? 'Visa' : 'Checking', 'Shop ' + (n % 60), cats[c], (n % 2 ? 'Alpha - ' : 'Beta - ') + n, -a]); by[c] += a; }
    }
    const ex = by.reduce((a, b) => a + b, 0); cum += inc - ex;
    st.push([iso(m).slice(0, 7), inc, ex, ...by, inc - ex, cum]);
  }
  for (let i = 1; i < 9; i++) st.push([iso(new Date(now.getFullYear(), now.getMonth() + i, 1)).slice(0, 7), 0, 0, ...cats.map(() => 0), 0, cum]);
  const S = (id, title, rows) => ({ id, title, rows });
  localStorage.__fake_sheet = JSON.stringify({ sheets: [
    S(1, 'Transaction', tx), S(2, 'Statement', st),
    S(3, 'Account', [['', '', 'Net', cum], ['Account', 'Institute', 'Type', 'Balance', 'Market Value', 'Payment Day'], ['Checking', 'Bank', 'Chequing', cum + 500, '', ''], ['Visa', 'Bank', 'Credit', -500, '', 5]]),
    S(4, 'Breakdown', [['Category', 'Type', 'a', 'b', 'c', 'd'], ...cats.flatMap((c) => [[c, 'Alpha', 1, 1, 1, 1], [c, 'Beta', 1, 1, 1, 1]])]),
    S(5, 'eTimeSheet', [['Company', 'Date', 'Day', 'Start', 'End', 'Break', 'Duration', 'Task'], ...Array.from({ length: 300 }, (_, i) => { const d = new Date(now.getTime() - i * 864e5); return ['Co', iso(d), 'Mon', '09:00', '17:00', 30, 7.5, 'Work']; })]),
    S(6, 'Contact', [Array(21).fill('h'), ...Array.from({ length: 150 }, (_, i) => ['First' + i, '', 'Last' + i])]), S(7, 'Setting', [['Key', 'Value', 'Notes'], ['TAX_RATE_PCT', '13', 'n']]),
    S(8, 'Travel', [Array(8).fill('h'), ['Canada', 'YYZ', 'Arrival', 'AC', '2024-01-01', '10:00']]), S(9, 'Application', [Array(8).fill('h')]),
    S(11, 'Watchlist', [['Symbol', 'Name', 'Exchange', 'Currency', 'Alerts', 'Notes'], ['AAPL', 'Apple', 'NASDAQ', 'USD', '', '']]), S(12, 'Trade', [Array(11).fill('h')]), S(13, 'Analysis', [Array(8).fill('h')]),
  ] });
})();
