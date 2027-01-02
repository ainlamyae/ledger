// Finance Chart page. Cumulative Net Worth is Statement's, a point a month (loadReport, app.js);
// every other figure comes from the Transaction tab, parsed once in buildFinanceChartData.
// One renderer per chart.

// ---------------------------------------------------------------------------
// Periods and steps
// ---------------------------------------------------------------------------

// The four complete periods (all before this month). `months` turns a total into a
// monthly average (Lifelong: the months it covers); `alpha` shades its bar;
// `slug` names its donut canvases. Insight reads these too.
const FINANCE_PERIODS = [
  { key: 'lastMonth', label: 'Last Month', months: 1, alpha: 1, slug: 'lastmonth' },
  { key: 'lastQuarter', label: 'Last Quarter', months: 3, alpha: 0.7, slug: 'quarter' },
  { key: 'lastYear', label: 'Last Year', months: 12, alpha: 0.45, slug: 'year' },
  { key: 'lifelong', label: 'Lifelong', months: null, alpha: 0.25, slug: 'lifelong' },
];

// A period total as a monthly average.
function spendingMonthlyAverage(totals, period, lifelongMonths) {
  return totals[period.key] / (period.months || lifelongMonths || 1);
}

// The Range row: how far back, and the step the trend bars sum by.
const FINANCE_TREND_RANGES = [
  { slug: '3m', label: '3m', months: 3, step: 'week' },
  { slug: '6m', label: '6m', months: 6, step: 'week' },
  { slug: '1y', label: '1y', months: 12, step: 'month' },
  { slug: '5y', label: '5y', months: 60, step: 'quarter' },
  { slug: 'all', label: 'All', step: 'quarter' },
];
let financeTrendRangeSlug = '1y';

// start: the step holding a date (weeks start Monday); next: the one after.
const FINANCE_TREND_STEPS = {
  week: {
    start: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)),
    next: (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7),
  },
  month: {
    start: (d) => new Date(d.getFullYear(), d.getMonth(), 1),
    next: (d) => new Date(d.getFullYear(), d.getMonth() + 1, 1),
  },
  quarter: {
    start: (d) => new Date(d.getFullYear(), d.getMonth() - (d.getMonth() % 3), 1),
    next: (d) => new Date(d.getFullYear(), d.getMonth() + 3, 1),
  },
};

