// Temporary ingredients: Physique Breakdown items priced by USDA or the AI that no
// Nutrition row backs. Listed tinted in Nutrition's table; Save, Swap and Delete
// rewrite every saved day (and Pattern) that logged them. Swap is for saved ones too.

// Priced by USDA or the AI, at least in part.
function isEstimatedItem(item) {
  return String(item.source || '').split(' + ').some((s) => !NUTRITION_TABLE_SOURCE_LABELS.includes(s));
}

// Rebuilt only when either tab was re-read.
let temporaryNutritionCache = { physique: null, nutrition: null, entries: [] };

// One table entry per unsaved food, figures from its latest day.
function temporaryNutritionEntries() {
  const cache = temporaryNutritionCache;
  if (cache.physique === allPhysiqueEntries && cache.nutrition === allNutritionEntries) return cache.entries;

  const byName = new Map();
  [...allPhysiqueEntries].sort((a, b) => b.date.localeCompare(a.date)).forEach((p) => {
    parsePhysiqueBreakdown(p.breakdown).forEach((item) => {
      if (!item?.name || !isEstimatedItem(item) || findNutritionEntry(item.name)) return;
      const key = foldTrailingS(item.name.trim().toLowerCase());
      if (!byName.has(key)) byName.set(key, temporaryNutritionEntry(item));
      byName.get(key).days.add(p.date || 'a Pattern');
    });
  });
  const entries = [...byName.values()];
  temporaryNutritionCache = { physique: allPhysiqueEntries, nutrition: allNutritionEntries, entries };
  return entries;
}

// Shaped like a Nutrition row with no `row`, so the form opens it as an Add.
function temporaryNutritionEntry(item) {
  const from = item.newRow ?? {
    amount: String(item.amount || '').replace(/^×(.+)$/, '$1x'),
    calories: item.calories,
    protein: item.protein,
    fiber: item.fiber,
    fat: item.fat,
    carb: item.carbohydrate,
  };
  return {
    row: null,
    temporary: true,
    item,
    days: new Set(),
    group: '',
    name: item.name,
    amount: from.amount,
    calories: from.calories ?? null,
    protein: from.protein ?? null,
    ...newRowOptionalMacros(from),
    tef: null,
    verified: false,
    proteinPercent: null,
    micronutrients: '',
  };
}

// "2026-12-25, 2026-12-20", or past MAX_LISTED_DAYS the count and range.
const MAX_LISTED_DAYS = 5;
function loggedDaysText(days) {
  const all = [...days];
  if (all.length <= MAX_LISTED_DAYS) return all.join(', ');
  const dates = all.filter((d) => ISO_DATE_SLUG.test(d)).sort();
  const pattern = dates.length < all.length ? ' and a Pattern' : '';
  return `${dates.length} days (${dates[0]} to ${dates.at(-1)})${pattern}`;
}

function temporaryNutritionTooltip(n) {
  return `Not saved to Nutrition — priced by ${n.item.source}, logged on ${loggedDaysText(n.days)}`;
}

function openTemporaryNutritionForm(n) {
  openNutritionForm(n, () => linkSavedTemporary(n.name, document.getElementById('nutrition-name').value.trim()));
}

// "×2" / "45g" and a name as a Consumption line.
function breakdownItemLine(amount, name) {
  return `${String(amount || '').replace(/^×(.+)$/, '$1x')} ${name}`.trim();
}

// Whether a Breakdown item is this food: a saved row's by lookup, else by name.
function isLoggedItemOf(n, item) {
  if (!item?.name) return false;
  if (n.row) return findNutritionEntry(item.name)?.row === n.row;
  return isEstimatedItem(item) && nutritionNamesMatch(item.name, n.name);
}

