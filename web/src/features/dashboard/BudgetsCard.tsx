import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { BudgetStatus } from "../../api/types";
import { canAnimate } from "../../lib/motion";
import { Money } from "../../ui/Money";
import { Card } from "./DashboardCard";

const usage = (b: BudgetStatus) => (b.limitAmount > 0 ? b.spent / b.limitAmount : 0);

// Bars render at 0 for one frame, then the CSS width transition grows them.
function useGrown(): boolean {
  const [grown, setGrown] = useState(() => !canAnimate());
  useEffect(() => {
    if (grown) return;
    const id = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(id);
  }, [grown]);
  return grown;
}

export function BudgetsCard({ budgets, names }: { budgets: readonly BudgetStatus[]; names: ReadonlyMap<string, string> }) {
  const grown = useGrown();
  if (budgets.length === 0) return <Card title="Budgets" empty emptyText="No budgets set.">{null}</Card>;

  const used = budgets.filter((b) => b.spent > 0).sort((a, b) => usage(b) - usage(a));
  const untouched = budgets.length - used.length;
  return (
    <Card title="Budgets" meta={`${used.length} of ${budgets.length} in use`}>
      {used.length === 0 && <p className="card__empty">No spending against budgets yet.</p>}
      {used.map((b) => <BudgetRow key={b.categoryId} b={b} name={names.get(b.categoryId) ?? "Category"} grown={grown} />)}
      {untouched > 0 && (
        <Link className="bud__more" to="/settings/budgets">
          {untouched} untouched
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
            <path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      )}
    </Card>
  );
}

function BudgetRow({ b, name, grown }: { b: BudgetStatus; name: string; grown: boolean }) {
  const pct = Math.min(100, Math.round(usage(b) * 100));
  const tone = b.over ? "over" : pct >= 80 ? "warn" : "ok";
  return (
    <div className="bud">
      <div className="bud__top">
        <span className="bud__name">{name}</span>
        <span className={`bud__nums bud__nums--${tone}`}>
          <Money amount={b.spent} tone={b.over ? "neg" : "ink"} className="bud__spent" />
          <span className="bud__sep"> / </span>
          <Money amount={b.limitAmount} className="bud__limit" />
        </span>
      </div>
      <div className="bud__track" role="progressbar" aria-label={`${name} budget used`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <span className={`bud__fill bud__fill--${tone}`} style={{ width: `${grown ? pct : 0}%` }} />
      </div>
    </div>
  );
}
