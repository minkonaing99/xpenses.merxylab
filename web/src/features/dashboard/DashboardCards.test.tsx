import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../lib/api", async (orig) => {
  const actual = await orig<typeof import("../../lib/api")>();
  return { ...actual, api: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), del: vi.fn() } };
});

import { api } from "../../lib/api";
import { fakeGet, renderApp } from "../../test/utils";
import { money } from "../../test/money";
import { BudgetsCard } from "./BudgetsCard";
import { RecentCard } from "./RecentCard";

const names = new Map([["c1", "Food"], ["c2", "Rent"]]);
const budget = (categoryId: string, spent: number, over = false) => ({ id: categoryId, categoryId, limitAmount: 10000, spent, over });

afterEach(() => vi.clearAllMocks());

describe("BudgetsCard", () => {
  it("says when no budgets are set", () => {
    renderApp(<BudgetsCard budgets={[]} names={names} />);
    expect(screen.getByText("No budgets set.")).toBeInTheDocument();
  });

  it("says when nothing is spent yet and still links to the budgets", () => {
    renderApp(<BudgetsCard budgets={[budget("c1", 0), budget("c2", 0)]} names={names} />);
    expect(screen.getByText("No spending against budgets yet.")).toBeInTheDocument();
    expect(screen.getByText("0 of 2 in use")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "2 untouched" })).toBeInTheDocument();
  });

  it("caps an over-budget bar at 100% and tints its spend", () => {
    renderApp(<BudgetsCard budgets={[budget("c1", 15000, true)]} names={names} />);
    expect(screen.getByRole("progressbar", { name: "Food budget used" })).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByText(money("฿150.00"))).toHaveStyle({ color: "var(--neg)" });
  });
});

describe("RecentCard", () => {
  const routes = (transactions: unknown) =>
    fakeGet({ "/transactions": transactions, "/accounts": [], "/categories": [] }) as never;

  it("shows an empty state", async () => {
    vi.mocked(api.get).mockImplementation(routes([]));
    renderApp(<RecentCard />);
    expect(await screen.findByText("No transactions yet.")).toBeInTheDocument();
  });

  it("shows an error state when the request fails", async () => {
    vi.mocked(api.get).mockImplementation(((path: string) =>
      path.startsWith("/transactions") ? Promise.reject(new Error("down")) : Promise.resolve([])) as never);
    renderApp(<RecentCard />);
    expect(await screen.findByText("Couldn't load recent transactions.")).toBeInTheDocument();
  });

  it("shows a transfer unsigned with both accounts", async () => {
    vi.mocked(api.get).mockImplementation(fakeGet({
      "/transactions": [{
        id: "t1", type: "transfer", amount: 5000, note: null, categoryId: null, accountId: null,
        fromAccountId: "a1", toAccountId: "a2", txnDate: "2020-01-02", updatedAt: "2020-01-02T00:00:00.000Z",
      }],
      "/accounts": [{ id: "a1", name: "Cash" }, { id: "a2", name: "Bank" }],
      "/categories": [],
    }) as never);
    renderApp(<RecentCard />);
    expect(await screen.findByText("Transfer")).toBeInTheDocument();
    expect(await screen.findByText(/^Cash to Bank · /)).toBeInTheDocument();
    expect(screen.getByText(money("฿50.00"))).toBeInTheDocument();
  });
});
