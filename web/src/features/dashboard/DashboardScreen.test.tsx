import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../lib/api", async (orig) => {
  const actual = await orig<typeof import("../../lib/api")>();
  return { ...actual, api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), del: vi.fn() } };
});

import { api } from "../../lib/api";
import { DashboardScreen } from "./DashboardScreen";
import { fakeGet, renderApp } from "../../test/utils";
import { money } from "../../test/money";
import { today } from "../../lib/format";

const accounts = [
  { id: "a1", name: "Cash", type: "cash", startingBalance: 0, balance: 12000, reserved: 3000, available: 9000 },
  { id: "a2", name: "Bank", type: "bank", startingBalance: 0, balance: 8000, reserved: 0, available: 8000 },
];
const summary = { accounts, monthIncome: 50000, monthExpense: 30000, monthNet: 20000 };
const budgets = [
  { id: "b1", categoryId: "c1", limitAmount: 100000, spent: 30000, over: false },
  { id: "b2", categoryId: "c2", limitAmount: 50000, spent: 0, over: false },
  { id: "b3", categoryId: "c3", limitAmount: 100000, spent: 90000, over: false },
];
const categories = [{ id: "c1", name: "Food" }, { id: "c2", name: "Rent" }, { id: "c3", name: "Fun" }];
const txn = (id: string, type: string, amount: number, note: string | null, categoryId: string | null, accountId: string) => ({
  id, type, amount, note, categoryId, accountId, fromAccountId: null, toAccountId: null,
  txnDate: today(), updatedAt: "2026-07-08T00:00:00.000Z",
});
const recent = [
  txn("t1", "expense", 6000, "Latte", "c1", "a1"),
  txn("t2", "expense", 3000, null, "c3", "a2"),
  txn("t3", "income", 45000, "Salary", null, "a1"),
  txn("t4", "expense", 100, "Older", "c1", "a1"),
];
const spend = [{ categoryId: "c1", name: "Food", total: 30000 }];
const anomalies = [
  { type: "budget_burn", categoryId: "c1", name: "Food", spent: 85000, limit: 100000, pct: 0.85 },
];

beforeEach(() => {
  vi.mocked(api.get).mockImplementation(
    fakeGet({
      "/reports/summary": summary,
      "/reports/category-spend": spend,
      "/accounts": accounts,
      "/budgets": budgets,
      "/categories": categories,
      "/insights/anomalies": anomalies,
      "/transactions": recent,
    }) as never,
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("DashboardScreen", () => {
  it("shows net worth summed from account balances", async () => {
    renderApp(<DashboardScreen />);
    fireEvent.click(await screen.findByRole("button", { name: /balance/ }));
    // 12000 + 8000 = 20000 satang = ฿200.00
    expect(await screen.findByText(money("฿200.00"))).toBeInTheDocument();
    expect(screen.getByText("Total balance")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hide balance" }));
  });

  it("shows signed in, out and net in the balance card", async () => {
    renderApp(<DashboardScreen />);
    expect(await screen.findByText(money("+฿500.00"))).toBeInTheDocument();
    expect(screen.getByText(money("-฿300.00"))).toBeInTheDocument();
    expect(screen.getByText(money("+฿200.00"))).toBeInTheDocument();
    expect(screen.getByText("In")).toBeInTheDocument();
    expect(screen.getByText("Out")).toBeInTheDocument();
    expect(screen.queryByText(/net this month/)).not.toBeInTheDocument();
  });

  it("lists only budgets in use, fullest first, with a link to the rest", async () => {
    renderApp(<DashboardScreen />);
    expect(await screen.findByText("2 of 3 in use")).toBeInTheDocument();
    const bars = screen.getAllByRole("progressbar");
    expect(bars.map((b) => b.getAttribute("aria-valuenow"))).toEqual(["90", "30"]);
    expect(screen.queryByText("Rent")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "1 untouched" })).toHaveAttribute("href", "/settings/budgets");
    expect(screen.getAllByText(money("฿1,000.00")).length).toBeGreaterThan(0);
  });

  it("grows budget bars from zero when motion is allowed", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} }));
    renderApp(<DashboardScreen />);
    const bar = (await screen.findAllByRole("progressbar"))[1];
    const fill = bar.firstElementChild as HTMLElement;
    await waitFor(() => expect(fill.style.width).toBe("30%"));
  });

  it("shows the three most recent transactions", async () => {
    renderApp(<DashboardScreen />);
    const card = (await screen.findByRole("heading", { name: "Recent" })).closest("section") as HTMLElement;
    expect(await within(card).findByText("Latte")).toBeInTheDocument();
    expect(within(card).getByText("Fun")).toBeInTheDocument();
    expect(within(card).getByText("Salary")).toBeInTheDocument();
    expect(within(card).queryByText("Older")).not.toBeInTheDocument();
    expect(within(card).getAllByText("Cash · Today").length).toBe(2);
    expect(within(card).getByText(money("-฿60.00"))).toBeInTheDocument();
    expect(within(card).getByText(money("+฿450.00"))).toBeInTheDocument();
  });

  it("hides the recent card when turned off in preferences", async () => {
    const layout = JSON.stringify({
      order: ["upcoming", "accountsBudgets", "spend"],
      visible: { upcoming: true, accounts: true, budgets: true, spend: true, recent: false },
    });
    vi.stubGlobal("localStorage", { getItem: (key: string) => (key === "xpenses.dashboard-layout.v1" ? layout : null), setItem: () => {} });
    renderApp(<DashboardScreen />);
    await screen.findByText("Total balance");
    expect(screen.queryByRole("heading", { name: "Recent" })).not.toBeInTheDocument();
  });

  it("shows pot-adjusted account availability", async () => {
    renderApp(<DashboardScreen />);
    expect(await screen.findByText((_text, node) =>
      node?.tagName === "SMALL" && node.textContent === "Available ฿90.00",
    )).toBeInTheDocument();
  });

  it("masks the balance until tapped", async () => {
    const view = renderApp(<DashboardScreen />);
    const reveal = await screen.findByRole("button", { name: "Show balance" });
    expect(screen.getByText(/∗∗∗/)).toBeInTheDocument();

    fireEvent.click(reveal);
    expect(screen.getByRole("button", { name: "Hide balance" })).toBeInTheDocument();
    // hero now shows the real balance (netWorth = ฿200.00)
    expect(screen.getAllByText(money("฿200.00")).length).toBeGreaterThan(0);
    view.unmount();
    renderApp(<DashboardScreen />);
    expect(await screen.findByRole("button", { name: "Hide balance" })).toBeInTheDocument();
  });

  it("renders budgets and category spend once loaded", async () => {
    renderApp(<DashboardScreen />);
    expect(await screen.findAllByText("Food")).not.toHaveLength(0);
    expect(screen.getByText("Budgets")).toBeInTheDocument();
    expect(screen.getByText("Where it went")).toBeInTheDocument();
  });

  it("does not request or render the removed month-end forecast", async () => {
    renderApp(<DashboardScreen />);
    await screen.findByText("Total balance");
    expect(screen.queryByText("Month-end forecast")).not.toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalledWith(expect.stringContaining("/insights/forecast"));
  });

  it("shows a dismissible anomaly card and hides it on dismiss", async () => {
    window.localStorage?.clear();
    renderApp(<DashboardScreen />);
    expect(await screen.findByText(/85% through its budget/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText(/85% through its budget/)).not.toBeInTheDocument();
  });

  it("links Home to Settings", async () => {
    renderApp(<DashboardScreen />);
    expect(await screen.findByRole("link", { name: "Settings" })).toHaveAttribute("href", "/settings");
  });
});