// The picked range's step and its first step start (All: the first transaction's).
function financeTrendWindow(firstDate) {
  const range = FINANCE_TREND_RANGES.find((r) => r.slug === financeTrendRangeSlug);
  const step = FINANCE_TREND_STEPS[range.step];
  const now = new Date();
  const from = range.months
    ? new Date(now.getFullYear(), now.getMonth() - range.months, now.getDate())
    : dateFromIso(firstDate);
  return { step, start: step.start(from) };
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const toCents = (value) => Math.round(value * 100) / 100;
const monthStartIso = (back) => {
  const now = new Date();
  return isoFromDate(new Date(now.getFullYear(), now.getMonth() - back, 1));
};

// Transaction rows (A:F) with a real date, oldest first. Amount: + income, − spend.
function parseChartTransactions(rows) {
  return rows
    .map((row) => ({
      date: cellText(row[0]).slice(0, 10),
      category: cellText(row[3]).trim(),
      description: cellText(row[4]),
      amount: Number(row[5]) || 0,
    }))
    .filter((t) => /^\d{4}-\d{2}-\d{2}$/.test(t.date))
    .sort((a, b) => a.date.localeCompare(b.date));
}

// Each logged day's income (every positive amount) and net spend per category.
function spendByDay(transactions) {
  const byDay = new Map();
  transactions.forEach((t) => {
    if (!byDay.has(t.date)) byDay.set(t.date, { date: t.date, income: 0, spend: {} });
    const day = byDay.get(t.date);
    if (t.amount > 0) day.income += t.amount;
    day.spend[t.category] = (day.spend[t.category] || 0) - t.amount;
  });
  return [...byDay.values()];
}

// The Breakdown Type a Description starts with (whole word, any case); '' if none.
// `typeNames` is longest first, so "Kitchen Tools" wins over "Kitchen".
function transactionType(description, typeNames) {
  const text = description.trim().toLowerCase();
  return typeNames.find((name) => {
    const lower = name.toLowerCase();
    return text.startsWith(lower) && !/[a-z0-9]/.test(text.charAt(lower.length));
  }) || '';
}

// Breakdown's A:B rows as category -> its Type names, longest first.
function typeNamesByCategory(typeNameRows) {
  const names = new Map();
  typeNameRows.forEach((row) => {
    const category = cellText(row[0]).trim();
    const type = cellText(row[1]).trim();
    if (!category || !type) return;
    if (!names.has(category)) names.set(category, []);
    names.get(category).push(type);
  });
  names.forEach((list) => list.sort((a, b) => b.length - a.length));
  return names;
}

// Spend (positive) per category and per Type over the four complete periods:
// { category: { total: {lastMonth, …}, types: [{ name, lastMonth, … }] } }.
function spendByPeriod(transactions, typeNames) {
  const thisMonth = monthStartIso(0);
  const starts = FINANCE_PERIODS.map((p) => [p.key, p.months ? monthStartIso(p.months) : '']);
  const blank = () => Object.fromEntries(FINANCE_PERIODS.map((p) => [p.key, 0]));
  const add = (totals, t) => starts.forEach(([key, start]) => { if (t.date >= start) totals[key] -= t.amount; });
  const cents = (totals) => Object.fromEntries(Object.entries(totals).map(([k, v]) => [k, toCents(v)]));

  const byCategory = new Map();
  transactions.forEach((t) => {
    if (!t.category || t.date >= thisMonth) return;
    if (!byCategory.has(t.category)) byCategory.set(t.category, { total: blank(), types: new Map() });
    const entry = byCategory.get(t.category);
    add(entry.total, t);
    const type = transactionType(t.description, typeNames.get(t.category) || []);
    if (!type) return;
    if (!entry.types.has(type)) entry.types.set(type, blank());
    add(entry.types.get(type), t);
  });

  const result = {};
  byCategory.forEach((entry, category) => {
    result[category] = {
      total: cents(entry.total),
      // A Type with no lifelong spend would only clutter the donuts.
      types: [...entry.types].map(([name, totals]) => ({ name, ...cents(totals) })).filter((t) => t.lifelong),
    };
  });
  return result;
}

// Complete months from the first transaction's to last month: Lifelong's divisor.
function lifelongMonthCount(transactions) {
  const first = transactions.find((t) => t.date < monthStartIso(0));
  if (!first) return 0;
  const [y, m] = first.date.split('-').map(Number);
  const now = new Date();
  return (now.getFullYear() - y) * 12 + now.getMonth() + 1 - m;
}

// What `month` had spent by the end of each of its first `last` days, from 0.
function spentByDay(transactions, month, last) {
  const byDay = Array(last + 1).fill(0);
  transactions.forEach((t) => { if (t.amount < 0 && t.date.startsWith(month)) byDay[Number(t.date.slice(8))] -= t.amount; });
  let sum = 0;
  return byDay.map((v) => toCents(sum += v));
}

// The latest month with transactions: what was spent by the end of each day so far, the
// whole month before it, and how many days the longer has. null without transactions.
function monthSpendByDay(transactions, today = isoFromDate(new Date())) {
  const latest = transactions.at(-1)?.date;
  if (!latest) return null;
  const month = latest.slice(0, 7);
  const first = dateFromIso(`${month}-01`);
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const before = isoFromDate(new Date(first.getFullYear(), first.getMonth(), 0));
  const beforeLength = Number(before.slice(8));
  const thisMonth = month === today.slice(0, 7);
  // A row dated ahead of today still counts.
  const last = thisMonth ? Math.max(Number(today.slice(8)), Number(latest.slice(8))) : length;

  const monthAfter = isoFromDate(new Date(first.getFullYear(), first.getMonth() + 1, 1)).slice(0, 7);
  return {
    month,
    length: Math.max(length, beforeLength),
    when: thisMonth ? 'this month' : monthAfter === today.slice(0, 7) ? 'last month' : `in ${month}`,
    spent: spentByDay(transactions, month, last),
    spentBefore: spentByDay(transactions, before.slice(0, 7), beforeLength),
  };
}

// Everything the Chart page (and Insight) draws. `categoryNames` are the spending
// categories, ranked here by lifelong spend and given hues spread round the wheel.
function buildFinanceChartData(transactionRows, typeNameRows, categoryNames) {
  const transactions = parseChartTransactions(transactionRows);
  const typeBreakdown = spendByPeriod(transactions, typeNamesByCategory(typeNameRows));
  const lifelongOf = (name) => Math.abs(typeBreakdown[name]?.total.lifelong || 0);

  const categories = [...categoryNames]
    .sort((a, b) => lifelongOf(b) - lifelongOf(a))
    .map((name, i, all) => ({ name, color: seriesColor(Math.round((i * 360) / all.length)) }));

  // Positive period totals per category, in rank order.
  const categoryComparison = categories.map((c) => ({
    ...c,
    ...Object.fromEntries(FINANCE_PERIODS.map((p) => [p.key, Math.abs(typeBreakdown[c.name]?.total[p.key] || 0)])),
  }));

  return {
    // What the account balances should add up to.
    transactionTotal: toCents(transactions.reduce((sum, t) => sum + t.amount, 0)),
    trend: { categories, days: spendByDay(transactions) },
    monthSpend: monthSpendByDay(transactions),
    categoryComparison,
    typeBreakdown,
    lifelongMonths: lifelongMonthCount(transactions),
  };
}

// ---------------------------------------------------------------------------
// Shared drawing
// ---------------------------------------------------------------------------

// Every chart on the page by canvas id, so a redraw replaces the old one.
const financeCharts = {};

function drawFinanceChart(canvasId, config) {
  financeCharts[canvasId] = upsertChart(financeCharts[canvasId], document.getElementById(canvasId), config);
  return financeCharts[canvasId];
}

function clearFinanceChart(canvasId) {
  financeCharts[canvasId]?.destroy();
  delete financeCharts[canvasId];
}

// "Name: $1,234.00 (12.3%)" of `total`; the percentage masks with the amounts.
function financeShareLabel(name, value, total) {
  const pct = total ? ((value / total) * 100).toFixed(1) : '0.0';
  return `${name}: ${formatCurrency(value)} (${privacyMode ? maskDigits(pct) : pct}%)`;
}

// Legend-less doughnut options whose hover reads each slice as a share of `total`.
function financeDonutOptions(total, nameOf = (item) => item.label) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { title: () => '', label: (item) => financeShareLabel(nameOf(item), item.raw, total) } },
    },
  };
}

