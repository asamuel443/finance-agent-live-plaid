# Finance Agent — Live Plaid

This version implements the finance model discussed:

- **Income basis:** annual take-home income
- **Period income:** `annual_take_home * days / 365`
- **Needs:** actual spending classified as needs
- **Wants:** actual spending classified as wants
- **Savings:** `period income - needs - wants`
- Savings does **not** require a transfer to a savings account.
- A negative savings value means spending exceeded the income allocation for the selected period.
- 50/30/20 is a benchmark: 50% Needs, 30% Wants, 20% Savings.

## 1. Install

```bash
npm install
```

## 2. Configure

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in:

```env
PLAID_CLIENT_ID=...
PLAID_SECRET=...
PLAID_ENV=development
ANNUAL_TAKE_HOME=...

# Optional daily email
RESEND_API_KEY=...
REPORT_FROM_EMAIL=...
REPORT_TO_EMAIL=...
REPORT_TIMEZONE=America/New_York
```

**Never put these values into chat or source control.**

### Plaid environment

Use the environment for which your Plaid developer application has access.

- `sandbox` = fake/test institutions and fake data
- `development` = real institution connections when Plaid has enabled them for your application
- `production` = live production access

The app defaults to `development`.

## 3. Start

```bash
npm run dev
```

Open:

http://localhost:3000

Click **Connect Bank**. Plaid Link will open. You select your bank and authenticate with it directly through Plaid. You do NOT enter your `my.plaid.com` password into this app.

## 4. What happens technically

1. Browser asks `/api/plaid/create-link-token` for a Link token.
2. Plaid Link opens.
3. You choose your bank and authorize your account.
4. Plaid Link returns a temporary `public_token` to the browser.
5. Browser sends that token to `/api/plaid/exchange`.
6. Server exchanges it for a Plaid `access_token`.
7. The server stores the access token locally in `data/state.json`.
8. `/api/transactions` calls Plaid Transactions Sync to retrieve transactions.
9. The categorization layer maps transactions to Needs/Wants.
10. Savings is calculated as the residual income, not from savings-account transfers.

## Security note

This starter is designed for local/personal use. It stores the Plaid access token in a local state file. For anything exposed publicly, replace this with encrypted server-side storage and proper authentication.

Do not commit `.env.local` or `data/state.json`.

## 5. Daily 8 PM report

Run (reads `.env.local` automatically):

```bash
npm run scheduler
```

The scheduler uses the `REPORT_TIMEZONE` environment variable (an IANA name such as `America/New_York`, default `UTC`), so it follows that zone's daylight-saving changes.

It runs at **8:00 PM in that timezone every day** and emails the report if the Resend variables are configured.

The scheduler must remain running. For a hosted deployment, use a managed cron/scheduler that invokes `/api/report` or the report function.

## 6. Categorization

The starter uses Plaid's transaction category information plus merchant-name rules.

Every transaction has an editable classification:

- Need
- Want
- Ignore / transfer

Transfers between your own accounts are ignored rather than treated as spending.

You can override a classification in the dashboard. Overrides are saved locally and take precedence over automatic classification.

## 7. Dashboard

Includes:

- Period take-home allocation
- Needs / Wants / Implied Savings
- 50/30/20 actual vs benchmark
- allocation pie chart
- spending by category
- spending trend
- largest transactions
- recent transactions
- transaction classification controls
- bank connection status
