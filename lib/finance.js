export function periodIncome(annualTakeHome, days) {
  return Number(annualTakeHome) * Number(days) / 365;
}

export function calculate(transactions, annualTakeHome, days) {
  const income = periodIncome(annualTakeHome, days);
  const needs = transactions.filter(t => t.classification === "need").reduce((s,t) => s + t.amount, 0);
  const wants = transactions.filter(t => t.classification === "want").reduce((s,t) => s + t.amount, 0);
  const savings = income - needs - wants;

  return {
    income,
    needs,
    wants,
    savings,
    needsPct: income ? needs / income * 100 : 0,
    wantsPct: income ? wants / income * 100 : 0,
    savingsPct: income ? savings / income * 100 : 0,
    benchmark: { needs: 50, wants: 30, savings: 20 }
  };
}

export function csvSafe(value) {
  return `"${String(value ?? "").replaceAll('"','""')}"`;
}
