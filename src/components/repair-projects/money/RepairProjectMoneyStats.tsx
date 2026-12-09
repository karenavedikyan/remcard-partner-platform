import type { MoneyStatCard } from "@/lib/repair-projects/money-logic";

type Props = {
  cards: MoneyStatCard[];
};

export function RepairProjectMoneyStats({ cards }: Props) {
  return (
    <div className="rt-stats" data-testid="rt-money-stats">
      {cards.map((c) => (
        <div key={c.label} className="rt-stat">
          <small>{c.label}</small>
          <strong>{c.value}</strong>
          {c.hint ? <span>{c.hint}</span> : null}
        </div>
      ))}
    </div>
  );
}