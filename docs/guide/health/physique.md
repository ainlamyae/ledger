# Health — Physique

[Docs](../../README.md) › Guide › Health

Physique is the daily log: one row per day holding body mass, sleep, food and workout, which every Health page reads.

## At a glance

- **Address:** `/health/physique/`; a day opens at `/health/physique/<date>/`.
- **One row per day:** saving onto a day already logged merges into it instead of adding a second row.
- **🧮 Calculate:** prices Consumption and Workout into calories, macros, TEF, duration and burn.
- **Patterns:** dateless template rows; 🔁 and 📅 switch a row between day and Pattern, 📋 Duplicate copies one into a real day.
- **Stored, not recalculated:** Sleep, Deprivation and the day's BMR and body-mass figures are worked out once and saved.

## What it shows

- **Log table:** 28 days per page, newest first, plus every Pattern row at the top of each page.

| Column | Meaning |
|---|---|
| Date | The day; 🔁 for a Pattern (hover says so) |
| m | Body mass (kg) |
| S | Hours slept (hover for bed and wake times) |
| SD | Sleep Deprivation Effect (kcal) |
| TEI | Total Energy Intake (kcal) |
| Pro, DF, Fat, Crb | Protein, dietary fiber, fat, carbohydrate (g) |
| TEF | Thermic effect of food (kcal) |
| Dur | Active minutes |
| AEE | Activity Energy Expenditure (kcal) |

- **Today's row:** tinted green.
- **Log form:** three dropdowns, all open on today's form; Consumption is also open on a future day and on a Pattern, which shows only Consumption; past days start collapsed.
  - **Day:** Date, Body Mass, Bed, Wake; the sleep duration updates live as you type.
  - **Consumption:** one food per line, with ingredient names suggested from Nutrition as you type.
  - **Workout:** one exercise per line, with names suggested from the Activity tab, keeping the amount (`36x row` → `36x Seated Row machine`).
- **Consumption Breakdown:** each food's Amount, Cal, Pro, DF, Fat, Crb and TEF, a Total row, and a source column.
  - **Source:** ✅ for a Nutrition match; otherwise `USDA` or `AI estimate (offline)`, with 💾 to save it to Nutrition and ✏️ to fix it first.
- **Workout Breakdown:** each exercise's Amount, MET, Dur and Cal, a Total row, and a source column.
  - **Source:** ✅ for an Activity match; **AI** for an AI-estimated MET (💾 save, ✏️ fix first); **Default** for MET 3.5.
- **Desire row:** on today's form only, under each Total, the day's desired figures.
- **Summary:** the Status card's rows worked out from the open form: m, m̄, Δm, BMI, Pro, DF, Fat, Crb, TEI, TEF, AEE, SD, BMR, M, D, Δm′.
  - **Columns:** Name, Amount, Desire, Remain (Desire − Amount, blank once met), Unit and a ✅/❌ mark.
  - **Δm′:** both Amount and Desire are D's in grams (÷ 7700 kcal/kg), so the row always reads as D does.
- **🧬 Micronutrients:** a day's real nutrient totals: Nutrient, Amount, Supp / day, Ideal / day, then the unit once.

## Actions

