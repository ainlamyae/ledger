// Read as each chart is built, so a theme switch needs no per-chart options.
function applyChartTheme() {
  Chart.defaults.color = chartColor('--color-text-muted');
  Chart.defaults.borderColor = chartColor('--color-border');
  Chart.defaults.font.size = chartFontSize();
  // The page's own font, not Chart.js's Helvetica/Arial.
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;

  // Sharp enough on a phone's 3x screen, at under half the memory.
  Chart.defaults.devicePixelRatio = Math.min(window.devicePixelRatio || 1, 2);

  // Tooltips drawn over the page, so a tall one isn't cut at the canvas.
  Chart.defaults.plugins.tooltip.enabled = false;
  Chart.defaults.plugins.tooltip.external = htmlTooltip;

  // privacyMode is read at call time; loadDashboard rebuilds the charts on toggle.
  Chart.defaults.scales.linear.ticks.callback = function (value) {
    const label = this.getLabelForValue(value);
    return privacyMode ? maskDigits(label) : label;
  };
}

// The computed style of :root, where style.css keeps its tokens.
function rootStyle() {
  return getComputedStyle(document.documentElement);
}

// The type scale's Small (.8rem) in px, as table text is.
function chartFontSize() {
  return 0.8 * parseFloat(rootStyle().fontSize);
}

// Every reference mark. Not red: red means "missed".
function desiredMarkColor() {
  return chartColor('--color-text');
}

// Fixed y-axis widths, so plot areas line up. The left fits a category name;
// right axes carry only short units.
const TREND_Y_AXIS_WIDTH = 120;
const TREND_Y_AXIS_RIGHT_WIDTH = 84;

// Exact, not a minimum, so wider ticks can't push one chart's gridlines out of line.
function fixTrendYAxisWidth(scale) {
  scale.width = scale.position === 'right' ? TREND_Y_AXIS_RIGHT_WIDTH : TREND_Y_AXIS_WIDTH;
}

// Chart.js's tooltip as a page overlay, so a tall hover isn't cut off.
const TOOLTIP_GAP_PX = 10;

function htmlTooltip({ chart, tooltip }) {
  let el = document.querySelector('.chart-tooltip');
  if (!el) {
    el = document.createElement('div');
    el.className = 'chart-tooltip';
    el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(el);
    // Fixed to the screen, so a scroll would leave it behind its chart.
    document.addEventListener('scroll', () => { el.hidden = true; }, { passive: true, capture: true });
  }
  if (tooltip.opacity === 0 || !chart.canvas.isConnected) {
    el.hidden = true;
    return;
  }

  const row = (text, color, bold = false) => {
    const line = document.createElement('div');
    line.className = 'chart-tooltip-row';
    if (bold) line.style.fontWeight = '700';
    if (color) {
      const swatch = document.createElement('span');
      swatch.className = 'chart-tooltip-swatch';
      swatch.style.background = color.backgroundColor;
      swatch.style.borderColor = color.borderColor;
      line.appendChild(swatch);
    }
    line.appendChild(document.createTextNode(text));
    return line;
  };
  el.replaceChildren(
    ...tooltip.title.map((t) => row(t, null, true)),
    ...tooltip.beforeBody.map((t) => row(t)),
    ...tooltip.body.flatMap((b, i) => [
      ...b.before.map((t) => row(t)),
      ...b.lines.map((t) => row(t, tooltip.labelColors[i])),
      ...b.after.map((t) => row(t)),
    ]),
    ...tooltip.afterBody.map((t) => row(t)),
    ...tooltip.footer.map((t) => row(t, null, true)),
  );
  el.style.fontSize = `${chartFontSize()}px`;
  el.hidden = false;

  // Beside the caret, flipped and clamped so it stays on screen.
  const rect = chart.canvas.getBoundingClientRect();
  const gap = TOOLTIP_GAP_PX;
  const { width, height } = el.getBoundingClientRect();
  let left = rect.left + tooltip.caretX + gap;
  if (left + width > window.innerWidth - gap) left = rect.left + tooltip.caretX - gap - width;
  const top = rect.top + tooltip.caretY - height / 2;
  el.style.left = `${Math.max(gap, left)}px`;
  el.style.top = `${Math.max(gap, Math.min(top, window.innerHeight - height - gap))}px`;
}