// Rounded slices, parted by a see-through gap.
const DONUT_SLICE = { borderWidth: 0, borderRadius: 4, spacing: 2 };
// Rings inside one another: the card's colour parts them too.
const RING_GAP = { borderWidth: 2, borderColor: () => chartColor('--color-surface'), spacing: 0 };

function drawFinanceDonut(canvasId, labels, values, colors, options = {}, plugins = []) {
  const total = values.reduce((sum, v) => sum + v, 0);
  drawFinanceChart(canvasId, {
    type: 'doughnut',
    data: { labels, datasets: [{ data: values, backgroundColor: colors, ...DONUT_SLICE }] },
    options: { ...financeDonutOptions(total), cutout: '74%', ...options },
    plugins,
  });
}

// Chart page look: no grid or axis lines, a few flat labels.
const PLAIN_AXIS = { grid: { display: false }, border: { display: false } };
const plainMoneyAxis = () => ({ ...PLAIN_AXIS, afterFit: fixTrendYAxisWidth, ticks: { callback: formatCurrency, maxTicksLimit: 4 } });

// As many flat dates as the axis has room for, 2 to 4.
const dateLabelCount = (axis) => Math.max(2, Math.min(4, Math.floor(axis.width / 90)));

function plainDateAxis(scale, count) {
  return {
    ...scale,
    ...PLAIN_AXIS,
    afterBuildTicks: (axis) => { axis.ticks = evenlySpacedIndices(count, dateLabelCount(axis)).map((value) => ({ value })); },
    ticks: { ...scale.ticks, minRotation: 0, maxRotation: 0, align: 'inner' },
  };
}

// The running total over fading dots: green when the range gained, red when it lost.
function netWorthLineDataset(points) {
  const color = points.at(-1).cumulative < points[0].cumulative ? '--ws-red' : '--ws-green';
  return {
    label: 'Cumulative Net Worth',
    data: points.map((p) => p.cumulative),
    borderColor: chartColor(color),
    borderWidth: 2,
    backgroundColor: dottedFill(color),
    fill: 'start',
    tension: 0.3,
    cubicInterpolationMode: 'monotone',
    pointRadius: 0,
  };
}

