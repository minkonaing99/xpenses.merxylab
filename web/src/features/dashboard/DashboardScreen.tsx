import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  useAccounts,
  useAnomalies,
  useBudgets,
  useCategories,
  useCategorySpend,
  useSummary,
  useUpcoming,
} from "../../api/hooks";
import type { Category, CategorySpend, UpcomingRecurring } from "../../api/types";
import { AnomalyCards } from "../insights/InsightsCards";
import { useMonth } from "../../app/MonthContext";
import { dayLabel } from "../../lib/format";
import { categoryColor } from "../../lib/categoryColor";
import { useEntrance } from "../../lib/useEntrance";
import { AnimatedMoney } from "../../ui/AnimatedMoney";
import { Money } from "../../ui/Money";
import { MonthSwitcher } from "../../ui/MonthSwitcher";
import { BudgetsCard } from "./BudgetsCard";
import { Card, RowSkeleton } from "./DashboardCard";
import { RecentCard } from "./RecentCard";
import { loadDashboardPreferences } from "./dashboardPreferences";
import "./DashboardScreen.css";

function greeting(now = new Date()): string {
  const h = now.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

let balanceVisibleThisSession = false;

export function DashboardScreen() {
  const { month } = useMonth();
  const summary = useSummary(month);
  const accounts = useAccounts();
  const budgets = useBudgets(month);
  const categories = useCategories();
  const spend = useCategorySpend(month);
  const anomalies = useAnomalies(month);
  const upcoming = useUpcoming(30);

  const catName = useMemo(() => {
    const m = new Map<string, string>();
    (categories.data ?? []).forEach((c: Category) => m.set(c.id, c.name));
    return m;
  }, [categories.data]);

  const netWorth = (accounts.data ?? []).reduce((s, a) => s + a.balance, 0);
  const spent = summary.data?.monthExpense ?? 0;
  const income = summary.data?.monthIncome ?? 0;
  const net = summary.data?.monthNet ?? 0;

  const stageRef = useEntrance<HTMLDivElement>();
  const [shown, setShown] = useState(balanceVisibleThisSession);
  const [preferences] = useState(loadDashboardPreferences);

  const groups: Record<typeof preferences.order[number], ReactNode> = {
    upcoming: preferences.visible.upcoming && upcoming.data && upcoming.data.length > 0 ? <Card title="Upcoming">
      {upcoming.data.map((u) => <UpcomingRow key={`${u.id}-${u.date}`} u={u} name={catName.get(u.categoryId ?? "")} />)}
    </Card> : null,
    accountsBudgets: <>
      {preferences.visible.accounts && <Card title="Accounts">
        {(accounts.data ?? []).map((a) => <div key={a.id} className="acct">
          <span className="acct__name">{a.name}{(a.reserved ?? 0) > 0 && <small>Available <Money amount={a.available ?? a.balance} /></small>}</span>
          <Money amount={a.balance} className="acct__bal" />
        </div>)}
        {accounts.isLoading && <RowSkeleton n={2} />}
      </Card>}
      {preferences.visible.budgets && (budgets.data
        ? <BudgetsCard budgets={budgets.data} names={catName} />
        : <Card title="Budgets" empty={budgets.isError} emptyText="Couldn't load budgets."><RowSkeleton n={2} /></Card>)}
    </>,
    spend: preferences.visible.spend ? <Card title="Where it went" empty={(spend.data ?? []).length === 0}
      emptyText="Nothing spent yet this month."><SpendList items={spend.data ?? []} /></Card> : null,
  };

  return (
    <div className="dash" ref={stageRef}>
      <header className="dash__top">
        <div>
          <p className="dash__hi">{greeting()}</p>
          <h1 className="dash__greet">Your overview</h1>
        </div>
        <Link className="dash__customize" to="/settings">Settings</Link>
      </header>

      <section className="hero">
        <div className="hero__head">
          <span className="hero__label">Total balance</span>
          <MonthSwitcher />
        </div>
        <button
          className="hero__amount-btn"
          onClick={() => setShown((value) => {
            balanceVisibleThisSession = !value;
            return !value;
          })}
          aria-label={shown ? "Hide balance" : "Show balance"}
        >
          {shown ? (
            <AnimatedMoney amount={netWorth} className="hero__amount" color="var(--ink)" />
          ) : (
            <span className="hero__amount hero__amount--masked" aria-hidden="true">
              ฿ ∗∗∗∗∗∗
            </span>
          )}
        </button>
        <dl className="hero__strip">
          <div><dt>In</dt><dd><Money amount={income} signed /></dd></div>
          <div><dt>Out</dt><dd><Money amount={-spent || 0} signed /></dd></div>
          <div><dt>Net</dt><dd><Money amount={net} signed /></dd></div>
        </dl>
      </section>

      {anomalies.data && anomalies.data.length > 0 && (
        <AnomalyCards month={month} anomalies={anomalies.data} />
      )}

      {preferences.visible.recent && <RecentCard />}

      {preferences.order.map((group) => <div key={group}
        className={`dash__group${group === "accountsBudgets" ? " dash__group--paired" : ""}`}>
        {groups[group]}
      </div>)}
    </div>
  );
}

function UpcomingRow({ u, name }: { u: UpcomingRecurring; name?: string }) {
  return (
    <div className="up">
      <span className="up__name">{u.note || name || u.type}</span>
      <span className="up__right">
        <span className="up__date">{dayLabel(u.date)}</span>
        <Money amount={u.amount} tone={u.type === "income" ? "pos" : "neg"} className="up__amt" />
      </span>
    </div>
  );
}

function SpendList({ items }: { items: CategorySpend[] }) {
  const total = items.reduce((s, i) => s + i.total, 0) || 1;
  return (
    <ol className="spend">
      {[...items]
        .sort((a, b) => b.total - a.total)
        .map((i) => {
          const pct = Math.round((i.total / total) * 100);
          return (
            <li key={i.categoryId} className="spend__row">
              <div className="spend__line">
                <span className="spend__name">{i.name}</span>
                <Money amount={i.total} className="spend__amt" />
              </div>
              <div className="spend__barrow">
                <span className="spend__track">
                  <span className="spend__fill" style={{ width: `${pct}%`, background: categoryColor(i.categoryId) }} />
                </span>
                <span className="spend__pct num">{pct}%</span>
              </div>
            </li>
          );
        })}
    </ol>
  );
}
