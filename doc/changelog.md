# Changelog

[← Back to README](../README.md)

Every commit, newest first, with the version it produced (see [Versioning](development/versioning.md)); major and minor releases in bold. Rewritten on every commit by the post-commit hook (`script/version.cjs`); the newest row reads *(this commit)* until the next commit fills in its id.

| Commit | Version | Changes |
|---|---|---|
| (this commit) | 5.6.2 | chore(cache): raise the file version to 4 |
| `b7de5ec` | 5.6.1 | fix(serve): keep the browser from storing local files |
| `41a7676` | **5.6.0** | feat(home): add the month's figures and category ring to the Summary card |
| `8e083a8` | 5.5.2 | chore(cache): raise the file version to 3 |
| `564878e` | 5.5.1 | style(chart): simplify the Chart page's charts |
| `29279c5` | **5.5.0** | feat(nav): move Setting to the right of the breadcrumb |
| `e41a748` | **5.4.0** | feat(home): fit the icons to the width of the screen |
| `4ec207f` | **5.3.0** | feat(home): redesign the Summary card |
| `f2d60cd` | 5.2.5 | test(copyright): accept LICENSE.md with Windows line endings |
| `d92a10c` | 5.2.4 | fix(account): show the cents in the reconciliation badge |
| `e3040c5` | 5.2.3 | fix(setting): keep the Amounts switch where it was put |
| `e37e956` | 5.2.2 | perf(finance): suggest only the 50 most used matches in transaction boxes |
| `7e91aa4` | 5.2.1 | chore(cache): raise the file version to 2 |
| `61cd277` | **5.2.0** | feat(copyright): add a Copyright page that shows LICENSE.md |
| `0724831` | 5.1.3 | fix(finance): keep the net worth chart still while a page loads |
| `30a1b83` | 5.1.2 | docs: describe the new layout, addresses and settings |
| `8642b0b` | 5.1.1 | test: drive the app in headless Chrome with made-up data |
| `04f32fd` | **5.1.0** | feat(setting): choose the cards and icons on the home page |
| `b0401e2` | 5.0.1 | perf: open pages from the rows last read |
| `7642177` | **5.0.0** | feat(nav)!: replace the section pages with cards on the home page |
| `4909da2` | 4.12.2 | style(ui): use singular names for headings and settings |
| `ac4ea7c` | 4.12.1 | style(nav): use one colour along the breadcrumb |
| `bcfeb86` | **4.12.0** | feat(account): show Account Allocation on the Account page |
| `dc217e5` | **4.11.0** | feat(finance): read Cumulative Net Worth from Statement |
| `b61ee5a` | **4.10.0** | feat(track): remove LeetCode |
| `c56417a` | 4.9.2 | refactor: use singular names for folders and files |
| `63573f3` | 4.9.1 | docs: describe the settings shared with Health |
| `13a0565` | **4.9.0** | feat(settings): share the AI settings and birth date with Health |
| `0edb0c7` | 4.8.1 | docs: update the README and guides for the new layout |
| `580cf34` | **4.8.0** | feat(home): merge the summary into one card |
| `d17e3a0` | **4.7.0** | feat(settings): show every setting in one page of boxes |
| `e5b6386` | **4.6.0** | feat(nav): use icon tiles and a close button on every page |
| `16e7e6c` | **4.5.0** | feat(market): give Watch List, Portfolio and Insight their own section |
| `fff04a2` | **4.4.0** | feat(ui): add glowing icons, a fixed breadcrumb and top messages |
| `617c967` | **4.3.0** | feat(ui): follow the system theme and always show the home cards |
| `bb8ca59` | **4.2.0** | feat(offline): add an opt-in Works offline mode |
| `8d112bf` | 4.1.1 | perf: draw pages when opened and load libraries on demand |
| `8f650f9` | **4.1.0** | feat(settings): edit AI keys in boxes and store the Insight answer as JSON |
| `b52ff8e` | **4.0.0** | feat!: remove the Health section, now a separate app |
| `f55422f` | **3.58.0** | feat(ui): keep the page centred beside the sidebar and match the bottom bar to the cards |
| `5859718` | **3.57.0** | feat(leetcode): separate categories in the problems table with a line |
| `823d8d3` | **3.56.0** | feat(leetcode): replace category cards with a filterable problems table |
| `0f55c94` | **3.55.0** | feat(leetcode): show watched and total video time beside solved counts |
| `e26bce3` | **3.54.0** | feat(nutrition): list unsaved logged foods, swap by calories and show Eaten |
| `8c8b964` | 3.53.3 | fix(physique): keep button emoji visible and soften the shortfall warning |
| `4ac4bb6` | 3.53.2 | fix(nutrition): retry USDA requests that fail at random |
| `767ba04` | 3.53.1 | fix(health): forecast arrival from the rolling average and hold kg/week as a straight line |
| `a4113f7` | **3.53.0** | feat(micronutrients): list nutrients short of their target first |
| `8c60dd9` | 3.52.1 | fix(physique): show the Consumption Breakdown's total grams as a whole number |
| `7575230` | **3.52.0** | feat(physique): open Consumption by default on future days |
| `1a8e721` | 3.51.2 | fix(physique): name the Summary's BMR row by its type |
| `2bc326b` | 3.51.1 | fix(motion): always restore an emoji button after its busy animation |
| `c652f71` | **3.51.0** | feat(auth): renew expired sessions silently with a same-window OAuth redirect |
| `f981617` | **3.50.0** | feat(nav): put the tab bar, page action bar and avatar at the bottom on every width, and give each graded chart series one legend entry |
| `fdef113` | 3.49.1 | fix: size Recurring columns to their text, drop the dialog blur, and list Micronutrients without a target below the ruled ones |
| `a583809` | **3.49.0** | feat(finance): add Recurring with alerts, restock dates and 🔁 tracking |
| `cf7a723` | **3.48.0** | feat(micronutrients): show each row's unit once in a last column |
| `3c279a1` | 3.47.1 | docs(structure): list Consumption line sums under health-physique-breakdown.js |
| `859c7a2` | **3.47.0** | feat(physique): resolve + - * / sums in Consumption lines on Calculate |
| `7588c93` | 3.46.1 | fix(physique): make the breakdown table's TEF total match the Summary |
| `1f71180` | **3.46.0** | feat(nav): mirror hub tiles in the sidebar and fix Calculate's merging, rounding and toast |
| `fe988e0` | 3.45.1 | fix(physique): make Calculate settle in one click, stop weights counting as servings, and match Δm′ to D |
| `988479d` | **3.45.0** | feat(forms): turn Transfer's Pay Off, Work Time's Holiday and Physique's Pattern ticks into buttons |
| `268f470` | 3.44.1 | fix(physique): make Consumption the reference for Calculate, put selection buttons beside the header's, and refactor the touched files Calculate: - A typed weight ("5g Coffee") is the amount eaten, never the AI's guess. - A unit the Nutrition Amount names counts servings ("2 cup Coffee" on   "5g (1cup)" is 10 g, not 480 g). - Reused Breakdown rows take the Consumption line's amount; rows from   Nutrition are repriced from the sheet as it is now, so an edited food   (Coffee 0 -> 2 kcal) updates every recalculated day. |
| `91fe04f` | **3.44.0** | feat(nav): replace Other with a Settings section at /setting/ and colour Watch List as a chart |
| `aeb831e` | **3.43.0** | feat(nav): move Contact under Track, order hub tiles, and give every dated chart one x axis |
| `9504604` | **3.42.0** | feat(finance): build every chart from Transaction, shorten displayed years, and refactor the touched files |
| `c79e61c` | 3.41.2 | style(physique): gray the Consumption Breakdown's Amount column so it doesn't read as calories |
| `e6476c2` | 3.41.1 | fix(forms): parse number fields without eval so the CSP stops rejecting every value |
| `cae8360` | **3.41.0** | feat(security): add a Content-Security-Policy, pin CDN libraries and rewrite the docs |
| `557973f` | 3.40.2 | fix(sheets): make every Google Sheets read and write safe and consistent |
| `314870c` | 3.40.1 | refactor: tidy every script, the stylesheet and index.html, and fix eleven bugs |
| `eb3a9a2` | **3.40.0** | feat(health): seed Tune's τ/s/f from logged history, unify the healthy BMI band, and consolidate the intake charts |
| `5cc7fa1` | **3.39.0** | feat(health): add body-shape checks to tune and stop unasked sign-in popups |
| `7f30e4c` | **3.38.0** | feat(health): add safe pace chart, daily supplements and micronutrient gaps |
| `e311cae` | **3.37.0** | feat(physique): multiply consumption groups and add quick bulk duplicate |
| `35ace1e` | 3.36.1 | fix(physique): give USDA and AI-priced breakdown rows a TEF |
| `1f4f1b9` | **3.36.0** | feat(physique): add a micronutrients page and site map |
| `e871e16` | **3.35.0** | feat(motion): reduce navigation to vertical and sideways slides |
| `c604111` | **3.34.0** | feat(physique): sum amounts in the consumption total row |
| `b974f98` | **3.33.0** | feat(insight): show insight data and AI replies in cards |
| `dc62f58` | **3.32.0** | feat(ui): place every table in a titled card |
| `417e96b` | **3.31.0** | feat(motion): centralise animations and split heatmap by month |
| `478d43c` | **3.30.0** | feat(motion): rebuild motion on spring physics |
| `a58c4fd` | **3.29.0** | feat(motion): add opener-aware motion and unified toast messages |
| `3502b25` | **3.28.0** | feat(leetcode): add a printable Python cheat sheet |
| `59d08f5` | **3.27.0** | feat(nutrition): list top USDA matches when completing a food |
| `0b3f531` | **3.26.0** | feat(charts): show dates in heatmap cells and grade TEF by goal |
| `c8fb310` | **3.25.0** | feat(charts): smooth averages over L_p and redesign leetcode heatmap |
| `ff42c79` | **3.24.0** | feat(charts): simplify body mass dots and use an L_p-day trend |
| `e0f5feb` | **3.23.0** | feat(leetcode): add video links, durations and watch progress |
| `0c1da7b` | **3.22.0** | feat(physique): reorganise the form into labelled cards |
| `9bdc67e` | **3.21.0** | feat(charts): start the calorie trend at an averaged baseline |
| `305f5fc` | **3.20.0** | feat(charts): blend grade colours and add leetcode daily badge |
| `0246dc9` | **3.19.0** | feat(charts): add daily progress heatmap and five-step grading |
| `79113ef` | **3.18.0** | feat(physique): add remain column and colour-coded derived amounts |
| `5af8862` | **3.17.0** | feat(physique): show selected BMR, macro rows and M in derived table |
| `ca1ede9` | 3.16.1 | fix(tune): compute the BMR_avg ratio from today's figures |
| `7e85aab` | **3.16.0** | feat(leetcode): add progress card and responsive heatmap |
| `1810d43` | **3.15.0** | feat(charts): render chart tooltips over the page |
| `b07cccb` | **3.14.0** | feat(charts): add intake chart and optional detail charts |
| `c948cbe` | **3.13.0** | feat(charts): export health and finance charts as PNG |
| `db69ba6` | **3.12.0** | feat(charts): refit health chart axes to visible legend entries |
| `04067f9` | **3.11.0** | feat(tune): add BMR_avg basis and tidy settings and action buttons |
| `278f2ea` | **3.10.0** | feat(health): adopt section-page naming and add chart legends |
| `595d68d` | **3.9.0** | feat(nav): hide breakdown from tiles and title-case workout names |
| `68e278a` | **3.8.0** | feat(tune): add navy body-fat and lean body mass choice |
| `d95fd8c` | **3.7.0** | feat(nav): open contact and settings from the account menu |
| `939819b` | **3.6.0** | feat(activity): price new workout exercises with ai |
| `508f320` | **3.5.0** | feat(nav): let the sidebar hide and colour-code hub tiles |
| `6d933e6` | **3.4.0** | feat(leetcode): add track leetcode page with neetcode roadmap |
| `e2ae988` | **3.3.0** | feat(versioning): generate a changelog and count versions from 0.0.0 |
| `8e965f8` | **3.2.0** | feat(versioning): derive app version from conventional commits |
| `fef9ec8` | **3.1.0** | feat(charts): replace date pickers with range buttons |
| `aaea99b` | **3.0.0** | feat(market)!: add watch list, market and portfolio pages |
| `2083889` | **2.86.0** | feat(activity): merge activity plan into one table with day badges |
| `159a5c2` | **2.85.0** | feat(insight): add ai provider switch and stale-day badges |
| `812323d` | **2.84.0** | feat(tune): lay tune out as four cards with one bmr choice |
| `969c3ed` | **2.83.0** | feat(activity): rename gym to workouts with cardio and neat |
| `25853ae` | 2.82.1 | style(ui): rework footer credit and tune body text size |
| `6b8b09d` | **2.82.0** | feat(track): add track section and apple-style glass look |
| `06f62f2` | **2.81.0** | feat(finance): fire confetti on saving an income transaction |
| `69ea6d7` | **2.80.0** | feat(nutrition): add group field, grams-first amounts and group rotation |
| `e3b3080` | **2.79.0** | feat(physique): add collapsible derived table and calibration ramp-up |
| `db62d5f` | **2.78.0** | feat(ui): show app version in footer and fire confetti on save |
| `1917cd6` | **2.77.0** | feat(physique): add body-mass confetti and rename bmr column to derived |
| `15edb0a` | 2.76.3 | style(ui): use one gap between cards on the home page |
| `d8cfea9` | 2.76.2 | style(ui): use one font family and show charts as cards |
| `9881d42` | 2.76.1 | fix(ui): let tables size to content and stop ios auto-zoom |
| `19c8e60` | **2.76.0** | feat(activity): add gym page with quick logging and unify styles |
| `ee425df` | **2.75.0** | feat(finance): add cumulative net worth glance card |
| `a49884a` | 2.74.3 | refactor(settings): keep a single settings page under other |
| `8fcc11c` | 2.74.2 | fix(physique): store daily mass change in kg/day |
| `1c4ca0e` | 2.74.1 | refactor(physique): store body-mass figures in the bmr cell |
| `74c6a60` | **2.74.0** | feat(physique): store daily mass metrics and the glycogen swing |
| `8fd0889` | 2.73.4 | fix(ui): pin date/time values left on iOS and add a phone footer strip |
| `4afc858` | 2.73.3 | fix(ui): left-align form date and time values; revert footer clearance |
| `093b4f1` | 2.73.2 | fix(health): merge m and m̄ into one Status row and tidy logged rows |
| `fb699d0` | 2.73.1 | fix(ui): fit short pages to the screen and simplify logged Activity rows |
| `abfb0b4` | **2.73.0** | feat(physique): suggest exercise names while typing a Workout |
| `4b0b50e` | 2.72.2 | fix(nav): put page actions at the top and stop breadcrumb slug flashes |
| `ae85aff` | 2.72.1 | style(ui): even out phone bar spacing and fit ingredient columns to text |
| `3abc1cc` | **2.72.0** | feat(car): predict winter changeover on 1 Dec; set hub layout pre-paint |
| `46c424c` | **2.71.0** | feat(nav): add a Ledger tab to the phone tab bar |
| `f80ffb7` | **2.70.0** | feat(ui): add Hide bulbs toggle and lift phone bars above home indicator |
| `25982c6` | 2.69.1 | style(ui): float phone bottom bars as pills and keep emoji buttons white |
| `bf3fac4` | **2.69.0** | feat(ui): add emoji action buttons, tile badges and forms that stay open |
| `00ee229` | **2.68.0** | feat(ui): make every form a page, drop the top bar, limit text colours |
| `bf69df5` | 2.67.1 | fix(nav): root breadcrumbs at Ledger and link every parent level |
| `4abc57a` | **2.67.0** | feat(nav): use one phone bottom bar per page with a close button |
| `366d07d` | 2.66.1 | style(health): make Today the first hub tile and tidy Settings tables |
| `7eec416` | **2.66.0** | feat(health): add Today and Log shortcuts to the Health hub |
| `89735d6` | **2.65.0** | feat(nav): style form pages like block pages and make home tile overview |
| `48c167c` | **2.64.0** | feat(nav): open forms as pages and rename Finance Indicator and Insight |
| `db648e3` | **2.63.0** | feat(nav): split sections into hubs and pages with a wide-screen sidebar |
| `40b2fbc` | **2.62.0** | feat(sheets): batch Sheets reads, share the tab list and add Clear cache |
| `99e8974` | **2.61.0** | feat(settings): add Health Settings and read values from their sheets |
| `5246837` | **2.60.0** | feat(nutrition): order nutrients like Nutrition Facts, rename modes |
| `c07d76e` | 2.59.2 | fix(pwa): retire the service worker and sheet cache; smooth m̄ over L_p |
| `b9f13ef` | 2.59.1 | style(health): match Progress text to Status and stop iOS text inflation |
| `0248709` | **2.59.0** | feat(health): add a Progress card to the health glance |
| `33ff598` | **2.58.0** | feat(physique): give Pattern rows micronutrients and pattern-N addresses |
| `d41b24b` | **2.57.0** | feat(nutrition): use standard units and refine the ingredient form |
| `32b39df` | **2.56.0** | feat(nutrition): add ingredient lock table, row addresses and prompts |
| `6708da3` | **2.55.0** | feat(tune): add equations and calculation dropdowns |
| `35709fa` | **2.54.0** | feat(car): add a car service reminder flag and daily notification |
| `a52a443` | **2.53.0** | feat(car): add a car service block with history and predictions |
| `4b6388d` | **2.52.0** | feat(nav): give every block and form its own address |
| `3dacffb` | **2.51.0** | feat(ui): make forms full-screen on mobile and update balances on edit |
| `45e6e83` | **2.50.0** | feat(health): add block visibility toggle and catalogue propagation |
| `f376941` | **2.49.0** | feat(insight): make the patterns period length editable |
| `45d878a` | **2.48.0** | feat(insight): add a patterns mode to health insight |
| `95110bc` | **2.47.0** | feat(tune): add bmr calibration and a bmr_cal basis |
| `668eb38` | **2.46.0** | feat(charts): replace weekly-bucket trends with a continuous ema |
| `53cb97f` | **2.45.0** | feat(ui): overhaul the mobile layout with a bottom nav |
| `60abccc` | **2.44.0** | feat(health): add a log button to the activity modal |
| `b4203fc` | **2.43.0** | feat(health): add raw body mass to status and mask secrets in settings |
| `c9a51e6` | **2.42.0** | feat(health): add activity rotation chart |
| `f277042` | 2.41.1 | fix(health): correct delta-m sign and keep status bento two columns |
| `67f09bc` | **2.41.0** | feat(tune): add a bmr/bmr_adp basis toggle and status bento layout |
| `8856ed8` | **2.40.0** | feat(health): rebuild status card as an energy-budget ledger |
| `63cfe39` | **2.39.0** | feat(nutrition): add normalize and capitalize names actions |
| `ea9b20b` | **2.38.0** | feat(tune): align formula playground notation with the model reference |
| `adc0434` | **2.37.0** | feat(finance): add account transfers and split the readme into docs |
| `678fe2f` | **2.36.0** | feat(health): redesign status card and add sleep deprivation readouts |
| `8afc786` | **2.35.0** | feat(health): model sleep deprivation's effect on fat loss |
| `04657be` | **2.34.0** | feat(health): redesign glance cards and add a per-day bmr marker |
| `abfb880` | **2.33.0** | feat(ui): show dashboard before sign-in and split large modules |
| `de5dc5e` | **2.32.0** | feat(health): add carbohydrate intake band and fix insight formatting |
| `8f37209` | **2.31.0** | feat(physique): add today button and turn home page into a summary |
| `64e5c45` | **2.30.0** | feat(physique): add desired rows and a consumption divisor syntax |
| `ac05fc2` | **2.29.0** | feat(physique): add food-photo scan and directional reconciliation flag |
| `b1e11fc` | **2.28.0** | feat(physique): suggest ingredient names while typing consumption |
| `b9a4d8a` | **2.27.0** | feat(health): add fat intake chart and rename rest & recovery to sleep |
| `7916453` | **2.26.0** | feat(nutrition): log selected ingredients to today's physique |
| `da9d32f` | **2.25.0** | feat(tune): add fiber and fat bands and multi-macro consumption anchors |
| `b71e416` | **2.24.0** | feat(nutrition): unify USDA lookup into one micronutrients pull |
| `6eff76a` | **2.23.0** | feat(nutrition): add fiber, fat and carbohydrate columns |
| `9f2ed32` | **2.22.0** | feat(insight): add a per-ingredient TEF column to food insight |
| `39e2818` | **2.21.0** | feat(physique): add a per-day TEF column and speed up first paint |
| `80679ee` | **2.20.0** | feat(charts): add the smoothed trend and swing zone to body mass |
| `1a76cd9` | **2.19.0** | feat(physique): add a per-day micronutrients view |
| `d92e0ec` | **2.18.0** | feat(health): account for glycogen swing in scoring and forecast |
| `da62b18` | **2.17.0** | feat(nutrition): add a reference ring to the protein rotation donut |
| `3c4b1f0` | **2.16.0** | feat(tune): add a glycogen and water swing to the formula playground |
| `de2ea66` | **2.15.0** | feat(health): add an activity weight column and sort micronutrients |
| `7c75731` | **2.14.0** | feat(nutrition): add daily reference values to micronutrients |
| `787202a` | **2.13.0** | feat(nutrition): pull USDA micronutrients and add a matching insight |
| `a881d4c` | **2.12.0** | feat(health): grade protein overshoot, show body mass on progress bar |
| `74edd83` | **2.11.0** | feat(physique): add division and protein anchors to calculate |
| `8280d5a` | **2.10.0** | feat(nav): give each section its own page, link transactions to balances |
| `fedcc50` | **2.9.0** | feat(charts): fold income into the expenditure trend and toggle legends |
| `c11f9e2` | **2.8.0** | feat(finance): add a breakdown panel and a tax button, rename sheet tabs |
| `bd8a28a` | **2.7.0** | feat(tune): add a weekly fat-loss percentage with solve mode and pin |
| `5799158` | 2.6.1 | refactor(ui): move activity below nutrition and shorten contact heading |
| `8a1fdfb` | **2.6.0** | feat(auth): renew the token before forms open, add a plan insight |
| `d33cbd0` | **2.5.0** | feat(tune): add a lean-mass protein band and one-word panel buttons |
| `514f6da` | **2.4.0** | feat(health): pin activity by time or burn, add protein sources insight |
| `c851ecc` | **2.3.0** | feat(health): make the activities catalogue editable in the app |
| `462b83a` | **2.2.0** | feat(physique): merge saves into an already-logged day |
| `1da490c` | **2.1.0** | feat(tune): solve the formula playground for any field |
| `1e2bd4f` | **2.0.0** | feat(physique)!: replace the health log with a per-day physique sheet |
| `4b64711` | **1.50.0** | feat(health): add an exercise instruction modal to the activity plan |
| `dde3aba` | **1.49.0** | feat(finance): add AI financial insight panel and account market value |
| `0ba0399` | **1.48.0** | feat(charts): mark weekly averages on the health indicator charts |
| `0ab15d5` | 1.47.1 | style(ui): colour buttons by role and unify health indicator charts |
| `f341013` | **1.47.0** | feat(health): classify ingredients and drive the forecast from the plan |
| `82fae7a` | **1.46.0** | feat(insight): merge the AI panels and curve the body weight forecast |
| `2286e2f` | 1.45.1 | refactor(health): drop calibration and base the calorie bound on BMR |
| `b82681d` | **1.45.0** | feat(health): add a body weight chart and a per-day calorie bound |
| `15d3b2e` | **1.44.0** | feat(nutrition): accept a food amount given as calories or kilojoules |
| `e7cb700` | **1.43.0** | feat(health): treat the calorie figure as a max or min based on the goal |
| `d5f7ed6` | **1.42.0** | feat(health): make desired protein a band scaled off desired weight |
| `50e1b3c` | 1.41.3 | fix(health): restore weighted OLS calibration and tighten deficit axis |
| `39b520d` | 1.41.2 | fix(health): calibrate over multi-week windows and keep fitted values |
| `0c3df8b` | 1.41.1 | fix(health): regularize the calibration fit with weighted ridge |
| `5eb5e09` | **1.41.0** | feat(health): add a calorie deficit chart and calibrated/generic toggle |
| `5017019` | **1.40.0** | feat(insight): add an activity insight panel with muscle group volume |
| `b21c3eb` | **1.39.0** | feat(insight): replace fixed lookbacks with custom date ranges |
| `b25e660` | **1.38.0** | feat(health): track activity calorie burn and use it in calibration |
| `2d44f81` | **1.37.0** | feat(insight): add an optional question box to wellness insight |
| `345206c` | **1.36.0** | feat(health): add sleep bed/wake times, plateau alert and training plan |
| `5c53285` | **1.35.0** | feat(health): add protein source rotation and body composition charts |
| `8600c29` | **1.34.0** | feat(health): add reusable log patterns and a node graph landing page |
| `2b9e5a3` | **1.33.0** | feat(nutrition): add a food insight panel and reflow health charts |
| `62d5e6e` | **1.32.0** | feat(nutrition): persist calculation breakdowns and standardize notes |
| `889e7b6` | **1.31.0** | feat(nutrition): keep typed ingredient names, add spray and shot units |
| `79bee7d` | **1.30.0** | feat(nutrition): add a personal nutrition facts table for calculations |
| `d924b77` | **1.29.0** | feat(health): calculate desired calories from a personalized TDEE |
| `75c587d` | **1.28.0** | feat(health): add bulk edit, stacked activity chart and work log company |
| `2890068` | **1.27.0** | feat(health): add protein tracking and an AI health insight report |
| `8d326ea` | **1.26.0** | feat(health): add a calibrated body weight forecast and overtime tally |
| `4efbf78` | **1.25.0** | feat(health): add an AI calorie calculator and extract shared ui helpers |
| `988f3c4` | **1.24.0** | feat(settings): add an in-app settings panel and rework wellness charts |
| `e3f6b07` | **1.23.0** | feat(ui): reorganize Journal and Applications |
| `154fba0` | **1.22.0** | feat(travel): add Travel and Applications tracking in an Other section |
| `73c7cd1` | **1.21.0** | feat(contacts): add a Contacts tab with bulk export, delete and merge |
| `a6c0d2c` | **1.20.0** | feat(health): refine Wellness Log charts and add entry autocomplete |
| `73ecbea` | **1.19.0** | feat(health): add a Wellness Log with charts, table and entry form |
| `7ecba25` | **1.18.0** | feat(charts): build Spending Breakdown by Type panels from Insight data |
| `55dcbf1` | 1.17.1 | fix(ui): improve keyboard accessibility and format currency axes |
| `923f632` | **1.17.0** | feat(charts): add common payee and spend charts, refresh tokens early |
| `354aee7` | 1.16.1 | style(finance): drop the month suffix from summary card labels |
| `f735a5c` | **1.16.0** | feat(finance): add bulk edit for selected transactions |
| `9937366` | **1.15.0** | feat(worktime): add work pattern charts, bulk delete undo and shortcuts |
| `3444f7d` | **1.14.0** | feat(auth): add per-user spreadsheets, account menu and Time Sheet |
| `cbe6acc` | **1.13.0** | feat(finance): add filtered CSV export and category autocomplete |
| `282cff6` | 1.12.1 | refactor(charts): consolidate chart panels and fix donut tooltips |
| `f177a73` | **1.12.0** | feat(finance): add privacy mode, reconciliation status and Insight data |
| `e6823e2` | **1.11.0** | feat(ui): add dark mode, collapsible panels and a floating button stack |
| `849bbec` | **1.10.0** | feat(finance): add payee and description autocomplete to transactions |
| `9fdecc8` | **1.9.0** | feat(charts): add a Spending by Type panel from the Insight sheet |
| `c347b02` | **1.8.0** | feat(charts): add account composition and savings rate charts |
| `9457586` | **1.7.0** | feat(finance): add Save & Add Another and free-text account types |
| `dcb8d6d` | **1.6.0** | feat(charts): add spending breakdown donuts per benchmark period |
| `82ddb01` | **1.5.0** | feat(pwa): add footer, web manifest, SEO metadata and license |
| `dcbd1ec` | **1.4.0** | feat(finance): merge account views and read benchmarks from the sheet |
| `14080ea` | **1.3.0** | feat(settings): add a Clear Cache button that reloads the latest app |
| `843bde9` | **1.2.0** | feat(charts): compare category spending against recent averages |
| `5c0f536` | **1.1.0** | feat(finance): add account management, CSV import/export and sorting |
| `846bb50` | **1.0.0** | feat(app)!: build the live Ledger app on Google Sheets |
| `5766aeb` | 0.1.2 | docs(readme): add a static dashboard mockup and Sheets data model plan |
| `6169f25` | 0.1.1 | docs(readme): point the project name and site URL at ledger |
| `81ea43a` | **0.1.0** | feat(docs): start Ledger with a README describing the planned app |