// Destroy-then-construct, lazily: a chart builds once its .chart-box nears the viewport,
// and gives its canvas's memory back CHART_KEEP_MS after its page closes.
// A panel collapsing at boot can read as visible mid-transition, so it waits that out.
// Returns a Proxy that forwards to the Chart once built; before that, mutators no-op.
const PANEL_COLLAPSE_TRANSITION_MS = 400;
const CHART_BUILD_ROOT_MARGIN = '400px';
const CHART_KEEP_MS = 30 * 1000;

const CHART_PRE_BUILD_DEFAULTS = {
  isDatasetVisible: () => true,
  setDatasetVisibility: () => {},
  update: () => {},
  resize: () => {},
};

// forceBuild -> canvas, for charts not yet scrolled near.
const pendingChartBuilds = new Map();

// Unanimated, so a capture right after sees them finished.
function buildPendingCharts(root) {
  [...pendingChartBuilds].forEach(([forceBuild, canvas]) => {
    if (root.contains(canvas)) forceBuild();
  });
}

function upsertChart(existingChart, ctx, config) {
  if (existingChart) existingChart.destroy();

  const canvas = ctx.canvas || ctx;
  const box = canvas.closest('.chart-box') || canvas;
  const state = { chart: null, observer: null, timer: null, release: null, hidden: [] };

  const build = () => {
    pendingChartBuilds.delete(forceBuild);
    state.chart = new Chart(ctx, config);
    if (state.hidden.length) {
      state.hidden.forEach((i) => state.chart.setDatasetVisibility(i, false));
      state.chart.update('none');
    }
  };
  const release = () => {
    if (!state.chart) return;
    state.hidden = state.chart.data.datasets.map((_, i) => i).filter((i) => !state.chart.isDatasetVisible(i));
    state.chart.destroy();
    state.chart = null;
    // Back as it was, without playing its entrance again.
    config.options = { ...config.options, animation: false };
    pendingChartBuilds.set(forceBuild, canvas);
  };
  const stopWaiting = () => {
    state.observer?.disconnect();
    clearTimeout(state.timer);
    clearTimeout(state.release);
  };
  const forceBuild = () => {
    stopWaiting();
    config.options = { ...config.options, animation: false };
    build();
  };
  pendingChartBuilds.set(forceBuild, canvas);

  const startObserving = () => {
    state.observer = new IntersectionObserver((entries) => {
      clearTimeout(state.release);
      if (entries.at(-1).isIntersecting) {
        if (!state.chart) build();
      } else if (state.chart && !box.getClientRects().length) {
        // Its page closed, not just scrolled past.
        state.release = setTimeout(release, CHART_KEEP_MS);
      }
    }, { rootMargin: CHART_BUILD_ROOT_MARGIN });
    state.observer.observe(box);
  };

  if (box.closest('.panel.collapsed')) {
    state.timer = setTimeout(startObserving, PANEL_COLLAPSE_TRANSITION_MS);
  } else {
    startObserving();
  }

  return new Proxy({}, {
    get(_, prop) {
      if (prop === 'destroy') {
        return () => {
          pendingChartBuilds.delete(forceBuild);
          state.chart?.destroy();
          stopWaiting();
        };
      }
      if (state.chart) {
        const value = state.chart[prop];
        return typeof value === 'function' ? value.bind(state.chart) : value;
      }
      return CHART_PRE_BUILD_DEFAULTS[prop];
    },
  });
}

// [r, g, b], 0-255, of a #rrggbb colour.
function hexToRgb(hex) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