// Drawn still, and left alone when a load brings the same months, so it never moves on a refresh.
const netWorthDrawn = {}; // canvas id -> what it shows

function drawNetWorthChart(canvasId, months, scales) {
  const shows = JSON.stringify([months, systemDark.matches, privacyMode]);
  if (financeCharts[canvasId] && netWorthDrawn[canvasId] === shows) return;
  netWorthDrawn[canvasId] = shows;
  drawFinanceChart(canvasId, {
    type: 'line',
    data: { labels: months.map((m) => m.label), datasets: [netWorthLineDataset(months)] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: { display: false }, tooltip: netWorthTooltip },
      scales,
    },
  });
}

const netWorthTooltip = { callbacks: { label: (item) => `${item.dataset.label}: ${formatCurrency(item.raw)}` } };

// Hover title: the date, as on the x axis.
const datedTooltipTitle = (items) => (items.length ? formatIsoDateShort(items[0].label) : '');

// ---------------------------------------------------------------------------
// Trend charts (Range row)
// ---------------------------------------------------------------------------

// Draws the range buttons and the two charts they window.
function renderFinanceTrendCharts(report) {
  renderRangeButtons('finance-trend-range', FINANCE_TREND_RANGES, financeTrendRangeSlug, (slug) => {
    financeTrendRangeSlug = slug;
    renderFinanceTrendCharts(report);
  });
  renderSavingsTrendChart(report.netWorthMonths);
  renderExpenseBreakdownTrendChart(report.trend);
}

// Cumulative Net Worth: a point per Statement row, named by its Month cell.
function renderSavingsTrendChart(allMonths) {
  const canvasId = 'savings-trend-chart';
  if (allMonths.length === 0) return clearFinanceChart(canvasId);

  // The range's months, and the one they start from.
  const range = FINANCE_TREND_RANGES.find((r) => r.slug === financeTrendRangeSlug);
  const months = range.months ? allMonths.slice(-(range.months + 1)) : allMonths;

  drawNetWorthChart(canvasId, months, {
    x: plainDateAxis(monthCategoryXScale(months.map((m) => m.label)), months.length),
    y: { ...plainMoneyAxis(), beginAtZero: false },
  });
}

// The range's steps through today, each summing its days' income and spend.
function expenseTrendSteps({ categories, days }) {
  const { step, start } = financeTrendWindow(days[0].date);
  const lastStep = step.start(new Date());
  const steps = [];
  let i = 0;
  for (let d = start; d <= lastStep; d = step.next(d)) {
    const from = isoFromDate(d);
    const to = isoFromDate(step.next(d));
    let income = 0;
    const spend = {};
    while (i < days.length && days[i].date < from) i += 1;
    for (; i < days.length && days[i].date < to; i += 1) {
      income += days[i].income;
      Object.entries(days[i].spend).forEach(([name, v]) => { spend[name] = (spend[name] || 0) + v; });
    }
    steps.push({
      date: isoFromDate(d),
      income: toCents(income),
      // A refund-heavy step nets below zero, which a stacked bar can't draw.
      spend: categories.map((c) => Math.max(0, toCents(spend[c.name] || 0))),
    });
  }
  return steps;
}

// Stacked spend per step with that step's income as a line across it, so
// "where did it go" and "was it more than came in" read off one chart.
function renderExpenseBreakdownTrendChart(trend) {
  const canvasId = 'expense-breakdown-trend-chart';
  if (trend.days.length === 0 || trend.categories.length === 0) return clearFinanceChart(canvasId);

  const steps = expenseTrendSteps(trend);
  const dates = steps.map((s) => s.date);
  // Same order as the datasets, so a legend index is its dataset index.
  const legendItems = [{ name: 'Income', color: desiredMarkColor() }, ...trend.categories];

  // No y max: Chart.js fits the tallest step, and re-fits when a series is hidden.
  const chart = drawFinanceChart(canvasId, {
    type: 'bar',
    data: {
      labels: dates,
      datasets: [
        {
          type: 'line',
          label: 'Income',
          data: steps.map((s) => s.income),
          borderColor: desiredMarkColor(),
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 4,
          fill: false,
          // One flat figure per step, changing on the boundary between bars.
          stepped: 'middle',
          // Its own stack and drawn last: a line across the bars, not a storey on them.
          stack: 'income',
          order: 0,
        },
        ...trend.categories.map((c, ci) => ({
          label: c.name,
          data: steps.map((s) => s.spend[ci]),
          backgroundColor: c.color,
          borderRadius: 6,
          maxBarThickness: 36,
          order: 1,
        })),
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { title: datedTooltipTitle } } },
      scales: {
        // offset: the first and last bars whole.
        x: { ...plainDateAxis(datedCategoryXScale(dates), dates.length), offset: true, stacked: true },
        y: { ...plainMoneyAxis(), stacked: true, beginAtZero: true },
      },
    },
  });

  // Chart.js' own hiding is enough: the x axis is time, so nothing else moves.
  const drawLegend = () => renderCategoryLegend('expense-breakdown-trend-legend', legendItems, {
    isHidden: (_, i) => !chart.isDatasetVisible(i),
    onToggle: (_, i) => {
      chart.setDatasetVisibility(i, !chart.isDatasetVisible(i));
      chart.update();
      drawLegend();
    },
  });
  drawLegend();
}

