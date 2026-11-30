import { useMemo } from "react";
import { useAccounts, useCategories, useRecentTransactions } from "../../api/hooks";
import type { Transaction } from "../../api/types";
import { categoryColor } from "../../lib/categoryColor";
import { dayLabel } from "../../lib/format";
import { Money } from "../../ui/Money";
import { Card, RowSkeleton } from "./DashboardCard";

const SHOWN = 3;
type Names = ReadonlyMap<string, string>;

function toNames(items: readonly { id: string; name: string }[] | undefined): Names {
  return new Map((items ?? []).map((item) => [item.id, item.name]));
}

export function RecentCard() {
  const recent = useRecentTransactions();
  const accounts = useAccounts();
  const categories = useCategories();
  const accountNames = useMemo(() => toNames(accounts.data), [accounts.data]);
  const categoryNames = useMemo(() => toNames(categories.data), [categories.data]);

  if (recent.isLoading) return <Card title="Recent"><RowSkeleton n={2} /></Card>;
  if (recent.isError && !recent.data) {
    return <Card title="Recent" empty emptyText="Couldn't load recent transactions.">{null}</Card>;
  }
  const rows = (recent.data ?? []).slice(0, SHOWN);
  return (
    <Card title="Recent" empty={rows.length === 0} emptyText="No transactions yet.">
      {rows.map((t) => <RecentRow key={t.id} t={t} accounts={accountNames} categories={categoryNames} />)}
    </Card>
  );
}

function tileColor(t: Transaction): string {
  if (t.type === "income") return "var(--pos)";
  if (t.type === "transfer") return "var(--ink-faint)";
  return categoryColor(t.categoryId ?? t.id);
}

function titleOf(t: Transaction, categories: Names): string {
  const fallback = t.type === "income" ? "Income" : t.type === "transfer" ? "Transfer" : "Expense";
  return t.note?.trim() || categories.get(t.categoryId ?? "") || fallback;
}

function placeOf(t: Transaction, accounts: Names): string {
  if (t.type !== "transfer") return accounts.get(t.accountId ?? "") ?? "Account";
  return `${accounts.get(t.fromAccountId ?? "") ?? "Account"} to ${accounts.get(t.toAccountId ?? "") ?? "Account"}`;
}

function RecentRow({ t, accounts, categories }: { t: Transaction; accounts: Names; categories: Names }) {
  const title = titleOf(t, categories);
  const amount = t.type === "expense" ? -t.amount : t.amount;
  return (
    <div className="recent">
      <span className="recent__tile" style={{ background: tileColor(t) }} aria-hidden="true">
        {title.slice(0, 1).toUpperCase()}
      </span>
      <span className="recent__text">
        <span className="recent__title">{title}</span>
        <span className="recent__sub">{`${placeOf(t, accounts)} · ${dayLabel(t.txnDate)}`}</span>
      </span>
      <Money amount={amount} signed={t.type !== "transfer"} className="recent__amt" />
    </div>
  );
}
