// Expenses › Spending per category › Ahead (Bart, 3 Dec 2026): spending per
// category forecast to the end of the year, with each category's monthly
// budget on a slider — the forecast follows the sliders live, and the
// difference with the budgets as they are is the saving.
//
// One rule per category (top-level; "" = no category):
//   the rest of this month: what's left of the monthly plan after the
//     variable spending so far (never below 0), plus the part of this month's
//     fixed costs that hasn't passed yet (fixed costs run evenly over the
//     month, as on the live tiles);
//   every later month: the plan plus the usual fixed costs.
// The plan is the budget, or — without one — the usual variable spending
// (calc expectedByCategory: the average of this year's finished months).
//
// Pure, so it's tested with plain node and ported to the apps.

import { expectedByCategory, live, monthProgress } from "./calc";
import { budgetIn } from "./budgetPlan";
import type { Category, FinanceData } from "./types";

export type PlanRow = {
  /** Top-level category id; "" = spending without a category. */
  id: string;
  category?: Category;
  /** Variable spending booked this month so far. */
  varSoFar: number;
  /** This month's fixed costs in full (booked + still to come). */
  fixedMonth: number;
  usualVar: number;
  usualFix: number;
  /** The budget this month (carries on until changed); null = none. */
  budget: number | null;
  /** The plan as it stands: the budget, else the usual variable spending. */
  base: number;
  /** Has variable spending (or a budget) to put a slider on. */
  adjustable: boolean;
};

/** Where the forecast stops (exclusive): 1 January after this year — or,
 *  with fewer than three months left, after next year. */
export function forecastEnd(now: Date) {
  return new Date(now.getFullYear() + (now.getMonth() >= 9 ? 2 : 1), 0, 1);
}

/** The months from this one up to `end` (exclusive), as 1sts. */
export function forecastMonths(now: Date, end = forecastEnd(now)) {
  const out: Date[] = [];
  for (let d = new Date(now.getFullYear(), now.getMonth(), 1); d < end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) out.push(d);
  return out;
}

export function planRows(data: FinanceData, now: Date): PlanRow[] {
  const month = new Date(now.getFullYear(), now.getMonth(), 1);
  const exp = expectedByCategory(data, month, now);
  const budgets = live(data.budgets);
  const cats = live(data.categories).filter((c) => !c.is_income_category && c.parent_id === null);
  const byId = new Map(cats.map((c) => [c.id, c]));
  const ids = new Set<string>([...exp.keys()].filter((id) => id === "" || byId.has(id)));
  for (const c of cats) if (budgetIn(budgets, c.id, month) !== null) ids.add(c.id);
  const rows: PlanRow[] = [];
  for (const id of ids) {
    const e = exp.get(id) ?? { spent: 0, fixed: 0, usualVar: 0, usualFix: 0, fixedMonth: 0, expected: 0 };
    const budget = id ? budgetIn(budgets, id, month) : null;
    const varSoFar = Math.max(e.spent - e.fixed, 0);
    const usualVar = Math.max(e.usualVar, 0);
    const row: PlanRow = {
      id,
      category: byId.get(id),
      varSoFar,
      fixedMonth: e.fixedMonth,
      usualVar,
      usualFix: e.usualFix,
      budget,
      base: budget ?? usualVar,
      adjustable: id !== "" && (budget !== null || usualVar > 0.5 || varSoFar > 0.5),
    };
    if (row.base > 0.005 || row.fixedMonth > 0.005 || row.usualFix > 0.005 || row.varSoFar > 0.005) rows.push(row);
  }
  return rows.sort((a, b) => b.base + b.usualFix - (a.base + a.usualFix));
}

/** What `row` is expected to cost per month from `now` to `end`, its
 *  variable part held to `plan` a month. Index 0 = the rest of this month. */
export function restByMonth(row: PlanRow, plan: number, now: Date, end = forecastEnd(now)) {
  const f = Math.min(Math.max(monthProgress(now), 0), 1);
  return forecastMonths(now, end).map((_, i) => (i === 0 ? Math.max(plan - row.varSoFar, 0) + row.fixedMonth * (1 - f) : Math.max(plan, 0) + row.usualFix));
}

/** The forecast with `plans` (id → monthly budget) against the plans as they
 *  stand: total spending to `end` either way, and the saving (positive =
 *  less spent), in all and per full month. */
export function planEffect(rows: PlanRow[], plans: Map<string, number>, now: Date, end = forecastEnd(now)) {
  let before = 0, after = 0, perMonth = 0;
  for (const r of rows) {
    const plan = plans.get(r.id) ?? r.base;
    before += restByMonth(r, r.base, now, end).reduce((a, b) => a + b, 0);
    after += restByMonth(r, plan, now, end).reduce((a, b) => a + b, 0);
    perMonth += r.base - plan;
  }
  return { before, after, saving: before - after, perMonth };
}
