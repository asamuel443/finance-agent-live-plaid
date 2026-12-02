const NEED_RULES = [
  "rent", "mortgage", "electric", "water", "gas utility", "internet",
  "insurance", "pharmacy", "cvs", "walgreens", "hospital", "doctor",
  "clinic", "medical", "dentist", "grocery", "grocer", "whole foods",
  "kroger", "hy-vee", "aldi", "costco", "walmart", "target",
  "shell", "chevron", "exxon", "bp", "mobil", "fuel", "gas station",
  "transit", "utility", "phone bill", "cell phone"
];

const WANT_RULES = [
  "restaurant", "chipotle", "mcdonald", "starbucks", "doordash",
  "ubereats", "grubhub", "bar", "pub", "coffee", "netflix", "spotify",
  "hulu", "amazon", "shopping", "steam", "cinema", "movie", "concert",
  "airbnb", "hotel", "clothing", "nike", "lululemon", "gamestop"
];

const TRANSFER_RULES = [
  "transfer", "zelle", "venmo", "paypal", "cash app", "autopay"
];

function hasRule(s, rules) {
  return rules.some(x => s.includes(x));
}

export function classify(tx, override) {
  if (override) return override;

  const text = [
    tx.merchant_name,
    tx.name,
    ...(tx.personal_finance_category?.detailed ? [tx.personal_finance_category.detailed] : []),
    ...(tx.category || [])
  ].filter(Boolean).join(" ").toLowerCase();

  if (hasRule(text, TRANSFER_RULES)) return "ignore";
  if (hasRule(text, NEED_RULES)) return "need";
  if (hasRule(text, WANT_RULES)) return "want";

  const pfc = tx.personal_finance_category?.primary?.toLowerCase() || "";
  if (["rent_and_utilities", "medical", "transportation"].includes(pfc)) return "need";
  if (["food_and_drink", "general_merchandise", "entertainment", "travel"].includes(pfc)) return "want";

  return "want";
}
