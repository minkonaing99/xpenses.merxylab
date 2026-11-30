import { describe, expect, it } from "vitest";
import { DEFAULT_DASHBOARD_PREFERENCES, loadDashboardPreferences, moveDashboardGroup } from "./dashboardPreferences";

describe("dashboard preferences", () => {
  it("falls back for malformed external storage", () => {
    expect(loadDashboardPreferences({ getItem: () => "bad" })).toEqual(DEFAULT_DASHBOARD_PREFERENCES);
    expect(loadDashboardPreferences({ getItem: () => JSON.stringify({ order: ["wrong"], visible: {} }) }))
      .toEqual(DEFAULT_DASHBOARD_PREFERENCES);
  });

  it("reorders without mutating the previous value", () => {
    const original = { order: [...DEFAULT_DASHBOARD_PREFERENCES.order], visible: { ...DEFAULT_DASHBOARD_PREFERENCES.visible } };
    const next = moveDashboardGroup(original, "spend", -2);
    expect(original.order).toEqual(["upcoming", "accountsBudgets", "spend"]);
    expect(next.order).toEqual(["spend", "upcoming", "accountsBudgets"]);
  });

  it("adds the recent card as visible to a stored layout saved before it existed", () => {
    const stored = { order: ["spend", "upcoming", "accountsBudgets"], visible: { upcoming: true, accounts: false, budgets: true, spend: true } };
    const loaded = loadDashboardPreferences({ getItem: () => JSON.stringify(stored) });
    expect(loaded.visible.recent).toBe(true);
    expect(loaded.visible.accounts).toBe(false);
    expect(loaded.order).toEqual(["spend", "upcoming", "accountsBudgets"]);
  });
});
