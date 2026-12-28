const SETTINGS_PANEL_RANGE = sheetRange(CONFIG.SHEETS.SETTINGS, 'A2:C');
// Notes | Key | Value | actions.
const SETTING_COLUMN_COUNT = 4;

let allSettingRows = [];
let settingsSheetId = null;
let settingsSheetMissing = false;
let editingSettingRow = null;
let settingPanelListenersAttached = false;

function settingRange(cells) {
  return sheetRange(CONFIG.SHEETS.SETTINGS, cells);
}

function missingSettingsTabMessage(purpose) {
  return `No "${CONFIG.SHEETS.SETTINGS}" tab found — add one with columns Key | Value | Notes to ${purpose}.`;
}

async function initSettingsPanel(forceRefresh = false) {
  const spreadsheet = await getSpreadsheetMetadata();
  const sheet = spreadsheet.sheets.find((s) => s.properties.title === CONFIG.SHEETS.SETTINGS);
  settingsSheetId = sheet ? sheet.properties.sheetId : null;
  settingsSheetMissing = settingsSheetId === null;
  // Before the first render, so a /settings/<tab>/ load draws that tab at once.
  initSettingTabs();

  document.getElementById('add-setting-btn').disabled = settingsSheetMissing;

  if (settingsSheetMissing) {
    const tbody = document.getElementById('settings-body');
    tbody.innerHTML = '';
    tbody.appendChild(renderEmptyRow(SETTING_COLUMN_COUNT, missingSettingsTabMessage('use this panel')));
  } else {
    await refreshSettingsList(forceRefresh);
    if (!usingOfflineCopy()) {
      await removeRetiredSettings();
      await writeMissingInsightJson();
      await fillBlankSettingNotes();
    }
  }

  if (!settingPanelListenersAttached) {
    settingPanelListenersAttached = true;
    document.getElementById('add-setting-btn').addEventListener('click', () => openSettingForm());
    document.getElementById('setting-cancel-btn').addEventListener('click', closeSettingForm);
    onFormSubmit('setting-form', submitSettingForm);
    document.getElementById('setting-ai').addEventListener('input', () => { aiSettingsEdited = true; });
    document.getElementById('setting-reset-btn').addEventListener('click', fillAiSettings);
    onAsyncClick('setting-save-btn', saveAiSettings);
    // <section>/settings/<key in lowercase>/ opens that setting's Edit.
    registerRecordRoute('settings', (slug, sub) => {
      const setting = allSettingRows.find((s) => settingRouteSlug(s) === slug && isLedgerSettingKey(s.key));
      if (!setting || sub) return null;
      openSettingForm(setting);
      return setting.key;
    });
  }
}

// The sheet is shared with the Health app, so only Ledger's own keys are listed;
// Health's rows stay in the sheet, never shown or changed here.
function isLedgerSettingKey(key) {
  const name = key.trim();
  return Object.hasOwn(SETTING_DEFAULT_NOTES, name) || /^(MARKET|PORTFOLIO)_/.test(name);
}

// Slugs match the #settings-tabs buttons. General takes every key no other tab claims.
const SETTING_TABS = [
  { slug: 'ai', pattern: /^AI_|(API_KEY|_TOKEN|_SECRET|_MODELS)$/i },
  { slug: 'responses', pattern: /^INSIGHT_/i },
  { slug: 'general' },
  { slug: 'display', pattern: /^SHOW_/i },
  { slug: 'all' },
];

let activeSettingTab = SETTING_TABS[0].slug;
let settingTabsAttached = false;

function settingTabIncludes(slug, key) {
  if (slug === 'all') return true;
  const tab = SETTING_TABS.find((t) => t.slug === slug);
  if (tab.pattern) return tab.pattern.test(key);
  return !SETTING_TABS.some((t) => t.pattern && t.pattern.test(key));
}