// A line's fill as rows of dots that fade out downwards.
function dottedFill(color) {
  return ({ chart }) => {
    const { ctx, chartArea, width, height } = chart;
    // No pattern can be made while the chart has no size.
    if (!chartArea || width < 1 || height < 1) return 'transparent';
    const scale = chart.currentDevicePixelRatio;
    const dots = Object.assign(document.createElement('canvas'), { width: width * scale, height: height * scale });
    const draw = dots.getContext('2d');
    draw.scale(scale, scale);
    draw.fillStyle = chartColor(color);
    for (let y = chartArea.top; y < chartArea.bottom; y += 4) {
      draw.globalAlpha = 0.55 * (1 - (y - chartArea.top) / (chartArea.bottom - chartArea.top));
      for (let x = 1; x < width; x += 4) draw.fillRect(x, y, 1.6, 1.6);
    }
    const fill = ctx.createPattern(dots, 'no-repeat');
    fill.setTransform(new DOMMatrix().scale(1 / scale));
    return fill;
  };
}

// The Summary card's line: the month's spending day by day, over the month before's in gray.
// No axes or grid. Drawn still, and only when something changed.
function renderFinanceGlance({ monthSpend, trend }) {
  renderMonthCategories(monthSpend, trend);
  const canvasId = 'finance-glance-spend-chart';
  if (!monthSpend) return clearFinanceChart(canvasId);
  const shows = JSON.stringify([monthSpend, systemDark.matches, privacyMode]);
  if (financeCharts[canvasId] && netWorthDrawn[canvasId] === shows) return;
  netWorthDrawn[canvasId] = shows;

  // The longer month is the width, so the line grows across it to a dot at its last day.
  const { month, length, spent, spentBefore } = monthSpend;
  const line = { borderWidth: 2, fill: 'start', tension: 0.3, cubicInterpolationMode: 'monotone', pointRadius: 0 };
  const blue = chartColor('--ws-blue');
  drawFinanceChart(canvasId, {
    type: 'line',
    data: {
      labels: Array.from({ length: length + 1 }, (_, day) => `${month}-${String(day || 1).padStart(2, '0')}`),
      datasets: [
        { ...line, data: spent, borderColor: blue, backgroundColor: dottedFill('--ws-blue'), pointRadius: spent.map((_, day) => (day === spent.length - 1 ? 4 : 0)), pointBackgroundColor: blue, pointBorderWidth: 0 },
        ...(spentBefore.at(-1) > 0 ? [{ ...line, label: 'Previous month', data: spentBefore, borderColor: chartColor('--ws-muted', 0.45), backgroundColor: chartColor('--ws-muted', 0.12) }] : []),
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      layout: { padding: { top: 5 } },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { title: () => '', label: (item) => `${item.datasetIndex ? item.dataset.label : item.label}: ${formatCurrency(item.raw)}` } },
      },
      scales: {
        x: { display: false, grid: { display: false } },
        y: { display: false, grid: { display: false }, beginAtZero: true },
      },
    },
  });
}

