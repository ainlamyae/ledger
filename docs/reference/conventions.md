# Conventions

[Docs](../README.md) › Reference

The one name, unit and format each thing uses everywhere in Ledger.

## At a glance

- **Goal word:** every goal is **desired**; no other word for one.
- **Hover format:** `label (definition): number unit`, with a sign on negatives only.
- **Dates:** stored and typed as `YYYY-MM-DD`; shown as `YY-MM-DD` in tables and on chart axes.
- **Units:** standard symbols only (`h`, `km`, `%`).

## Wording

- **Log:** the button always reads **Log**.
- **Panel headings:** one word: **Account**, **Contact**, **Chart**.
- **Search boxes:** read `🔍 Search`; what each one searches is its hover title.
- **Button names:** pages and docs use the app's own names, emoji included (💾 Save, 🔀 Transfer).
- **Tab names:** live only in `CONFIG.SHEETS` (`config.js`), so renaming a tab is one line.

## Dates and times

- **Stored and typed:** `YYYY-MM-DD` (`2026-10-04`) in the sheet and every form field.
- **Shown:** `YY-MM-DD` (`26-10-04`) in tables, chart axes and chart hovers, via `shortYearDate`.
- **Chart x axes:** every dated chart uses `datedCategoryXScale`: eight evenly spaced `YY-MM-DD` ticks at 45°.
- **Word dates:** heatmap month labels only, via `wordDate`: `Aug 26`.
- **Times:** `HH:MM`, 24-hour.
- **LeetCode durations:** `H:MM` everywhere shown (`0:07`, `4:05`), hovers included; only the Log form takes minutes.
- **Home Date card:** the one exception, reading year, month and day.

## Chart hovers

| Rule | Example |
|---|---|
| `label (definition): number unit` | `Duration (video): 45 min` |
| Sign only on negatives | `-$420.00`, never `+$180.00` |
| Same name everywhere | One series keeps one label across every chart, tile and legend |

## Related

- [Design system](design-system.md): colours, type, spacing, tables, buttons, charts.
- [Data model](data-model.md): every sheet tab, column by column.
