const SETTINGS_PANEL_RANGE = sheetRange(CONFIG.SHEETS.SETTINGS, 'A2:C');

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

// One at a time: it adds and deletes rows by number.
let settingsPanelLoad = Promise.resolve();

function initSettingsPanel(forceRefresh = false) {
  const load = settingsPanelLoad.then(() => loadSettingsPanel(forceRefresh));
  settingsPanelLoad = load.catch(() => {});
  return load;
}

async function loadSettingsPanel(forceRefresh) {
  const spreadsheet = await getSpreadsheetMetadata();
  const sheet = spreadsheet.sheets.find((s) => s.properties.title === CONFIG.SHEETS.SETTINGS);
  settingsSheetId = sheet ? sheet.properties.sheetId : null;
  settingsSheetMissing = settingsSheetId === null;

  document.getElementById('add-setting-btn').disabled = settingsSheetMissing;

  if (settingsSheetMissing) {
    renderSettingBoxes();
    // On the page, not a toast: there is nothing else to show.
    const status = document.getElementById('setting-status');
    status.textContent = missingSettingsTabMessage('use this page');
    status.hidden = false;
  } else {
    clearFieldError('setting-status');
    await refreshSettingsList(forceRefresh);
    if (!usingOfflineCopy()) {
      await removeRetiredSettings();
      await mergeSharedSettings();
      await writeMissingInsightJson();
      await fillBlankSettingNotes();
    }
  }

  if (!settingPanelListenersAttached) {
    settingPanelListenersAttached = true;
    document.getElementById('add-setting-btn').addEventListener('click', () => openSettingForm());
    document.getElementById('setting-cancel-btn').addEventListener('click', closeSettingForm);
    onFormSubmit('setting-form', submitSettingForm);
    document.getElementById('setting-boxes').addEventListener('input', () => { settingBoxesEdited = true; });
    onAsyncClick('setting-save-btn', saveSettingBoxes);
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

// The key in lowercase, underscores kept (AI_JSON -> ai_json).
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

  renderSettingBoxes();
}

// Credential keys, masked even with privacy mode off (that toggle hides amounts,
// it isn't meant to guard credentials).
const SECRET_SETTING_KEY_PATTERN = /(API_KEY|_TOKEN|_SECRET)$|^AI_JSON$/i;

function isSecretSettingKey(key) {
  return SECRET_SETTING_KEY_PATTERN.test(key);
}

// --- The JSON rows shared with Health -------------------------------------------
//
// The AI settings and the profile, as Health keeps them in the same sheet: { key: its place in the
// row's JSON }. The app still reads each by its own key. What Ledger doesn't know, such as Health's
// vision model and height, stays in the JSON.
const SHARED_SETTING_ROWS = {
  AI_JSON: {
    AI_PROVIDER: 'provider',
    GROQ_API_KEY: 'groq.api_key',
    GROQ_MODELS: 'groq.models',
    OPENROUTER_API_KEY: 'openrouter.api_key',
    OPENROUTER_MODELS: 'openrouter.models',
  },
  PROFILE_JSON: { BIRTH_DATE: 'birth_date' },
};

const sharedRowOf = (key) => Object.keys(SHARED_SETTING_ROWS).find((row) => Object.hasOwn(SHARED_SETTING_ROWS[row], key));

// Spreads those rows over their keys. A sheet from before them has a row per key, read as it is.
function expandSharedSettings(settings) {
  Object.entries(SHARED_SETTING_ROWS).forEach(([row, places]) => {
    const json = parseJsonObject(settings[row]);
    if (!json) return;
    Object.entries(places).forEach(([key, place]) => {
      const value = place.split('.').reduce((part, name) => part?.[name], json);
      if (value !== undefined && value !== '') settings[key] = typeof value === 'object' ? JSON.stringify(value) : value;
    });
  });
  return settings;
}

// The row's text with each of its keys in `values` put in its place; a blank one leaves it.
function sharedRowJson(row, values, saved) {
  const json = parseJsonObject(saved[row]) ?? {};
  if (saved[row] && !parseJsonObject(saved[row])) {
    throw new Error(`${row} in the Setting tab isn't valid, so nothing was saved. Restore it from the sheet's version history.`);
  }
  Object.entries(SHARED_SETTING_ROWS[row]).filter(([key]) => Object.hasOwn(values, key)).forEach(([key, place]) => {
    const names = place.split('.');
    const last = names.pop();
    const value = String(values[key] ?? '').trim();
    if (value) names.reduce((part, name) => (part[name] ??= {}), json)[last] = parseJsonObject(value) ?? value;
    else delete names.reduce((part, name) => part?.[name], json)?.[last];
  });
  return JSON.stringify(json);
}

// Once: each key's own row goes in the JSON, and is deleted when that has read back whole.
async function mergeSharedSettings() {
  const rowOf = (key) => allSettingRows.find((setting) => setting.key.trim() === key);
  for (const [row, places] of Object.entries(SHARED_SETTING_ROWS)) {
    const old = Object.keys(places).filter(rowOf);
    const saved = savedSettings();
    if (!old.length || (saved[row] && !parseJsonObject(saved[row]))) continue;
    if (old.some((key) => saved[key])) {
      const json = sharedRowJson(row, saved, saved);
      if (json !== rowOf(row)?.value) {
        const line = [row, json, rowOf(row)?.notes || settingDefaultNote(row)];
        if (rowOf(row)) await updateValues(settingRange(`A${rowOf(row).row}:C${rowOf(row).row}`), [line], 'RAW');
        else await appendValues(SETTINGS_PANEL_RANGE, [line], 'RAW');
        await refreshSettingsList(true);
        if (rowOf(row)?.value !== json) throw new Error(`${row} didn't save. Your settings are as they were.`);
      }
      await removeSettingRows(old);
    }
  }
}

// --- The page: a box per setting, a card per subject, one 💾 ---------------------

const SETTING_KEY_LINKS = {
  GROQ_API_KEY: 'https://console.groq.com/keys',
  OPENROUTER_API_KEY: 'https://openrouter.ai/keys',
  TWELVE_DATA_API_KEY: 'https://twelvedata.com/account/api-keys',
  ALPHA_VANTAGE_API_KEY: 'https://www.alphavantage.co/support/#api-key',
  FINNHUB_API_KEY: 'https://finnhub.io/dashboard',
};

// The cards after AI's. `fallback` is what a blank box means. Not here: Recurring's list
// and Amounts have their own controls, and Insight's answer is the app's.
const SETTING_CARDS = [
  ['Stock Price', [
    { key: 'TWELVE_DATA_API_KEY', name: 'Twelve Data key', title: 'For US stock prices, symbol search and the USD/CAD rate' },
    { key: 'ALPHA_VANTAGE_API_KEY', name: 'Alpha Vantage key', title: 'For TSX and TSXV stocks' },
    { key: 'FINNHUB_API_KEY', name: 'Finnhub key', title: 'For company news on Stock' },
  ]],
  ['Market', [
    { key: 'MARKET_RISK_PCT', name: 'Risk per trade', unit: '%', fallback: '1', title: 'Share of your Investment accounts risked on one trade (Position Size)' },
    { key: 'MARKET_ATR_MULT', name: 'Trailing stop', unit: '× ATR', fallback: '4', title: 'Distance below the 22-day highest close, in ATR14s' },
    { key: 'MARKET_RISK_FREE_PCT', name: 'Risk-free rate', unit: '% a year', fallback: '0', title: 'For Sharpe and Sortino' },
    { key: 'PORTFOLIO_WRITE_MARKET_VALUE', name: 'Market Value', choices: { 0: 'Typed by hand', 1: 'Updated from Portfolio' }, title: "Shows Portfolio's 🔄 Update Market Value" },
  ]],
  ['Personal', [
    { key: 'BIRTH_DATE', name: 'Birth date', type: 'date', title: 'Travel counts days per country from it' },
    { key: 'TAX_RATE_PCT', name: 'Sales tax', unit: '%', fallback: '13', title: 'Added to Amount on the transaction form' },
  ]],
];

// Something typed and not saved: a refresh leaves the boxes alone.
let settingBoxesEdited = false;

function renderSettingBoxes() {
  ['setting-boxes', 'setting-save-btn'].forEach((id) => { document.getElementById(id).hidden = settingsSheetMissing; });
  if (!settingBoxesEdited) fillSettingBoxes();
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

// One line: name, box, unit (text or elements).
function settingBoxRow({ name, unit = '', title }, control) {
  const row = document.createElement('label');
  row.className = 'setting-box-row';
  row.title = title;
  const unitCell = document.createElement('span');
  unitCell.append(...[unit].flat());
  row.append(Object.assign(document.createElement('span'), { textContent: name }), control, unitCell);
  return row;
}

// `dataset.saved` is what the box opened with, so only changes are written.
function settingBox(value, { choices, type = 'text', fallback = '' } = {}) {
  const box = document.createElement(choices ? 'select' : 'input');
  if (choices) {
    box.append(...Object.entries(choices).map(([id, label]) => new Option(label, id)));
    box.value = Object.hasOwn(choices, value) ? value : Object.keys(choices)[0];
  } else {
    // Amounts off hides every value here too.
    Object.assign(box, { type: privacyMode ? 'password' : type, autocomplete: 'off', spellcheck: false, placeholder: fallback, value: value ?? '' });
  }
  box.dataset.saved = box.value;
  return box;
}

// A key's box, hidden until 👁️, with where to get one.
function secretKeyRow({ key, name, title }, saved) {
  const box = settingBox(saved[key]);
  box.dataset.key = key;
  const reveal = Object.assign(document.createElement('button'), { type: 'button', className: 'btn' });
  const show = (shown) => {
    box.type = shown ? 'text' : 'password';
    reveal.textContent = shown ? '🙈' : '👁️';
    reveal.title = shown ? 'Hide' : 'Show';
    reveal.setAttribute('aria-label', `${reveal.title} ${name}`);
  };
  show(false);
  reveal.addEventListener('click', () => show(box.type === 'password'));
  const link = Object.assign(document.createElement('a'), { href: SETTING_KEY_LINKS[key], target: '_blank', rel: 'noopener', textContent: 'get a key' });
  return settingBoxRow({ name, title, unit: [reveal, ' ', link] }, box);
}

function settingRow(field, saved) {
  if (isSecretSettingKey(field.key)) return secretKeyRow(field, saved);
  const box = settingBox(saved[field.key], field);
  box.dataset.key = field.key;
  if (!field.choices && !field.type) {
    box.inputMode = 'decimal';
    Object.assign(box.dataset, { number: field.name });
  }
  return settingBoxRow(field, box);
}

function aiSettingRows(saved) {
  const savedProvider = String(saved.AI_PROVIDER ?? '').trim().toLowerCase();
  const provider = settingBox(savedProvider, { choices: Object.fromEntries(Object.entries(AI_PROVIDERS).map(([id, { name }]) => [id, name])) });
  // The raw saved value, so a missing or unknown one is written on 💾.
  Object.assign(provider.dataset, { key: 'AI_PROVIDER', saved: savedProvider });
  const rows = Object.entries(AI_PROVIDERS).flatMap(([id, { name, keySetting, modelsSetting }]) => {
    const model = settingBox(parseJsonObject(saved[modelsSetting])?.text);
    model.dataset.models = modelsSetting;
    const lines = [
      secretKeyRow({ key: keySetting, name: 'API key', title: "For Insight and Stock's AI reads" }, saved),
      settingBoxRow({ name: 'Text model', title: `Writes the AI's answers. The model's id, as ${name} lists it` }, model),
    ];
    lines.forEach((row) => { row.dataset.provider = id; });
    return lines;
  });
  // Only the chosen provider's boxes show; the other's stay as saved.
  const showChosen = () => rows.forEach((row) => { row.hidden = row.dataset.provider !== provider.value; });
  provider.addEventListener('change', showChosen);
  showChosen();
  return [settingBoxRow({ name: 'AI provider', title: "Who answers Insight and Stock's AI reads" }, provider), ...rows];
}

function fillSettingBoxes() {
  settingBoxesEdited = false;
  const saved = savedSettings();
  const cards = [['AI', aiSettingRows(saved)], ...SETTING_CARDS.map(([title, fields]) => [title, fields.map((field) => settingRow(field, saved))])];
  document.getElementById('setting-boxes').replaceChildren(...displayCards(saved[DISPLAY_KEY] ?? ''), ...cards.map(([title, rows]) => {
    const card = document.createElement('div');
    card.className = 'panel-section card setting-card';
    card.append(Object.assign(document.createElement('h3'), { textContent: title }), ...rows);
    return card;
  }));
}

async function saveSettingBoxes() {
  clearFieldError('setting-status');
  const saved = savedSettings();
  const values = {};
  try {
    document.querySelectorAll('#setting-boxes .setting-box-row :is(input, select)').forEach((box) => {
      const typed = box.value.trim();
      const { key, models, number } = box.dataset;
      if (typed === box.dataset.saved) return;
      if (number && !(Number(typed) >= 0)) throw new Error(`${number} must be a number, 0 or more.`);
      if (key) {
        values[key] = typed;
        return;
      }
      // Any other model in the row (Health's "vision", same sheet) is kept.
      const { text, ...others } = parseJsonObject(saved[models]) ?? {};
      const next = typed ? { text: typed, ...others } : others;
      values[models] = Object.keys(next).length ? JSON.stringify(next) : '';
    });
    const display = readDisplayCards();
    if (display !== (saved[DISPLAY_KEY] ?? '')) values[DISPLAY_KEY] = display;
    if (Object.keys(values).length) await saveSettingValues(values);
    applySavedDisplay();
    fillSettingBoxes();
    showToast('Saved');
  } catch (err) {
    showFieldError('setting-status', err.message);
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
  if (sharedRowOf(key)) {
    showFieldError('setting-form-error', `${key} is part of ${sharedRowOf(key)} now: change it there.`);
    return;
  }
  if (!isLedgerSettingKey(key)) {
    showFieldError('setting-form-error', `${key} isn't a setting Ledger uses.`);
    return;
  }

  // Trimmed: a stray trailing Enter in the multi-line box would be saved ("male\n").
  const typedValue = document.getElementById('setting-value').value.trim();
  if (([INSIGHT_FINANCE_KEY, DISPLAY_KEY].includes(key) || SHARED_SETTING_ROWS[key]) && typedValue && !parseJsonObject(typedValue)) {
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
    applySavedDisplay();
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
  AI_JSON: 'The AI provider with each one\'s API key and models, shared with Health',
  ALPHA_VANTAGE_API_KEY: 'Alpha Vantage API key for Market prices and news',
  FINNHUB_API_KEY: 'Finnhub API key for Market quotes and news',
  INSIGHT_FINANCE_JSON: 'Insight\'s last finance answer and when it was generated',
  LEDGER_DISPLAY_JSON: 'Which cards and icons Ledger\'s home page shows, and the icons\' order, saved by Setting',
  RECURRING_EXPENSES: 'Expenses tracked on Finance → Recurring (JSON), Description → {category, kind}, e.g. {"Home Rent":{"category":"Housing","kind":"alert"}}: alert = reminder 2 days before, restock = buy-by date; ➕ there or 🔁 on a transaction adds one',
  PROFILE_JSON: 'Your birth date, which Travel counts days per country from, and what Health keeps about you',
  SHOW_AMOUNTS: '1 shows amounts; 0 turns on privacy mode, masking amounts',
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

  // A shared row's keys go in its JSON, the rest in their own rows.
  const saved = savedSettings();
  const rows = Object.fromEntries(Object.entries(values).filter(([key]) => !sharedRowOf(key)));
  new Set(Object.keys(values).map(sharedRowOf).filter(Boolean)).forEach((row) => { rows[row] = sharedRowJson(row, values, saved); });

  Object.entries(rows).forEach(([key, value]) => {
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

  const writtenKeys = new Set(Object.keys(rows));
  await reloadSettingsAfterWrite(() => allSettingRows.filter((r) => writtenKeys.has(r.key)).map((r) => r.row));
}

// Keys the app no longer reads. Any row still holding one is deleted on load.
const RETIRED_SETTING_KEYS = ['SHOW_BLOCKS', 'SHOW_BULBS'];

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

const removeRetiredSettings = () => removeSettingRows(RETIRED_SETTING_KEYS);

async function removeSettingRows(keys) {
  if (settingsSheetId === null || !allSettingRows.some((setting) => keys.includes(setting.key.trim()))) return;
  // Read again, for the rows' numbers as they are now.
  await refreshSettingsList(true);
  const rows = allSettingRows
    .filter((setting) => keys.includes(setting.key.trim()))
    .map((setting) => setting.row)
    // Bottom-up, so each deletion leaves the rows still to delete where they were.
    .sort((a, b) => b - a);
  if (!rows.length) return;
  await batchUpdate(rows.map((row) => sheetRowDeleteRequest(settingsSheetId, row)));
  console.info(`[settings] removed rows no longer read: ${keys.join(', ')}`);
  await refreshSettingsList(true);
}