// By the first word found in the category's name.
const CATEGORY_EMOJIS = [
  [/hous(e$|ing)|home|rent|mortgage/i, '🏠'],
  [/transport|car|gas|fuel|transit/i, '🚗'],
  [/grocer|food/i, '🍎'],
  [/restaurant|dining|eat/i, '🍽️'],
  [/household|furniture/i, '🛋️'],
  [/medic|health|dental|pharmac/i, '💊'],
  [/fee|bank|interest|tax/i, '🏦'],
  [/personal/i, '👤'],
  [/cloth|shop/i, '🛍️'],
  [/entertain|fun|movie/i, '🎬'],
  [/subscri|phone|internet/i, '📱'],
  [/utilit|electric|hydro/i, '💡'],
  [/educat|school|tuition|book/i, '📚'],
  [/travel|vacation|flight/i, '✈️'],
  [/gift|donat|charity/i, '🎁'],
  [/insur/i, '🛡️'],
  [/child|baby|kid/i, '🧸'],
  [/pet/i, '🐾'],
  [/sport|gym|fitness/i, '🏋️'],
];
const categoryEmoji = (name) => CATEGORY_EMOJIS.find(([word]) => word.test(name))?.[1] ?? '💵';

// Each slice's emoji on its colour: smaller on a thin slice, none where it couldn't be read.
const ringEmojiSize = (slice, band) => {
  const size = Math.min(20, band * 0.75, slice * 0.85);
  return size < 8 ? 0 : size;
};
const ringEmojis = {
  id: 'ringEmojis',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    chart.getDatasetMeta(0).data.forEach((arc, i) => {
      const { x, y, startAngle, endAngle, innerRadius, outerRadius } = arc;
      const radius = (innerRadius + outerRadius) / 2;
      const size = ringEmojiSize((endAngle - startAngle) * radius, outerRadius - innerRadius);
      if (!size) return;
      const angle = (startAngle + endAngle) / 2;
      ctx.font = `${size}px sans-serif`;
      ctx.fillText(categoryEmoji(chart.data.labels[i]), x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    });
    ctx.restore();
  },
};

// The same month's spending by category, in the Chart page's colours.
function renderMonthCategories(monthSpend, { categories, days }) {
  const canvasId = 'finance-glance-category-chart';
  const inMonth = monthSpend ? days.filter((d) => d.date.startsWith(monthSpend.month)) : [];
  const spent = categories
    .map((c) => ({ ...c, value: toCents(inMonth.reduce((sum, d) => sum + (d.spend[c.name] || 0), 0)) }))
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value);
  if (!spent.length) return clearFinanceChart(canvasId);
  const shows = JSON.stringify([spent, systemDark.matches, privacyMode]);
  if (financeCharts[canvasId] && netWorthDrawn[canvasId] === shows) return;
  netWorthDrawn[canvasId] = shows;
  drawFinanceDonut(canvasId, spent.map((c) => c.name), spent.map((c) => c.value), spent.map((c) => c.color), { animation: false, cutout: '62%', layout: { padding: 4 } }, [ringEmojis]);
}

// ---------------------------------------------------------------------------
// Period charts
// ---------------------------------------------------------------------------

// Kept for the page's life, so a choice survives each re-render and refresh.
const hiddenSpendingCategories = legendHiddenNames('spending-trend-legend');