// Runs change(item) on every logged item of `n`: a new item, or null to remove it.
// Its Consumption line, the Breakdown and the day totals follow.
async function rewriteLoggedDays(n, change) {
  const { name } = n;
  await refreshPhysique();
  const edits = allPhysiqueEntries.map((p) => {
    const lines = p.consumption.split('\n');
    let touched = false;
    const items = parsePhysiqueBreakdown(p.breakdown).flatMap((item) => {
      if (!isLoggedItemOf(n, item)) return [item];
      const next = change(item);
      if (next === item) return [item];
      touched = true;
      let at = lines.findIndex((line) => line.trim() === item.noteLine);
      if (at === -1) at = lines.findIndex((line) => nutritionNamesMatch(extractIngredientName(line), name));
      if (at !== -1) lines.splice(at, 1, ...(next ? [next.noteLine] : []));
      return next ? [next] : [];
    });
    if (!touched) return null;

    // Before the JSON: it adds each item's macros and TEF.
    const figures = breakdownDayFigures(items);
    const { calories, protein } = breakdownTotals(items);
    const day = {
      ...physiqueDayCopy(p),
      fiber: null, fat: null, carbohydrate: null, tef: null,
      ...figures,
      consumption: lines.join('\n'),
      breakdown: breakdownToJson(items),
      caloriesIn: items.length ? calories : null,
      proteinIn: items.length ? protein : null,
    };
    return { row: p.row, day, snapshot: physiqueDayCopy(p) };
  }).filter(Boolean);

  const succeeded = [];
  const results = await Promise.allSettled(edits.map(async (e) => {
    await writePhysiqueRow(e.row, e.day);
    succeeded.push({ row: e.row, values: e.snapshot });
  }));
  if (edits.length) await refreshPhysique(true);
  return { succeeded, failed: results.filter((r) => r.status === 'rejected').length };
}

function showLoggedRewrite(message, { succeeded, failed }) {
  const failedNote = failed ? `, ${failed} failed` : '';
  showUndoToast(
    `${message} in ${succeeded.length} Physique day${nutritionPluralS(succeeded.length)}${failedNote}.`,
    succeeded.length ? () => restorePhysiqueSnapshots(succeeded) : null,
    failed > 0,
  );
}

// After 💾: the logged items take the new row's name and figures, so they read ✅.
async function linkSavedTemporary(oldName, savedName) {
  const entry = findNutritionEntry(savedName);
  if (!entry) return;
  try {
    const { failed } = await rewriteLoggedDays({ name: oldName }, (item) => {
      let noteLine = item.noteLine || breakdownItemLine(item.amount, item.name);
      if (entry.name !== item.name) {
        const { rest } = stripLeadingIngredientTokens(noteLine);
        noteLine = noteLine.slice(0, noteLine.length - rest.length) + entry.name;
      }
      const linked = { ...item, name: entry.name, source: NUTRITION_TABLE_SOURCE_LABEL, newRow: null, noteLine };
      return matchBreakdownToLine(linked, noteLine);
    });
    if (failed) throw new Error(`${failed} day${nutritionPluralS(failed)} not written`);
  } catch (err) {
    alert(`"${entry.name}" is in Nutrition, but Physique wasn't fully updated: ${err.message}`);
  }
}

// --- Swap: the same calories of another ingredient -----------------------

// A food's latest logged item and every day it's on; item null when never logged.
function nutritionLog(n) {
  if (n.temporary) return { item: n.item, days: n.days };
  let latest = null;
  const days = new Set();
  [...allPhysiqueEntries].sort((a, b) => b.date.localeCompare(a.date)).forEach((p) => {
    const item = parsePhysiqueBreakdown(p.breakdown).find((i) => isLoggedItemOf(n, i));
    if (!item) return;
    latest ??= item;
    days.add(p.date || 'a Pattern');
  });
  return { item: latest, days };
}

// Saved and temporary alike, bar the one being swapped.
function swappableNutritionEntries() {
  return [...allNutritionEntries, ...temporaryNutritionEntries()].filter((n) => n.calories > 0
    && !nutritionNamesMatch(n.name, nutritionFormEntry.name)
    && (parseGramsFromAmount(n.amount) ?? parseCountFromAmount(n.amount)) > 0);
}

// `item` as the amount of `entry` holding its calories, in grams when the row has
// them; null when there are none to match. A temporary `entry` stays temporary.
function swappedBreakdownItem(item, entry) {
  const grams = parseGramsFromAmount(entry.amount);
  const basis = grams ?? parseCountFromAmount(entry.amount);
  const eaten = roundPlaces((item.calories / entry.calories) * basis, grams !== null ? 1 : 2);
  if (!(eaten > 0)) return null;

  const amount = grams !== null ? `${eaten}g` : `×${eaten}`;
  const swapped = {
    ...scaledBreakdownRow(item, amount, entry, eaten / basis, BREAKDOWN_MACRO_KEY),
    name: entry.name,
    source: entry.temporary ? entry.item.source : NUTRITION_TABLE_SOURCE_LABEL,
    noteLine: breakdownItemLine(amount, entry.name),
    newRow: entry.temporary ? entry.item.newRow ?? null : null,
  };
  delete swapped.tef; // the old food's
  return swapped;
}

