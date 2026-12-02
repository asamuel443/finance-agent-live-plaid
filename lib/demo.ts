import { addDays } from "./finance";
import { toTransaction, type PlaidLikeTransaction } from "./sync";
import type { Classification, Transaction } from "./types";

// Sample data for demo mode. It goes through the same toTransaction/classify
// path as real Plaid data, so the demo also exercises the categorization rules.

const DEMO_DAYS = 365;

interface Recurring {
  name: string;
  primary: string;
  dayOfMonth: number;
  amount: number;
}

interface Occasional {
  name: string;
  primary: string;
  /** Average visits per week. */
  perWeek: number;
  min: number;
  max: number;
}

const RECURRING: Recurring[] = [
  { name: "Maple Court Apartments Rent", primary: "RENT_AND_UTILITIES", dayOfMonth: 1, amount: 1350 },
  { name: "City Electric & Water", primary: "RENT_AND_UTILITIES", dayOfMonth: 6, amount: 96.4 },
  { name: "Comcast Internet", primary: "RENT_AND_UTILITIES", dayOfMonth: 9, amount: 65 },
  { name: "Verizon Wireless", primary: "RENT_AND_UTILITIES", dayOfMonth: 14, amount: 55 },
  { name: "State Farm Insurance", primary: "GENERAL_SERVICES", dayOfMonth: 18, amount: 128 },
  { name: "Netflix", primary: "ENTERTAINMENT", dayOfMonth: 11, amount: 15.49 },
  { name: "Spotify", primary: "ENTERTAINMENT", dayOfMonth: 21, amount: 11.99 },
  { name: "Planet Fitness", primary: "PERSONAL_CARE", dayOfMonth: 17, amount: 24.99 },
  { name: "Venmo Transfer", primary: "TRANSFER_OUT", dayOfMonth: 25, amount: 200 }
];

const OCCASIONAL: Occasional[] = [
  { name: "Trader Joe's", primary: "FOOD_AND_DRINK", perWeek: 1.2, min: 38, max: 115 },
  { name: "Kroger", primary: "FOOD_AND_DRINK", perWeek: 0.8, min: 25, max: 140 },
  { name: "Shell", primary: "TRANSPORTATION", perWeek: 0.9, min: 32, max: 58 },
  { name: "CVS Pharmacy", primary: "MEDICAL", perWeek: 0.25, min: 9, max: 48 },
  { name: "Starbucks", primary: "FOOD_AND_DRINK", perWeek: 3, min: 4.5, max: 9.75 },
  { name: "Chipotle", primary: "FOOD_AND_DRINK", perWeek: 1, min: 11, max: 24 },
  { name: "DoorDash", primary: "FOOD_AND_DRINK", perWeek: 0.8, min: 22, max: 54 },
  { name: "Olive Garden", primary: "FOOD_AND_DRINK", perWeek: 0.8, min: 28, max: 64 },
  { name: "Bar Louie", primary: "FOOD_AND_DRINK", perWeek: 0.7, min: 24, max: 72 },
  { name: "Amazon", primary: "GENERAL_MERCHANDISE", perWeek: 1.6, min: 12, max: 130 },
  { name: "Target", primary: "GENERAL_MERCHANDISE", perWeek: 0.5, min: 18, max: 95 },
  { name: "Best Buy", primary: "GENERAL_MERCHANDISE", perWeek: 0.1, min: 40, max: 360 },
  { name: "Sephora", primary: "PERSONAL_CARE", perWeek: 0.3, min: 22, max: 90 },
  { name: "AMC Theatres", primary: "ENTERTAINMENT", perWeek: 0.2, min: 14, max: 42 },
  { name: "Ticketmaster", primary: "ENTERTAINMENT", perWeek: 0.05, min: 80, max: 240 },
  { name: "Delta Air Lines", primary: "TRAVEL", perWeek: 0.05, min: 180, max: 420 },
  { name: "Nike", primary: "GENERAL_MERCHANDISE", perWeek: 0.08, min: 60, max: 180 }
];

/** Mulberry32: tiny seeded PRNG, so the demo looks the same on every load. */
function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function plaidTransaction(id: string, date: string, name: string, primary: string, amount: number): PlaidLikeTransaction {
  return {
    transaction_id: id,
    date,
    name,
    merchant_name: name,
    amount: Math.round(amount * 100) / 100,
    pending: false,
    personal_finance_category: { primary }
  };
}

/** A year of sample transactions ending on `today`, with manual `overrides` applied. */
export function demoTransactions(today: string, overrides: Record<string, Classification> = {}): Transaction[] {
  const random = seededRandom(42);
  const raw: PlaidLikeTransaction[] = [];

  for (let i = 0; i < DEMO_DAYS; i++) {
    const date = addDays(today, -i);
    const dayOfMonth = Number(date.slice(8, 10));

    for (const r of RECURRING) {
      if (r.dayOfMonth === dayOfMonth) {
        raw.push(plaidTransaction(`demo-${date}-${r.name}`, date, r.name, r.primary, r.amount));
      }
    }
    for (const o of OCCASIONAL) {
      if (random() < o.perWeek / 7) {
        const amount = o.min + random() * (o.max - o.min);
        raw.push(plaidTransaction(`demo-${date}-${o.name}`, date, o.name, o.primary, amount));
      }
    }
  }

  return raw.map(tx => toTransaction(tx, overrides[tx.transaction_id]));
}