- **📝 Log:** opens a blank day form.
- **📍 Today:** opens today's row, or a new form dated today.
- **🧬 (header):** nutrient totals over a range (1d, 1w default, 1m, 3m, 6m, 1y, All), with Total (period), Avg / day, Supp / day, Ideal / day and the unit once at the end.
- **Row actions:** ✏️ Edit, 📋 Duplicate, 🧬 Micronutrients, 🗑️ Delete.
- **📷 Scan:** pick a meal photo; the AI lists the foods with portions, appends them to Consumption and runs Calculate.
- **🧬 (form):** the day's Micronutrients view; the day must be saved first.
- **🧮 Calculate:** prices both text boxes and tidies them.
  - **One click:** it repeats until the text stops changing, so a second click changes nothing.
  - **Consumption:** merges duplicate lines, sorts by calories (highest first) and capitalizes names; uncombined lines stay as written.
  - **Merged lines:** their priced rows are summed, never looked up again (`50g Rice` twice → one `100g Rice` row at both rows' kcal).
  - **Workout:** merges lines for the same exercise and unit, sorts by burn and title-cases names; a line it can't read stays as typed and is named in the toast.
  - **Unknown foods:** priced from USDA, else by the AI; unknown exercises get an AI-estimated MET.
  - **Emptied Consumption:** clears the Breakdown and the totals it wrote; totals typed without a Breakdown stay.
  - **Toast:** one line, ⚠️ warnings first, then the rest (`🔗 1 combined.`, `2 new.`), and `♻️ 4 reused.` last.
- **Form buttons:** 📷 🔁 🧬 🧮 💾 ❌ (📅 in 🔁's place on a Pattern).
- **🔁 Make Pattern:** beside 📷 on a day; hides Date, Body Mass, Sleep and Workout. It saves nothing: 💾 then writes the same row as a Pattern.
- **📅 Make Day:** in 🔁's place on a Pattern; brings them back (Date today). It saves nothing: 💾 then writes the same row as a day.
  - **❌ without saving** leaves the row as it was; to keep both, 📋 Duplicate first.
- **💾 Save:** writes the day (or the open Pattern); on a day already logged, the first Save merges that row into the form and the second commits.
- **Bulk 🧮 Calculate:** tick rows and it appears left of 🧬 📍 📝 in the bottom bar; recalculates those days at once, reusing priced lines, as one undo.
  - **Same as the form:** same settled result, one AI call for every unknown exercise, and workouts skipped until the Activity catalogue has loaded.
- **Search:** filters by date, consumption, breakdown or workout.

## Rules & calculations

- **Scaling groups:** wrap lines in `( … )/n` or `( … )*n` to share or multiply a portion; Calculate writes back the scaled lines.
- **Line sums:** `+ - * /` (or `×`) on one food's line work out first: `300-100g Chicken` and `300g Chicken - 100g Chicken` both become `200g Chicken`; mixed weights add in grams. A result of 0 or less, or two different foods, stays as typed.
- **Split amounts** (`4/3g Onion` or a group): rounded so one step hides at most 2 kcal (`CONSUMPTION_ROUNDING_KCAL`): `1g Onion`, `1.5g Oil`, `0.33x Egg`; 1 decimal for a food not in Nutrition, and never down to 0.
- **Amounts in grams:** a counted food is stored by its Nutrition gram figure (`31g (1 scoop)` → `31g`).
- **Consumption is the reference:** Calculate first lines the Breakdown up with it, so each row's amount is the line's.
  - **Typed weight:** `5g Coffee` is 5 g, never the AI's guess of a cup, nor 5 servings of a counted row (`200g Egg` on `50g (1x)` is 200 g).
  - **Nutrition units:** a unit the Nutrition Amount names counts servings (`2 cup Coffee` on `5g (1cup)` is 10 g).
  - **Bare number:** on a counted row it is that many (`3 eggs` → `3x Eggs`), whatever the AI counted.
  - **Typed macros:** `100kcal 5p Bar` stays as typed; those numbers stand on every re-run, and beat the Nutrition row's fiber, fat and carbs.
  - **✅ rows:** repriced from Nutrition as it is now, so an edited food updates every recalculated day; an anchored line keeps its kcal and gets new grams.
- **Pricing:** other lines keep their saved numbers (rescaled to the line's grams) until their text changes; a food added to Nutrition later turns ✅ on the next Calculate.
- **AI pairing:** each AI food is matched to your line by name, not by position, so a reordered reply can't swap amounts.
- **Total:** Calories In is the sum of the rows shown, so it never shifts by 1 on a re-run.
- **Burn:** each day uses its own body mass, else the latest earlier one.
- **Duration:** active time only; rest and transitions are left out.
- **Patterns:** save Date, Body Mass, Bed, Wake, Workout, Duration and AEE blank, and never show in charts or Insight.
- **Stored figures:** a changed profile or BMR setting rewrites every day's figures in one request.
- **Short of desire:** saving today while Δm′ is short says by how many grams in the Saved toast, and briefly tints its Summary row.
- **Confetti:** saving today's body mass closer to the healthy body mass than the last reading drops confetti.
- **Formulas:** see [Health formulas](../../reference/health-formulas.md).

## Data

- **Physique tab:** Date, Body Mass, Derived, Bed, Wake, Sleep, Deprivation, Consumption, Breakdown, TEI, Protein, Dietary Fiber, Fat, Carbohydrate, TEF, Workout, Duration, AEE.
  - **Matched by header name,** so you can reorder columns; your own extra columns and formulas are never touched.
  - **Derived:** JSON of the day's BMR_mif, BMR_kat, BMR_cal, BMR_adp and m, BMI, m_avg, m_d.
- **Nutrition and Activity tabs:** looked up by Calculate.
- **Browser:** AI exercise guesses are kept in `localStorage` (`ledger_activity_guesses`).
- **Columns in full:** see [Data model](../../reference/data-model.md).

## Code

| File | Role |
|---|---|
| `assets/script/health-physique.js` | Table, form, save, stored figures, micronutrient views |
| `assets/script/health-physique-breakdown.js` | Consumption pricing and tidy-up |
| `assets/script/health-physique-estimator.js` | USDA and AI food estimates |
| `assets/script/health-activity-estimator.js` | AI exercise estimates |

## Related

- [Today](today.md): today's figures from this log.
- [Nutrition](nutrition.md) and [Activity](activity.md): the catalogues Calculate reads.
- [Insight](insight.md): the Micronutrient mode uses the same nutrient tables.
