import type { Classification } from "./types";

/** The subset of a Plaid transaction the classifier reads. */
export interface ClassifiableTransaction {
  name?: string | null;
  merchant_name?: string | null;
  category?: string[] | null;
  personal_finance_category?: { primary?: string | null; detailed?: string | null } | null;
}

// Checked in this order: a transfer is never spending, even at a "need" merchant.
const TRANSFER_KEYWORDS = [
  "transfer", "zelle", "venmo", "paypal", "cash app", "autopay"
];

const NEED_KEYWORDS = [
  "rent", "mortgage", "electric", "water", "gas utility", "internet", "utilities",
  "insurance", "pharmacy", "cvs", "walgreens", "hospital", "doctor", "clinic",
  "medical", "dentist", "grocery", "groceries", "grocer", "whole foods", "trader joe",
  "kroger", "publix", "safeway", "hy vee", "aldi", "costco", "walmart", "target",
  "shell", "chevron", "exxon", "bp", "mobil", "fuel", "gas station", "gasoline",
  "transit", "phone bill", "cell phone", "verizon", "t mobile", "at t"
];

const WANT_KEYWORDS = [
  "restaurant", "restaurants", "chipotle", "mcdonald", "starbucks", "doordash",
  "uber eats", "ubereats", "grubhub", "bar", "pub", "coffee", "netflix", "spotify",
  "hulu", "amazon", "shopping", "steam", "cinema", "movie", "concert", "airbnb",
  "hotel", "clothing", "nike", "lululemon", "gamestop"
];

// Fallback on Plaid's own top-level category when no keyword matches.
const PRIMARY_CATEGORY: Record<string, Classification> = {
  TRANSFER_IN: "ignore",
  TRANSFER_OUT: "ignore",
  RENT_AND_UTILITIES: "need",
  MEDICAL: "need",
  TRANSPORTATION: "need",
  LOAN_PAYMENTS: "need",
  FOOD_AND_DRINK: "want",
  GENERAL_MERCHANDISE: "want",
  ENTERTAINMENT: "want",
  TRAVEL: "want",
  PERSONAL_CARE: "want"
};

/** Lowercase and collapse punctuation to spaces, so "Hy-Vee" and "FOOD_AND_DRINK" match as words. */
function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/**
 * Whole-word matcher, so "bar" matches "Joe's Bar" but not "Barnes & Noble",
 * and "pub" doesn't claim "Publix".
 */
function wordMatcher(keywords: string[]): RegExp {
  return new RegExp(`\\b(?:${keywords.map(normalize).join("|")})\\b`);
}

const isTransfer = wordMatcher(TRANSFER_KEYWORDS);
const isNeed = wordMatcher(NEED_KEYWORDS);
const isWant = wordMatcher(WANT_KEYWORDS);

export function classify(tx: ClassifiableTransaction, override?: Classification): Classification {
  if (override) return override;

  const text = normalize([
    tx.merchant_name,
    tx.name,
    tx.personal_finance_category?.detailed,
    ...(tx.category ?? [])
  ].filter(Boolean).join(" "));

  if (isTransfer.test(text)) return "ignore";
  if (isNeed.test(text)) return "need";
  if (isWant.test(text)) return "want";

  const primary = tx.personal_finance_category?.primary?.toUpperCase();
  return (primary && PRIMARY_CATEGORY[primary]) || "want";
}

/** "FOOD_AND_DRINK" → "Food and drink". */
export function categoryLabel(tx: ClassifiableTransaction): string {
  const raw = tx.personal_finance_category?.primary || tx.category?.[0];
  if (!raw) return "Other";
  const words = raw.replaceAll("_", " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