// A style.css :root colour, read at draw time; `alpha` gives rgba.
function chartColor(name, alpha = null) {
  const hex = rootStyle().getPropertyValue(name).trim().toLowerCase();
  if (alpha === null || !/^#[0-9a-f]{6}$/.test(hex)) return hex;
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// A category colour at `hue`; `shade` steps it darker by --chart-series-shade-step.
function seriesColor(hue, { saturation = '--chart-series-saturation', lightness = '--chart-series-lightness', shade = 0 } = {}) {
  const style = rootStyle();
  const pct = (name) => parseFloat(style.getPropertyValue(name));
  return `hsl(${hue}, ${pct(saturation)}%, ${pct(lightness) - shade * pct('--chart-series-shade-step')}%)`;
}

// A category's period bars share one hue, told apart by opacity.
function hslWithAlpha(hsl, alpha) {
  return hsl.replace('hsl(', 'hsla(').replace(')', `, ${alpha})`);
}

// Swatch legend. With `toggle`, entries are buttons: `isHidden(entry, i)` styles one,
// `onToggle(entry, i)` hides and redraws. A hidden entry stays, dimmed.
function renderCategoryLegend(containerId, categories, toggle) {
  const legend = document.getElementById(containerId);
  legend.innerHTML = '';
  categories.forEach((c, i) => {
    const item = document.createElement(toggle ? 'button' : 'span');
    item.className = 'donut-legend-item';

    if (toggle) {
      const hidden = toggle.isHidden(c, i);
      item.type = 'button';
      item.classList.add('donut-legend-item-toggle');
      item.classList.toggle('donut-legend-item-off', hidden);
      item.setAttribute('aria-pressed', String(!hidden));
      item.title = `${hidden ? 'Show' : 'Hide'} ${c.name}`;
      item.addEventListener('click', () => toggle.onToggle(c, i));
    }

    const swatch = document.createElement('span');
    swatch.className = 'donut-legend-swatch';
    swatch.style.setProperty('--swatch-color', c.color);

    item.append(swatch, document.createTextNode(c.name));
    legend.appendChild(item);
  });
}

// Hidden entry names per toggle legend, kept for the page's life.
const chartLegendHidden = new Map(); // legend id -> Set of hidden entry names

function legendHiddenNames(containerId) {
  if (!chartLegendHidden.has(containerId)) chartLegendHidden.set(containerId, new Set());
  return chartLegendHidden.get(containerId);
}

// `rerender` redraws the chart, which reads legendHiddenNames itself.
function renderToggleLegend(containerId, categories, rerender) {
  const hidden = legendHiddenNames(containerId);
  renderCategoryLegend(containerId, categories, {
    isHidden: (c) => hidden.has(c.name),
    onToggle: (c) => {
      if (!hidden.delete(c.name)) hidden.add(c.name);
      rerender();
    },
  });
}

// A privacy-masked unit tick. `decimals: null` rounds off float drift without
// forcing trailing zeros.
function maskedUnitTick(unit, decimals = null) {
  return (v) => {
    const rounded = decimals !== null ? v.toFixed(decimals) : Math.round(v * 100) / 100;
    const label = `${rounded} ${unit}`;
    return privacyMode ? maskDigits(label) : label;
  };
}

// Dates read YYYY-MM-DD everywhere, chart ticks and hovers included.
function formatIsoDateShort(iso) {
  return shortYearDate(new Date(parseIsoDateUTC(iso)).toISOString().slice(0, 10));
}

// On a category scale `value` is the tick's index.
function shortDateTickCallback(value) {
  return formatIsoDateShort(this.getLabelForValue(value));
}

// Up to `maxTicks` indices spread evenly across 0..length-1, both ends included.
function evenlySpacedIndices(length, maxTicks = 7) {
  if (length <= 0) return [];
  if (length <= maxTicks) return Array.from({ length }, (_, i) => i);
  return [...new Set(Array.from({ length: maxTicks }, (_, i) => Math.round((i * (length - 1)) / (maxTicks - 1))))];
}

// Dated charts: this many gridlines, the first and last on the window's ends.
const DATED_X_GRIDLINES = 8;

function datedTickIndices(dates) {
  return evenlySpacedIndices(dates.length, DATED_X_GRIDLINES);
}

// The x scale for every dated category-axis chart: angled YY-MM-DD ticks.
function datedCategoryXScale(dates) {
  return {
    afterBuildTicks: (axis) => {
      axis.ticks = datedTickIndices(dates).map((i) => ({ value: i }));
    },
    // First and last dates on the plot's edges; gridlines through each date.
    offset: false,
    grid: { offset: false },
    // autoSkip off, or it would thin the ticks set above.
    ticks: { maxRotation: 45, minRotation: 45, autoSkip: false, callback: shortDateTickCallback },
  };
}

// The same for months, each tick its own label.
function monthCategoryXScale(labels) {
  const scale = datedCategoryXScale(labels);
  return { ...scale, ticks: { ...scale.ticks, callback(value) { return this.getLabelForValue(value); } } };
}

// 📤 on a chart page: the page as a PNG, named by data-screenshot.
// html2canvas-pro (reads color-mix) loads on first use.
const HTML2CANVAS_URL = 'https://cdn.jsdelivr.net/npm/html2canvas-pro@1.5.8/dist/html2canvas-pro.min.js';
const HTML2CANVAS_INTEGRITY = 'sha384-QbVSYhU9faw2C7l92rI0Dmke8Yod6KaOixC1kkbO/dGnMDKtbWhwcxSSOkmHXWom';
let html2canvasPromise = null;
// What body's system-ui resolves to on each platform; html2canvas can't draw system-ui itself.
const SCREENSHOT_FONT_STACK = '"Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, "Helvetica Neue", Arial, sans-serif';

// A pinned library, loaded on first use.
function loadLibrary(src, integrity) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    Object.assign(script, { src, integrity, crossOrigin: 'anonymous', onload: resolve });
    script.onerror = () => {
      script.remove();
      reject(new Error(`${src} failed to load`));
    };
    document.head.appendChild(script);
  });
}