// The listed choices, by <li> index.
let nutritionSwapChoices = [];

function setupNutritionSwap() {
  const field = document.getElementById('nutrition-swap-name');
  document.getElementById('nutrition-swap-btn').addEventListener('click', () => {
    const box = document.getElementById('nutrition-swap');
    box.hidden = !box.hidden;
    if (box.hidden) return;
    if (!nutritionLog(nutritionFormEntry).item) {
      box.hidden = true;
      showFieldError('nutrition-form-error', `"${nutritionFormEntry.name}" isn't on any Physique day, so there's nothing to swap.`);
      return;
    }
    renderNutritionSwapChoices();
    box.scrollIntoView({ block: 'center' });
  });
  field.addEventListener('input', renderNutritionSwapChoices);
  // Enter would submit the form, i.e. save the ingredient.
  field.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
  document.getElementById('nutrition-swap-choices').addEventListener('click', (e) => {
    const item = e.target.closest('li');
    if (item) swapNutrition(nutritionSwapChoices[Number(item.dataset.index)]);
  });
}

function resetNutritionSwap(entry) {
  document.getElementById('nutrition-swap-btn').hidden = !(entry?.temporary || entry?.row);
  document.getElementById('nutrition-swap').hidden = true;
  document.getElementById('nutrition-swap-name').value = '';
}

// Every match, each with the amount that would replace the latest logged one.
function renderNutritionSwapChoices() {
  const { item } = nutritionLog(nutritionFormEntry);
  const query = document.getElementById('nutrition-swap-name').value.trim().toLowerCase();
  const list = document.getElementById('nutrition-swap-choices');
  nutritionSwapChoices = swappableNutritionEntries()
    .filter((n) => n.name.toLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  list.replaceChildren(...nutritionSwapChoices.map((n, i) => {
    const swapped = swappedBreakdownItem(item, n);
    const li = document.createElement('li');
    li.dataset.index = String(i);
    li.textContent = [
      n.name,
      swapped ? `${swapped.amount} · ${swapped.calories} kcal` : '',
      n.temporary ? 'not saved' : '',
    ].filter(Boolean).join(' · ');
    return li;
  }));
  list.hidden = !list.children.length;
}

async function swapNutrition(entry) {
  const old = nutritionFormEntry;
  if (!entry || !old) return;
  const { item, days } = nutritionLog(old);
  const swapped = swappedBreakdownItem(item, entry);
  const example = swapped
    ? ` ${breakdownItemLine(item.amount, item.name)} (${item.calories} kcal) becomes ${swapped.noteLine} (${swapped.calories} kcal).`
    : '';
  // Cancel leaves the list open for another pick.
  if (!confirm(`Swap "${old.name}" for "${entry.name}" on: ${loggedDaysText(days)}?${example}`)) return;
  document.getElementById('nutrition-swap').hidden = true;
  if (!(await ensureAccessToken())) return;
  showToast(`Swapping "${old.name}"…`);
  try {
    // A 0 kcal item has no equal amount, so it stays.
    const result = await rewriteLoggedDays(old, (logged) => swappedBreakdownItem(logged, entry) ?? logged);
    if (!result.succeeded.length && !result.failed) {
      showFieldError('nutrition-form-error', `"${old.name}" has no calories to match, so it can't be swapped.`);
      return;
    }
    if (result.succeeded.length) closeNutritionForm();
    showLoggedRewrite(`"${old.name}" swapped for "${entry.name}"`, result);
  } catch (err) {
    showFieldError('nutrition-form-error', err.message);
  }
}

async function deleteTemporaryNutrition(n) {
  await confirmAndDelete(
    `"${n.name}" isn't in Nutrition, so deleting it removes it from Consumption on: ${loggedDaysText(n.days)}. Those days' totals drop with it. Delete?`,
    async () => showLoggedRewrite(`"${n.name}" deleted`, await rewriteLoggedDays(n, () => null)),
    "Couldn't delete ingredient",
  );
}
