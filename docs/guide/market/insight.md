# Market — Insight

[Docs](../../README.md) › Guide › Market

Insight (`/market/insight/`) sums up your money and asks an AI to read it.

## What it shows

- **Snapshot tile:** loads net worth, total Market Value, monthly cash flow, income and expenditure.
  - **Categories:** Previous Month and Quarter, Year and Lifelong averages; **Accounts:** each open account's Balance and Market Value.
- **Response:** Overview, Going well, Needs attention, Investment Outlook and Suggestions.
- **Stock tile:** sits here too and opens [Stock](stock.md).
- **Badge:** `31d` on the Snapshot tile once its last run is over 30 days old.

## Actions

- **Snapshot** (`/market/insight/snapshot/`): builds the preview; nothing is computed before this click.
- **Ask:** an optional question.
- **🤖 Send to AI:** sends the preview and question to your AI provider; the answer is kept in Settings.

## Rules & calculations

- **Partial month:** an in-progress month's figures are flagged so the AI doesn't read them as a decline.
- **Left out:** closed or empty accounts and institution names are not sent.

## Data

| Tab | Used for |
|---|---|
| Account | Account Name, Type, Balance, Market Value; D1 is Net Worth |
| Statement, Transaction | Monthly income and expenditure, category averages |
| Setting | `INSIGHT_FINANCE_JSON`: the last answer and its time |

## Code

| File | Role |
|---|---|
| `assets/script/market-insight.js` | Insight Snapshot |
| `assets/script/ai.js` | The AI call |

## Related

- [Stock](stock.md): one stock in depth.
- [Finance — Overview](../finance/overview.md): the figures it reads.
- [Settings](../settings.md): AI provider, key and model.
