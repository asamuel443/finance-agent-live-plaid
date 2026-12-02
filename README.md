# Finance Agent

A personal finance dashboard you run on your own computer. It connects to your bank through [Plaid](https://plaid.com), sorts your spending into **Needs** and **Wants**, and shows how you're doing against the **50/30/20 rule** (50% needs, 30% wants, 20% savings). You can also have it email you a summary every evening.

Nothing is hosted anywhere. Your bank connection and transactions are stored in a local file on your machine.

## How the numbers work

- **Income** is your annual *take-home* pay (after tax), spread evenly over the period you pick: `annual take-home × days ÷ 365`.
- **Needs** and **Wants** are what you actually spent in that period, by category.
- **Savings** is whatever is left: `income − needs − wants`. You don't have to move money into a savings account for it to count.
- If Savings is negative, you spent more than you earned for that period.

## What you'll need

- **Node.js 22.9 or newer.** Check with `node --version`.
- **A Plaid account.** It's free to sign up at [dashboard.plaid.com](https://dashboard.plaid.com). Your keys are under *Developers → Keys*.
- **A Resend account** (optional, only for the daily email). It's free at [resend.com](https://resend.com). You'll need an API key and a sender address on a domain you've verified with Resend.

## Setup

### 1. Install

```bash
git clone https://github.com/asamuel443/finance-agent-live-plaid.git
cd finance-agent-live-plaid
npm install
```

### 2. Configure

```bash
cp .env.example .env.local
```

Open `.env.local` and fill it in:

| Variable | Required | What it is |
|---|---|---|
| `PLAID_CLIENT_ID` | Yes | Your Plaid client ID |
| `PLAID_SECRET` | Yes | The Plaid secret for the environment below. Sandbox and production have different secrets. |
| `PLAID_ENV` | Yes | `sandbox` (fake banks, for testing) or `production` (your real bank) |
| `ANNUAL_TAKE_HOME` | Yes | Your yearly take-home pay, e.g. `60000` |
| `RESEND_API_KEY` | For email | Your Resend API key |
| `REPORT_FROM_EMAIL` | For email | Sender address on your Resend-verified domain |
| `REPORT_TO_EMAIL` | For email | Where the daily report should go |
| `REPORT_TIMEZONE` | For email | Your timezone, e.g. `America/New_York`. Defaults to `UTC`. |

`.env.local` is in `.gitignore`. Never commit it or paste its contents anywhere.

### 3. Try it with test data first

Leave `PLAID_ENV=sandbox` and use your **sandbox** secret. Then run:

```bash
npm run dev
```

Open http://localhost:3000 and click **Connect Bank**. In the Plaid window, pick any bank and log in with Plaid's test credentials:

- Username: `user_good`
- Password: `pass_good`

You should see fake transactions fill the dashboard.

### 4. Connect your real bank

1. In the Plaid dashboard, request **production** access with the *Transactions* product enabled.
2. In `.env.local`, set `PLAID_ENV=production` and swap in your **production** secret.
3. Delete `data/state.json` to forget the test connection.
4. Restart `npm run dev` and click **Connect Bank** again.

You log in to your bank inside Plaid's own window. This app never sees your bank username or password.

## Using the dashboard

- **Period picker:** view the last 1, 7, 30, 90 or 180 days, or the last year.
- **Summary cards:** income for the period, Needs, Wants and Savings, each compared with its 50/30/20 target.
- **Charts:** actual vs. 50/30/20, an allocation pie, the top 10 spending categories, and spending per day.
- **Transactions table:** every purchase in the period. Change any row to *Need*, *Want* or *Ignore* and the app remembers your choice from then on.
- **Refresh:** pulls new transactions from your bank.

### How transactions are sorted automatically

Each purchase is matched against keyword lists in `lib/categorize.js`, checked in this order:

1. **Ignore:** transfers and payment apps (Zelle, Venmo, PayPal, Cash App, "transfer", "autopay"). These aren't counted as spending. Note that this also hides real spending you pay this way, such as paying a friend back on Venmo or a bill on autopay, so you may want to reclassify those.
2. **Need:** rent, utilities, groceries, gas, pharmacy, medical, insurance, phone and similar.
3. **Want:** restaurants, coffee, delivery, streaming, shopping, travel and similar.
4. Otherwise, Plaid's own category is used. Anything still unmatched counts as a **Want**.

Money coming in (paychecks, refunds) is left out of spending. Edit the lists in `lib/categorize.js` to fit your habits.

## Daily email report

Every day at 8:00 PM in your `REPORT_TIMEZONE`, the scheduler pulls the latest transactions and emails you that day's Needs, Wants and Savings along with a list of purchases.

It needs the app running, so use two terminals:

```bash
# Terminal 1
npm run dev

# Terminal 2
npm run scheduler
```

The scheduler reads `.env.local` on its own. Both terminals must stay open; if your computer is asleep at 8 PM, that day's report is skipped.

To test the email without waiting, open http://localhost:3000/api/report while the app is running. The response ends with an `email` field showing whether it sent, or why it didn't.

## How it works

1. The browser asks the server (`/api/plaid/create-link-token`) to start a Plaid connection.
2. Plaid's window opens and you log in to your bank there.
3. Plaid gives the browser a short-lived `public_token`, which it sends to `/api/plaid/exchange`.
4. The server trades that for a long-lived `access_token` and saves it in `data/state.json`.
5. `/api/transactions` (used by the dashboard) and `/api/report` (used by the scheduler) both call Plaid's Transactions Sync to fetch new, changed and removed transactions since the last sync.
6. Each transaction is labeled Need, Want or Ignore, and your manual changes always win.

| File | Purpose |
|---|---|
| `app/page.js` | The dashboard |
| `app/api/*` | Server endpoints |
| `lib/sync.js` | Fetches transactions from Plaid |
| `lib/categorize.js` | Need / Want / Ignore rules |
| `lib/finance.js` | The 50/30/20 math |
| `lib/email.js` | The daily email |
| `scheduler.js` | Triggers the daily report at 8 PM |

## Security

This is built for **personal use on your own machine only**.

- The Plaid access token is stored unencrypted in `data/state.json`, which only your user account can read.
- There's no login. Anyone who can reach `localhost:3000` can see your transactions.
- Don't deploy it to a server or expose it to the internet as-is. Doing that safely would need encrypted token storage and authentication.
- Never commit `.env.local` or `data/`. Both are already in `.gitignore`.