function loadHtml2canvas() {
  html2canvasPromise ??= loadLibrary(HTML2CANVAS_URL, HTML2CANVAS_INTEGRITY).then(
    () => window.html2canvas,
    (err) => { html2canvasPromise = null; throw err; },
  );
  return html2canvasPromise;
}

// Phone: the share sheet (Save Image → gallery). Laptop: a download.
async function saveScreenshot(blob, filename) {
  const file = new File([blob], filename, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (err) {
      if (err.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function capturePageScreenshot(button) {
  const panel = button.closest('.panel');
  try {
    const html2canvas = await loadHtml2canvas();
    buildPendingCharts(panel);
    const canvas = await html2canvas(panel, {
      backgroundColor: getComputedStyle(document.body).backgroundColor,
      scale: Math.min(2, window.devicePixelRatio || 1),
      // Not every display:none element: <head>, <link> and <style> are, and the clone lost its CSS.
      ignoreElements: (el) => el.classList.contains('panel-header-actions'),
      onclone: (doc) => {
        doc.body.style.fontFamily = SCREENSHOT_FONT_STACK;
        // html2canvas boxes a <button> whatever its CSS; a legend entry is a swatch and a word.
        doc.querySelectorAll('button.donut-legend-item-toggle').forEach((legendButton) => {
          const span = doc.createElement('span');
          span.className = legendButton.className;
          span.append(...legendButton.childNodes);
          legendButton.replaceWith(span);
        });
      },
    });
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    await saveScreenshot(blob, `${button.dataset.screenshot}-${localIso()}.png`);
  } catch (err) {
    console.error('Screenshot failed', err);
  }
}

function initPageScreenshots() {
  document.querySelectorAll('button[data-screenshot]').forEach((button) => {
    button.addEventListener('click', () => withButtonBusy(button, () => capturePageScreenshot(button)));
  });
}
