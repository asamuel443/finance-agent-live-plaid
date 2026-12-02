import { BENCHMARK } from "@/lib/finance";
import { money, moneyWhole, percent } from "@/lib/format";
import type { Summary } from "@/lib/types";

interface Props {
  summary: Summary;
  days: number;
  annualTakeHome: number;
}

export default function SummaryCards({ summary, days, annualTakeHome }: Props) {
  const cards = [
    { label: "Income this period", value: summary.income, note: `${days} ${days === 1 ? "day" : "days"} of ${moneyWhole(annualTakeHome)}/yr` },
    { label: "Needs", value: summary.needs, note: `${percent(summary.needsPct)} of income · target ${BENCHMARK.needs}%` },
    { label: "Wants", value: summary.wants, note: `${percent(summary.wantsPct)} of income · target ${BENCHMARK.wants}%` },
    { label: "Savings", value: summary.savings, note: `${percent(summary.savingsPct)} of income · target ${BENCHMARK.savings}%` }
  ];

  return (
    <section className="cards" aria-label="Summary">
      {cards.map(card => (
        <div className="card" key={card.label}>
          <div className="card__label">{card.label}</div>
          <div className="card__value">{money(card.value)}</div>
          <div className="card__note">{card.note}</div>
        </div>
      ))}
    </section>
  );
}
