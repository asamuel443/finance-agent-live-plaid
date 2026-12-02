# Finance Agent

**A personal budgeting dashboard that pulls live transactions from your bank through Plaid, sorts every purchase into needs, wants or transfers, and scores your spending against the 50/30/20 rule.** It can also email you a summary every evening.

### [▶ Live demo](https://finance-agent-live-plaid.vercel.app)

Runs on generated sample data. No sign-up or bank connection needed.

[![CI](https://github.com/asamuel443/finance-agent-live-plaid/actions/workflows/ci.yml/badge.svg)](https://github.com/asamuel443/finance-agent-live-plaid/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Next.js](https://img.shields.io/badge/Next.js-16-000000)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/dashboard-dark.png">
  <img alt="Dashboard showing income, needs, wants and savings for the last 30 days, a chart comparing the split with 50/30/20, spending by category, and spending over time" src="docs/dashboard-light.png">
</picture>

<sub>Demo mode with generated sample data.</sub>

## What it does

The 50/30/20 rule says to spend about 50% of take-home pay on needs, 30% on wants, and save 20%. Banking apps show what you spent, but not how that compares with what you earned over the same stretch of time. Finance Agent does that comparison for any period, from today to the last year.

- **Live bank data** via [Plaid](https://plaid.com), synced incrementally so each refresh fetches only what changed.
- **Automatic categorization** into Need, Want or Ignore (transfers), with manual overrides that survive later syncs.
- **Period math:** annual take-home pay is prorated to the selected window, and savings is whatever is left after needs and wants.
- **Dashboard:** summary cards, your split vs. the 50/30/20 target, top spending categories, a spending trend, and an editable transactions table. Light and dark themes are both supported.
- **Daily email report** at 8 PM in your timezone, sent through [Resend](https://resend.com).
- **Demo mode:** with no API keys configured, the app runs on a year of realistic generated data.

## Try it in under a minute

You need Node.js 22.9 or newer. No API keys are required:

```bash
git clone https://github.com/asamuel443/finance-agent-live-plaid.git
cd finance-agent-live-plaid
npm install
npm run dev
```

Open http://localhost:3000. With no Plaid keys configured, the app starts in demo mode, the same as the [live demo](https://finance-agent-live-plaid.vercel.app).

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        UI[Dashboard<br/>React + Recharts]
        Link[Plaid Link]
    end

    subgraph Server["Next.js route handlers"]
        TX["/api/transactions"]
        CL["/api/transactions/classify"]
        LT["/api/plaid/link-token"]
        EX["/api/plaid/exchange"]
        RP["/api/report"]
    end

    subgraph Core["lib/ (pure, unit-tested)"]
        SY[sync] --> CA[categorize]
        FI[finance]
        RE[report] --> FI
        DE[demo] --> SY
    end

    Store[(data/state.json)]
    Plaid[(Plaid API)]
    Resend[(Resend)]
    Cron[scheduler<br/>8 PM daily]

    UI --> TX & CL
    UI --> LT --> Plaid
    Link -- public token --> EX -- access token --> Store
    TX --> SY -- Transactions Sync --> Plaid
    SY --> Store
    UI -. period math .-> FI
    Cron --> RP --> RE
    RP --> Resend
```

The business logic lives in `lib/` as small, pure functions: categorizing a transaction, applying a sync page, and computing a period summary. The API routes are thin wrappers around them, which keeps the core testable without a server, a browser or a Plaid account.

### Connecting a bank

1. The browser asks `/api/plaid/link-token` for a short-lived Link token.
2. Plaid Link opens, and you sign in to your bank inside Plaid's own window. This app never sees your bank credentials.
3. Link returns a one-time `public_token`, which the server exchanges for a long-lived `access_token`.
4. The access token is stored server-side only and never sent to the browser.

### Syncing transactions

`lib/sync.ts` uses Plaid's [Transactions Sync](https://plaid.com/docs/api/products/transactions/#transactionssync) endpoint. It keeps a cursor, pages through added, modified and removed transactions until `has_more` is false, and saves the new cursor. Each refresh fetches only what changed since the last one. When a pending charge posts, Plaid replaces it with a new transaction under a new ID, so any manual override is carried over from the pending version.

## Design decisions

**Savings is a residual, not a transfer.** Savings is defined as `income − needs − wants` for the period, so it doesn't depend on moving money into a savings account. Money that stays in checking still counts.

**Rules first, then Plaid, then your overrides.** Categorization checks merchant keywords before Plaid's own category. Plaid's categories describe *what* something is (Food and drink), not whether it's essential: groceries are a need, but restaurants are a want. Keywords are matched as whole words after normalizing punctuation, so "bar" doesn't match "Barrett Dental" and "rent" doesn't match "Current Bistro". The test suite covers both cases. Manual overrides are stored separately from transaction data, so a later sync can never overwrite them.

**Dates are calendar dates in a specific timezone.** A naive `new Date().toISOString()` gives the UTC date. At 8 PM in New York that's already tomorrow, so an evening report would have covered the wrong day. Dates are now computed in the configured timezone, and date math uses UTC midnight so daylight-saving changes can't skip or repeat a day. Tests pin down both behaviors.

**Demo mode uses the real pipeline.** Sample transactions are generated as Plaid-shaped objects and pass through the same `toTransaction` and `classify` code as real data, so the demo also exercises the categorization rules. The generator is seeded, so the data is the same on every load.

**Local JSON storage, on purpose.** This is a single-user app that runs on your own machine, so a database would add setup without adding value. Writes are atomic (temp file + rename) so a crash can't corrupt the saved access token, and the file is readable only by your user account. Multi-user support would need a real database; see the roadmap.

## Testing

```bash
npm test           # 39 unit tests (Vitest)
npm run typecheck  # TypeScript, strict mode
npm run build      # production build
```

GitHub Actions runs all three on every push and pull request.

| Area | What's covered |
|---|---|
| Categorization | Rule order, whole-word matching, punctuation normalization, Plaid fallback, overrides |
| Finance math | Prorating income, period boundaries, refunds excluded, negative savings, no-income edge case, category roll-up, weekly bucketing |
| Dates | Month/leap-year boundaries, daylight-saving changes, timezone-correct "today" |
| Plaid sync | Pagination and cursor handoff, modifications, removals, overrides kept across updates and pending-to-posted replacement, no input mutation (with a fake Plaid client) |
| Report and email | Day filtering, HTML escaping of merchant names, empty-day message, deterministic demo data |

## Connecting a real bank

1. Create a free account at [dashboard.plaid.com](https://dashboard.plaid.com) and copy your client ID and sandbox secret from *Developers → Keys*.
2. Copy the env template and fill in the keys:

   ```bash
   cp .env.example .env.local
   ```

3. Run `npm run dev`, click **Connect bank**, pick any bank, and log in with Plaid's test credentials `user_good` / `pass_good`.
4. To use your real bank, request production access with the *Transactions* product in the Plaid dashboard. Then set `PLAID_ENV=production`, swap in your production secret, delete `data/state.json`, and connect again.

| Variable | Required | Description |
|---|---|---|
| `PLAID_CLIENT_ID`, `PLAID_SECRET` | For live data | Plaid credentials. If either is blank, the app runs in demo mode. |
| `PLAID_ENV` | | `sandbox` (default) or `production` |
| `ANNUAL_TAKE_HOME` | Yes | Yearly pay after tax. Ignored in demo mode, which always uses a sample 60,000. |
| `RESEND_API_KEY`, `REPORT_FROM_EMAIL`, `REPORT_TO_EMAIL` | For email | Resend key, a sender on a verified domain, and the recipient |
| `REPORT_TIMEZONE` | | IANA name such as `America/New_York`. Defaults to `UTC`. |

## Daily email report

```bash
npm run dev        # terminal 1
npm run scheduler  # terminal 2
```

At 8 PM in `REPORT_TIMEZONE`, the scheduler calls `POST /api/report`. The server syncs the latest transactions, builds the day's summary and emails it. To trigger a report immediately:

```bash
curl -X POST http://localhost:3000/api/report
```

The response includes an `email` field showing whether it was sent, or why not.

## Project structure

```
app/
  components/        Dashboard UI: cards, charts, transactions table, Plaid Link button
  api/               Route handlers (thin wrappers around lib/)
lib/
  categorize.ts      Need / Want / Ignore rules
  finance.ts         Period math, summaries, category and trend aggregation
  sync.ts            Plaid Transactions Sync
  transactions.ts    Data source: Plaid when configured, demo data otherwise
  report.ts          Daily report
  email.ts           Report email rendering and delivery
  demo.ts            Seeded sample-data generator
  state.ts           Local persistence
tests/               Vitest unit tests
scripts/scheduler.mjs  8 PM cron job
```

## Roadmap

- Encrypted token storage and authentication, so it can be safely hosted
- SQLite storage and support for multiple linked accounts
- Month-over-month comparison and per-category budgets
- User-editable categorization rules in the UI instead of in code
- Plaid webhooks to sync as soon as new transactions post, instead of on page load

## Security

Finance Agent is built to run on your own machine for a single user. The Plaid access token is stored in `data/state.json` with owner-only permissions, and there's no login, so don't expose it to a network as-is. `.env.local` and `data/` are both in `.gitignore`.

## License

[MIT](LICENSE)