// Current tab is .btn-primary, as in the Market range row.
function renderSettingTabs() {
  document.querySelectorAll('#settings-tabs [data-route]').forEach((btn) => {
    const active = btn.dataset.route === activeSettingTab;
    btn.classList.toggle('btn-primary', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function showSettingTab(slug) {
  activeSettingTab = slug;
  renderSettingsList();
}

// Each tab is at /setting/<tab>/; the bare address is the first tab.
function initSettingTabs() {
  if (settingTabsAttached) return;
  settingTabsAttached = true;
  const panel = document.getElementById('settings-tabs').closest('.panel');
  const view = currentRouteView(panel);
  if (view) activeSettingTab = view.dataset.route;
  document.querySelectorAll('#settings-tabs [data-route]').forEach((btn) => {
    btn.addEventListener('click', () => showSettingTab(btn.dataset.route));
  });
  registerViewReset(panel, () => showSettingTab(SETTING_TABS[0].slug));
}

// The key in lowercase, underscores kept (AI_PROVIDER -> ai_provider).
function settingRouteSlug(setting) {
  return setting.key.trim().toLowerCase();
}

async function refreshSettingsList(forceRefresh = false) {
  const resp = await getValues(SETTINGS_PANEL_RANGE, VALUE_PARAMS);
  const values = resp.values || [];

  allSettingRows = values.map((row, i) => ({
    row: i + 2,
    // cellText: a stored 0 (SHOW_AMOUNTS) must read "0", not blank.
    key: cellText(row[0]),
    value: cellText(row[1]),
    notes: cellText(row[2]),
  }));

  renderSettingsList();
}

// A Value cell can hold a whole saved AI report; the table shows a stub, the full
// text is in the title and the edit form.
const SETTING_VALUE_DISPLAY_MAX = 32;

function truncateSettingValue(value) {
  return value.length > SETTING_VALUE_DISPLAY_MAX
    ? `${value.slice(0, SETTING_VALUE_DISPLAY_MAX)}…`
    : value;
}

// Credential keys, masked even with privacy mode off (that toggle hides amounts,
// it isn't meant to guard credentials).
const SECRET_SETTING_KEY_PATTERN = /(API_KEY|_TOKEN|_SECRET)$/i;

function isSecretSettingKey(key) {
  return SECRET_SETTING_KEY_PATTERN.test(key);
}

// Secret keys revealed this session; in memory only.
const revealedSettingKeys = new Set();

// Not makeRowActionButton: reveal never writes the sheet, so it skips the sign-in gate.
function makeSecretRevealButton(key, revealed) {
  const btn = document.createElement('button');
  btn.className = 'btn';
  btn.textContent = revealed ? '🙈' : '👁️';
  btn.title = revealed ? 'Hide value' : 'Reveal value';
  btn.setAttribute('aria-label', btn.title);
  btn.addEventListener('click', () => {
    if (revealed) revealedSettingKeys.delete(key); else revealedSettingKeys.add(key);
    renderSettingsList();
  });
  return btn;
}

function renderSettingsList() {
  renderSettingTabs();
  renderAiSettings();
  const tbody = document.getElementById('settings-body');
  tbody.innerHTML = '';

  // Alphabetical by key, not the sheet's row order, so a key is found where you'd look.
  const ledgerRows = allSettingRows.filter((setting) => isLedgerSettingKey(setting.key));
  const rows = ledgerRows
    .filter((setting) => settingTabIncludes(activeSettingTab, setting.key))
    .sort((a, b) => a.key.localeCompare(b.key));
  if (rows.length === 0) {
    tbody.appendChild(renderEmptyRow(SETTING_COLUMN_COUNT, ledgerRows.length ? 'No settings in this tab.' : 'No settings yet — add your first one above.'));
  }

  rows.forEach((setting) => {
    const tr = document.createElement('tr');

    const isSecret = isSecretSettingKey(setting.key);
    const revealed = revealedSettingKeys.has(setting.key);

    const actionsCell = document.createElement('td');
    if (isSecret) actionsCell.appendChild(makeSecretRevealButton(setting.key, revealed));
    actionsCell.append(
      makeRowActionButton({ emoji: '✏️', title: 'Edit', onClick: () => {
        routeRecordEdit('settings', { slug: settingRouteSlug(setting), label: setting.key });
        openSettingForm(setting);
      } }),
      makeRowActionButton({ emoji: '🗑️', title: 'Delete', onClick: () => deleteSetting(setting.row) }),
    );

    // Values are fully masked (they include keys and city names); the Key column
    // stays visible. No hover-reveal of a masked value.
    const shouldMask = privacyMode || (isSecret && !revealed);
    const shown = truncateSettingValue(shouldMask ? maskText(setting.value) : setting.value);
    const fullTitle = (!shouldMask && shown !== setting.value) ? setting.value : undefined;

    const note = truncateSettingValue(setting.notes);
    tr.append(makeCell(note, note !== setting.notes ? setting.notes : undefined), makeCell(setting.key), makeCell(shown, fullTitle), actionsCell);
    tbody.appendChild(tr);
  });
}

// --- AI & Keys ----------------------------------------------------------------

const AI_KEY_LINKS = {
  GROQ_API_KEY: 'https://console.groq.com/keys',
  OPENROUTER_API_KEY: 'https://openrouter.ai/keys',
  TWELVE_DATA_API_KEY: 'https://twelvedata.com/account/api-keys',
  ALPHA_VANTAGE_API_KEY: 'https://www.alphavantage.co/support/#api-key',
  FINNHUB_API_KEY: 'https://finnhub.io/dashboard',
};

// Something typed and not saved: a refresh leaves the boxes alone.
let aiSettingsEdited = false;

// AI & Keys shows its boxes, 💾 and ♻️; the other tabs the table and ➕.
function renderAiSettings() {
  const onBoxes = activeSettingTab === 'ai' && !settingsSheetMissing;
  ['setting-ai', 'setting-save-btn', 'setting-reset-btn'].forEach((id) => { document.getElementById(id).hidden = !onBoxes; });
  document.getElementById('add-setting-btn').hidden = onBoxes;
  document.getElementById('settings-table').parentElement.hidden = onBoxes;
  if (!aiSettingsEdited) fillAiSettings();
}

function savedSettings() {
  return parseSettings(allSettingRows.map(({ key, value }) => [key.trim(), value]));
}

function parseJsonObject(text) {
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

// One line: name, box, unit (elements).
function settingBoxRow({ name, unit = [], title }, control) {
  const row = document.createElement('label');
  row.className = 'setting-box-row';
  row.title = title;
  const unitCell = document.createElement('span');
  unitCell.append(...unit);
  row.append(Object.assign(document.createElement('span'), { textContent: name }), control, unitCell);
  return row;
}

// `dataset.saved` is what the box opened with, so only changes are written.
function settingBox(value, data) {
  const input = Object.assign(document.createElement('input'), { type: 'text', autocomplete: 'off', spellcheck: false, value: value ?? '' });
  Object.assign(input.dataset, data, { saved: input.value });
  return input;
}

// A key's box, hidden until 👁️, with where to get one.
function secretKeyRow(key, name, title, saved) {
  const input = settingBox(saved[key], { key });
  const reveal = Object.assign(document.createElement('button'), { type: 'button', className: 'btn' });
  const show = (shown) => {
    input.type = shown ? 'text' : 'password';
    reveal.textContent = shown ? '🙈' : '👁️';
    reveal.title = shown ? 'Hide' : 'Show';
    reveal.setAttribute('aria-label', `${reveal.title} ${name}`);
  };
  show(false);
  reveal.addEventListener('click', () => show(input.type === 'password'));
  const link = Object.assign(document.createElement('a'), { href: AI_KEY_LINKS[key], target: '_blank', rel: 'noopener', textContent: 'get a key' });
  return settingBoxRow({ name, title, unit: [reveal, ' ', link] }, input);
}

// Only the chosen provider's boxes show; the other's stay as saved.
function showAiProviderRows() {
  const chosen = document.getElementById('setting-ai-provider').value;
  document.querySelectorAll('#setting-ai [data-provider]').forEach((row) => { row.hidden = row.dataset.provider !== chosen; });
}

function fillAiSettings() {
  aiSettingsEdited = false;
  clearFieldError('setting-ai-status');
  const saved = savedSettings();
  const provider = document.createElement('select');
  provider.id = 'setting-ai-provider';
  provider.append(...Object.entries(AI_PROVIDERS).map(([id, { name }]) => new Option(name, id)));
  const savedProvider = String(saved.AI_PROVIDER ?? '').trim().toLowerCase();
  provider.value = Object.hasOwn(AI_PROVIDERS, savedProvider) ? savedProvider : 'groq';
  // The raw saved value, so a missing or unknown one is written on 💾.
  Object.assign(provider.dataset, { key: 'AI_PROVIDER', saved: savedProvider });
  provider.addEventListener('change', showAiProviderRows);

  const rows = Object.entries(AI_PROVIDERS).flatMap(([id, { name, keySetting, modelsSetting }]) => {
    const model = settingBox(parseJsonObject(saved[modelsSetting])?.text, { models: modelsSetting });
    const lines = [
      secretKeyRow(keySetting, 'API key', 'For Insight and Market\'s AI reads', saved),
      settingBoxRow({ name: 'model', title: `Writes the AI's answers. The model's id, as ${name} lists it` }, model),
    ];
    lines.forEach((row) => { row.dataset.provider = id; });
    return lines;
  });
  document.getElementById('setting-ai').replaceChildren(
    settingBoxRow({ name: 'AI provider', title: 'Who answers Insight and Market\'s AI reads' }, provider), ...rows,
    secretKeyRow('TWELVE_DATA_API_KEY', 'Twelve Data key', 'For US stock prices, symbol search and the USD/CAD rate', saved),
    secretKeyRow('ALPHA_VANTAGE_API_KEY', 'Alpha Vantage key', 'For TSX and TSXV stocks', saved),
    secretKeyRow('FINNHUB_API_KEY', 'Finnhub key', 'For company news on Market', saved),
  );
  showAiProviderRows();
}

async function saveAiSettings() {
  const saved = savedSettings();
  const values = {};
  document.querySelectorAll('#setting-ai :is(input, select)').forEach((box) => {
    const typed = box.value.trim();
    const { key, models } = box.dataset;
    if (typed === box.dataset.saved) return;
    if (key) {
      values[key] = typed;
      return;
    }
    // Any other model in the row (Health's "vision", same sheet) is kept.
    const { text, ...others } = parseJsonObject(saved[models]) ?? {};
    const next = typed ? { text: typed, ...others } : others;
    values[models] = Object.keys(next).length ? JSON.stringify(next) : '';
  });
  try {
    if (Object.keys(values).length) await saveSettingValues(values);
    fillAiSettings();
    showFormSaved('setting-ai-status');
  } catch (err) {
    showFieldError('setting-ai-status', err.message);
  }
}

function openSettingForm(setting) {
  editingSettingRow = setting ? setting.row : null;

  document.getElementById('setting-key').value = setting ? setting.key : '';
  document.getElementById('setting-value').value = setting ? setting.value : '';
  document.getElementById('setting-notes').value = setting ? setting.notes : '';

  clearFieldError('setting-form-error');
  document.getElementById('setting-modal').hidden = false;
}

function closeSettingForm() {
  document.getElementById('setting-modal').hidden = true;
  editingSettingRow = null;
}

async function submitSettingForm(event) {
  event.preventDefault();

  const key = document.getElementById('setting-key').value.trim();
  if (!key) {
    showFieldError('setting-form-error', 'Key is required.');
    return;
  }
  if (!isLedgerSettingKey(key)) {
    showFieldError('setting-form-error', `${key} isn't a setting Ledger uses.`);
    return;
  }

  // Trimmed: a stray trailing Enter in the multi-line box would be saved ("male\n").
  const typedValue = document.getElementById('setting-value').value.trim();
  if (key === INSIGHT_FINANCE_KEY && typedValue && !parseJsonObject(typedValue)) {
    showFieldError('setting-form-error', 'The value is not valid JSON: check the quotes, commas and braces.');
    return;
  }

  const values = [[
    key,
    typedValue,
    // A blank note takes the key's default one.
    document.getElementById('setting-notes').value.trim() || settingDefaultNote(key),
  ]];

  try {
    // RAW, as in saveSettingValues.
    if (editingSettingRow) {
      await updateValues(settingRange(`A${editingSettingRow}:C${editingSettingRow}`), values, 'RAW');
    } else {
      await appendValues(SETTINGS_PANEL_RANGE, values, 'RAW');
    }
    // Re-saving a setting is enough to repair a date-stamped cell.
    await reloadSettingsAfterWrite(() => {
      const saved = allSettingRows.find((r) => r.key === key);
      return saved ? [saved.row] : [];
    });
    const savedSetting = allSettingRows.find((r) => r.key === key);
    if (savedSetting) {
      openSettingForm(savedSetting);
      stayOnSavedForm('setting-modal', { slug: settingRouteSlug(savedSetting), label: savedSetting.key });
    }
    showFormSaved('setting-form-error');
  } catch (err) {
    showFieldError('setting-form-error', err.message);
  }
}

// A cell's number format outlives its value, so a once date-formatted Value cell
// keeps reading back as a date. Resetting the format repairs it in place.
async function clearSettingValueFormats(rowNumbers) {
  if (rowNumbers.length === 0 || settingsSheetId === null) return;

  await batchUpdate(rowNumbers.map((row) => ({
    repeatCell: {
      range: {
        sheetId: settingsSheetId,
        startRowIndex: row - 1,
        endRowIndex: row,
        startColumnIndex: 1, // column B, the Value cell
        endColumnIndex: 2,
      },
      // Named in `fields` but absent from `cell`: the API's way to delete it.
      cell: { userEnteredFormat: {} },
      fields: 'userEnteredFormat.numberFormat',
    },
  })));
}

// After a write: re-reads the tab, repairs the given rows' formats, then re-reads
// again so the list and currentSettings get the repaired values.
async function reloadSettingsAfterWrite(rowsToRepair) {
  await refreshSettingsList(true);
  await clearSettingValueFormats(rowsToRepair());
  await refreshSettingsList(true);
  currentSettings = await loadSettings(true);
}

// The note a save writes into a blank Notes cell (a typed note is kept).
const SETTING_DEFAULT_NOTES = {
  AI_PROVIDER: 'groq or openrouter',
  ALPHA_VANTAGE_API_KEY: 'Alpha Vantage API key for Market prices and news',
  BIRTH_DATE: 'Your birth date (YYYY-MM-DD); Travel counts days per country from it',
  FINNHUB_API_KEY: 'Finnhub API key for Market quotes and news',
  GROQ_API_KEY: 'Groq API key for AI (Insight, Market) when AI_PROVIDER is groq',
  GROQ_MODELS: 'JSON naming the "text" model for Groq',
  INSIGHT_FINANCE_JSON: 'Insight\'s last finance answer and when it was generated',
  RECURRING_EXPENSES: 'Expenses tracked on Finance → Recurring (JSON), Description → {category, kind}, e.g. {"Home Rent":{"category":"Housing","kind":"alert"}}: alert = reminder 2 days before, restock = buy-by date; ➕ there or 🔁 on a transaction adds one',
  OPENROUTER_API_KEY: 'OpenRouter API key for AI (Insight, Market) when AI_PROVIDER is openrouter',
  OPENROUTER_MODELS: 'JSON naming the "text" model for OpenRouter',
  SHOW_AMOUNTS: '1 shows amounts; 0 turns on privacy mode, masking amounts',
  SHOW_BULBS: '1 or blank shows the home page bulbs, 0 hides them (account menu: Hide bulbs)',
  TWELVE_DATA_API_KEY: 'Twelve Data API key for Market and Portfolio prices',
  TAX_RATE_PCT: 'Sales tax (%) the transaction form adds to Amount, default 13',
};

function settingDefaultNote(key) {
  return SETTING_DEFAULT_NOTES[key] ?? '';
}

// Writes key/value pairs to the Setting tab (existing keys in place, new ones
// appended), then refreshes the list and currentSettings so callers see their write.
//
// RAW, not USER_ENTERED: Sheets parsed a written "2026-07-30" into a date, which
// date-formatted the cell and the rows appended beside it, so numbers there read
// back as date strings and getSetting() reported them as absent.
//
// One save at a time: two at once could both append a missing key, or one's
// row delete shift the rows the other updates.
let settingsSaveChain = Promise.resolve();

function saveSettingValues(values) {
  const saving = settingsSaveChain.then(() => writeSettingValues(values));
  settingsSaveChain = saving.catch(() => {});
  return saving;
}

async function writeSettingValues(values) {
  await initSettingsPanel(true);
  if (settingsSheetMissing) {
    throw new Error(missingSettingsTabMessage('save this'));
  }

  const existingByKey = new Map(allSettingRows.map((r) => [r.key, r]));
  const updates = [];
  const newRows = [];

  Object.entries(values).forEach(([key, value]) => {
    const existing = existingByKey.get(key);
    const defaultNote = settingDefaultNote(key);
    if (existing) {
      updates.push(updateValues(settingRange(`A${existing.row}:C${existing.row}`), [[key, value, existing.notes || defaultNote]], 'RAW'));
    } else {
      newRows.push([key, value, defaultNote]);
    }
  });

  await Promise.all(updates);
  if (newRows.length > 0) await appendValues(SETTINGS_PANEL_RANGE, newRows, 'RAW');

  const writtenKeys = new Set(Object.keys(values));
  await reloadSettingsAfterWrite(() => allSettingRows.filter((r) => writtenKeys.has(r.key)).map((r) => r.row));
}

// Keys the app no longer reads. Any row still holding one is deleted on load.
const RETIRED_SETTING_KEYS = ['SHOW_BLOCKS'];

// Insight's last answer: {"LAST_GENERATED_AT", "LAST_RESULT"}, as in the Health app.
const INSIGHT_FINANCE_KEY = 'INSIGHT_FINANCE_JSON';

// From the JSON row, or the two rows it replaced.
function savedInsight(settings) {
  return parseJsonObject(settings[INSIGHT_FINANCE_KEY]) ?? {
    LAST_GENERATED_AT: settings.FINANCIAL_INSIGHT_LAST_GENERATED_AT || undefined,
    LAST_RESULT: settings.FINANCIAL_INSIGHT_LAST_RESULT || undefined,
  };
}

// Writes the JSON row from those two, once; they stay in the sheet, unread.
async function writeMissingInsightJson() {
  if (allSettingRows.some(({ key }) => key.trim() === INSIGHT_FINANCE_KEY)) return;
  const insight = savedInsight(savedSettings());
  if (!insight.LAST_RESULT) return;
  await appendValues(SETTINGS_PANEL_RANGE, [[INSIGHT_FINANCE_KEY, JSON.stringify(insight), settingDefaultNote(INSIGHT_FINANCE_KEY)]], 'RAW');
  await refreshSettingsList(true);
}

// A row with a blank Notes cell gets its key's default note, once, on load.
async function fillBlankSettingNotes() {
  const blanks = allSettingRows
    .filter((setting) => isLedgerSettingKey(setting.key))
    .map((setting) => ({ setting, note: settingDefaultNote(setting.key.trim()) }))
    .filter(({ setting, note }) => note && !String(setting.notes || '').trim());
  if (!blanks.length) return;
  await Promise.all(blanks.map(({ setting, note }) => updateValues(settingRange(`C${setting.row}`), [[note]], 'RAW')));
  console.info(`[settings] filled blank notes: ${blanks.map(({ setting }) => setting.key).join(', ')}`);
  await refreshSettingsList(true);
}

async function removeRetiredSettings() {
  const rows = allSettingRows
    .filter((setting) => RETIRED_SETTING_KEYS.includes(setting.key.trim()))
    .map((setting) => setting.row)
    // Bottom-up, so each deletion leaves the rows still to delete where they were.
    .sort((a, b) => b - a);
  if (!rows.length || settingsSheetId === null) return;
  await batchUpdate(rows.map((row) => sheetRowDeleteRequest(settingsSheetId, row)));
  console.info(`[settings] removed retired keys: ${RETIRED_SETTING_KEYS.join(', ')}`);
  await refreshSettingsList(true);
}

async function deleteSetting(row) {
  await confirmAndDelete('Delete this setting?', async () => {
    await batchUpdate([sheetRowDeleteRequest(settingsSheetId, row)]);
    await refreshSettingsList(true);
    currentSettings = await loadSettings(true);
  });
}