// Average Monthly Spending by Category: four period bars per category.
function renderSpendingTrendChart(categories, lifelongMonths) {
  const canvasId = 'spending-trend-chart';
  // Drawn first, so the last category switched off can come back.
  renderToggleLegend('spending-trend-legend', categories, () => renderSpendingTrendChart(categories, lifelongMonths));

  // Filtered, not hidden: categories are the x axis, so hiding would leave a gap.
  const shown = categories.filter((c) => !hiddenSpendingCategories.has(c.name));
  if (shown.length === 0) return clearFinanceChart(canvasId);

  drawFinanceChart(canvasId, {
    type: 'bar',
    data: {
      labels: shown.map((c) => c.name),
      datasets: FINANCE_PERIODS.map((p) => ({
        label: p.label,
        data: shown.map((c) => spendingMonthlyAverage(c, p, lifelongMonths)),
        // Categories are named under their bars, so the shade is the period's.
        backgroundColor: chartColor('--ws-blue', p.alpha),
        borderRadius: 6,
        maxBarThickness: 28,
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        // All four period bars stay; no toggle-on-click.
        legend: { onClick: () => {} },
        tooltip: { callbacks: { label: (item) => `${item.dataset.label}: ${formatCurrency(item.raw)}` } },
      },
      scales: {
        // Every category named, tilting if it must.
        x: { ...PLAIN_AXIS, ticks: { autoSkip: false } },
        y: { ...PLAIN_AXIS, beginAtZero: true, ticks: { callback: formatCurrency, maxTicksLimit: 4 } },
      },
    },
  });
}

// Spending Breakdown by Category: one donut per period.
function renderSpendingBreakdownCharts(categories) {
  FINANCE_PERIODS.forEach((p) => {
    const canvasId = `spending-breakdown-${p.slug}-chart`;
    if (categories.length === 0) return clearFinanceChart(canvasId);
    drawFinanceDonut(canvasId, categories.map((c) => c.name), categories.map((c) => c[p.key]), categories.map((c) => c.color));
  });
}

const typeBreakdownSlug = (category) => category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const typeBreakdownCanvasId = (slug, period) => `type-breakdown-${slug}-${period.slug}-chart`;

// One "<Category> by Type" card: heading, a donut per period, and a legend.
function buildTypeBreakdownSection(category, slug) {
  const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  };

  const section = make('div', 'panel-section card type-breakdown-category');
  section.id = `type-breakdown-${slug}-section`;
  const grid = make('div', 'donut-grid');
  FINANCE_PERIODS.forEach((p) => {
    const box = make('div', 'chart-box chart-box-donut');
    const canvas = make('canvas');
    canvas.id = typeBreakdownCanvasId(slug, p);
    box.appendChild(canvas);
    const item = make('div', 'donut-item');
    item.append(make('h4', '', p.label), box);
    grid.appendChild(item);
  });
  const legend = make('div', 'donut-legend');
  legend.id = `type-breakdown-${slug}-legend`;
  section.append(make('h3', '', `${category} by Type`), grid, legend);
  return section;
}

// A card per category with a named Type, biggest lifelong spend first: its Types
// as shares of its total, plus an "Untyped" slice for the rest.
function renderTypeBreakdownCharts(typeBreakdown) {
  const lifelongOf = (category) => Math.abs(typeBreakdown[category].total.lifelong || 0);
  const categories = Object.keys(typeBreakdown)
    .filter((category) => typeBreakdown[category].types.length > 0)
    .sort((a, b) => lifelongOf(b) - lifelongOf(a));

  const container = document.getElementById('type-breakdown-container');
  Object.keys(financeCharts).filter((id) => id.startsWith('type-breakdown-')).forEach(clearFinanceChart);
  container.innerHTML = '';
  container.hidden = categories.length === 0;

  const untypedColor = chartColor('--chart-neutral');
  categories.forEach((category) => {
    const { total, types: unsorted } = typeBreakdown[category];
    const slug = typeBreakdownSlug(category);
    container.appendChild(buildTypeBreakdownSection(category, slug));

    // Sorted once, so the legend and every donut share slice order and colours.
    const types = [...unsorted].sort((a, b) => Math.abs(b.lifelong) - Math.abs(a.lifelong));
    const colors = [...types.map((_, i) => seriesColor(Math.round((i * 360) / types.length))), untypedColor];
    const labels = [...types.map((t) => t.name), 'Untyped'];
    renderCategoryLegend(`type-breakdown-${slug}-legend`, labels.map((name, i) => ({ name, color: colors[i] })));

    FINANCE_PERIODS.forEach((p) => {
      const typed = types.reduce((sum, t) => sum + t[p.key], 0);
      const untyped = Math.max(0, (total[p.key] || typed) - typed);
      drawFinanceDonut(typeBreakdownCanvasId(slug, p), labels, [...types.map((t) => t[p.key]), untyped], colors);
    });
  });
}

// ---------------------------------------------------------------------------
// Account Allocation
// ---------------------------------------------------------------------------

// Outer-ring shades: an institution's largest account is the most opaque.
const ACCOUNT_SLICE_ALPHA = { first: 0.85, step: 0.15, min: 0.4 };

// Evenly spaced hues. The institution ring's half-step offset and deeper band keep
// its colours from matching the type ring's when the two counts are close.
const ACCOUNT_TYPE_BAND = { offset: 0 };
const ACCOUNT_INSTITUTION_BAND = { offset: 0.5, saturation: '--chart-ring-saturation', lightness: '--chart-ring-lightness' };

const accountTypeOf = (a) => a.type || 'Other';
const accountInstitutionOf = (a) => a.institution || 'Other';
const absBalance = (accounts) => accounts.reduce((sum, a) => sum + Math.abs(a.balance), 0);

function groupAccounts(accounts, keyOf) {
  const groups = new Map();
  accounts.forEach((a) => {
    const key = keyOf(a);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(a);
  });
  return groups;
}

// Group names by absolute balance, largest first; anything netting to zero dropped.
function rankedAccountGroups(accounts, keyOf) {
  return [...groupAccounts(accounts, keyOf)]
    .map(([name, group]) => ({ name, abs: absBalance(group), group }))
    .filter((g) => g.abs > 0)
    .sort((a, b) => b.abs - a.abs);
}

// Name -> colour, spread evenly round the wheel in `band`.
function accountColors(names, band) {
  return new Map(names.map((name, i) => [name, seriesColor(Math.round(((i + band.offset) * 360) / names.length) % 360, band)]));
}

// Nested doughnut: account type (inner), institution (middle) and account (outer,
// shaded from its institution's colour). Slices size on the ABSOLUTE balance, so a
// debt account still draws. `id` starts its elements' ids: account-composition on Chart,
// account-allocation on Account.
function renderAccountCompositionChart(accounts, id) {
  const canvasId = `${id}-chart`;
  if (accounts.length === 0) return clearFinanceChart(canvasId);

  // Colours and legends from EVERY account, so hiding one neither recolours the
  // rest nor drops a name needed to switch it back on.
  const allTypes = rankedAccountGroups(accounts, accountTypeOf).map((g) => g.name);
  const allInstitutions = rankedAccountGroups(accounts, accountInstitutionOf).map((g) => g.name);
  const typeColors = accountColors(allTypes, ACCOUNT_TYPE_BAND);
  const institutionColors = accountColors(allInstitutions, ACCOUNT_INSTITUTION_BAND);

  const redraw = () => renderAccountCompositionChart(accounts, id);
  renderToggleLegend(`${id}-legend`, allTypes.map((name) => ({ name, color: typeColors.get(name) })), redraw);
  renderToggleLegend(`${id}-institution-legend`, allInstitutions.map((name) => ({ name, color: institutionColors.get(name) })), redraw);

  const hiddenAccountTypes = legendHiddenNames(`${id}-legend`);
  const hiddenInstitutions = legendHiddenNames(`${id}-institution-legend`);
  const shown = accounts.filter((a) => !hiddenAccountTypes.has(accountTypeOf(a)) && !hiddenInstitutions.has(accountInstitutionOf(a)));
  if (shown.length === 0) return clearFinanceChart(canvasId);

  // Outer to inner, the datasets' order.
  const rings = [0, 1, 2].map(() => ({ labels: [], values: [], colors: [] }));
  const [accountRing, institutionRing, typeRing] = rings;
  const addSlice = (ring, label, value, color) => {
    ring.labels.push(label);
    ring.values.push(value);
    ring.colors.push(color);
  };

  // Each ring nests inside the one outside it. Types keep their all-account rank,
  // so hiding one doesn't reshuffle the rest.
  const typeGroups = rankedAccountGroups(shown, accountTypeOf)
    .sort((a, b) => allTypes.indexOf(a.name) - allTypes.indexOf(b.name));
  typeGroups.forEach((type) => {
    addSlice(typeRing, type.name, type.abs, typeColors.get(type.name));
    rankedAccountGroups(type.group, accountInstitutionOf).forEach((institution) => {
      const color = institutionColors.get(institution.name);
      addSlice(institutionRing, institution.name, institution.abs, color);
      [...institution.group]
        .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance))
        .forEach((a, j) => {
          const alpha = Math.max(ACCOUNT_SLICE_ALPHA.min, ACCOUNT_SLICE_ALPHA.first - j * ACCOUNT_SLICE_ALPHA.step);
          addSlice(accountRing, a.name, Math.abs(a.balance), hslWithAlpha(color, alpha));
        });
    });
  });

  const total = typeRing.values.reduce((sum, v) => sum + v, 0);
  drawFinanceChart(canvasId, {
    type: 'doughnut',
    data: {
      labels: accountRing.labels,
      datasets: rings.map((ring) => ({ data: ring.values, backgroundColor: ring.colors, weight: 1, ...DONUT_SLICE, ...RING_GAP })),
    },
    options: {
      // Named from the hovered ring, not the account-ring labels.
      ...financeDonutOptions(total, (item) => rings[item.datasetIndex].labels[item.dataIndex]),
      // Otherwise one hover matches that index in all three rings.
      interaction: { mode: 'point' },
    },
  });
}
