// Expenses › forecast to the year end with budget sliders. Run: npm run test:calc
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./tsAlias.mjs", import.meta.url);
const { forecastEnd, forecastMonths, planEffect, planRows, restByMonth } = await import("../budgetForecast.ts");

const cat = (id, extra = {}) => ({ id, name: id, icon: "", color_hex: "888888", is_income_category: false, is_fixed_expense: false, parent_id: null, sort_order: 0, is_default: false, updated_at: "", deleted_at: null, ...extra });
const tx = (cat, amount, date, fixed = false) => ({ id: `${cat}${date}${amount}`, type: "expense", amount: String(amount), date: `${date}T12:00:00`, category_id: cat, account_id: null, note: null, is_fixed_expense: fixed, is_auto_income: false, recurrence_id: null, gross_amount: null, spread_months: null, person_id: null, updated_at: "", deleted_at: null });
const budget = (cat, amount, month) => ({ id: `${cat}${month}`, category_id: cat, amount: String(amount), month: `${month}-01`, updated_at: "", deleted_at: null });

// Food 300 a month (budget 250 from June), rent 1000 fixed on the 1st, fun
// 100 a month without a budget. "Now" is 16 September, halfway through.
const months = [5, 6, 7]; // June–August, finished
const data = {
  profile: { currency_code: "EUR" },
  categories: [cat("food"), cat("fun"), cat("rent")],
  budgets: [budget("food", 250, "2026-06")],
  transactions: [
    ...months.flatMap((m) => [tx("food", 300, `2026-${String(m + 1).padStart(2, "0")}-10`), tx("fun", 100, `2026-${String(m + 1).padStart(2, "0")}-12`), tx("rent", 1000, `2026-${String(m + 1).padStart(2, "0")}-01`, true)]),
    tx("food", 100, "2026-09-05"),
    tx("rent", 1000, "2026-09-01", true),
  ],
  loans: [],
  incomeSources: [],
};
const now = new Date(2026, 8, 16, 0, 0, 0);

test("the forecast runs to the year end, or to the next one late in the year", () => {
  assert.deepEqual(forecastEnd(now), new Date(2027, 0, 1));
  assert.deepEqual(forecastEnd(new Date(2026, 11, 3)), new Date(2028, 0, 1));
  assert.equal(forecastMonths(now).length, 4); // Sep–Dec
});

test("plan rows: the budget, else the usual variable spending; fixed has no slider", () => {
  const rows = new Map(planRows(data, now).map((r) => [r.id, r]));
  assert.equal(rows.get("food").base, 250);
  assert.equal(rows.get("food").varSoFar, 100);
  assert.equal(rows.get("fun").budget, null);
  assert.equal(Math.round(rows.get("fun").base), 100);
  assert.equal(rows.get("rent").adjustable, false);
  assert.equal(Math.round(rows.get("rent").usualFix), 1000);
});

test("rest of this month: what's left of the plan, plus the fixed costs not passed yet", () => {
  const food = planRows(data, now).find((r) => r.id === "food");
  const rest = restByMonth(food, 250, now);
  assert.equal(rest[0], 150); // 250 − 100 spent
  assert.deepEqual(rest.slice(1), [250, 250, 250]);
  assert.equal(restByMonth(food, 50, now)[0], 0); // already over the plan: nothing more, never negative
  const rent = planRows(data, now).find((r) => r.id === "rent");
  const f = (now - new Date(2026, 8, 1)) / (new Date(2026, 9, 1) - new Date(2026, 8, 1));
  assert.equal(Math.round(restByMonth(rent, 0, now)[0]), Math.round(1000 * (1 - f)));
});

test("the saving: lower budgets add up over the months left", () => {
  const rows = planRows(data, now);
  assert.equal(planEffect(rows, new Map(), now).saving, 0);
  const e = planEffect(rows, new Map([["food", 200]]), now);
  assert.equal(e.perMonth, 50);
  assert.equal(e.saving, 200); // 50 this month (150 → 100 left) + 3 × 50
  const more = planEffect(rows, new Map([["fun", 150]]), now);
  assert.ok(more.saving < 0);
});
