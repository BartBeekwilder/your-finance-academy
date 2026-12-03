// The subscription radar. Run: npm run test:calc
import { test } from "node:test";
import assert from "node:assert/strict";
import { subscriptions } from "../subscriptions.ts";

const tx = (cat, note, amount, date) => ({ id: `${cat}${note}${date}`, type: "expense", amount: String(amount), date: `${date}T12:00:00`, category_id: cat, account_id: null, note, is_fixed_expense: true, is_auto_income: false, recurrence_id: null, spread_of: null, spread_months: null, updated_at: "", deleted_at: null });
const categories = [{ id: "home", name: "Home" }, { id: "ins", name: "Insurance" }];

test("a fixed cost under a new name carries on, not stopped", () => {
  const data = {
    categories,
    transactions: [
      ...["2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01"].map((d) => tx("home", "Mortgage", 1400, d)),
      tx("home", "Bank BV", 1400, "2026-11-27"),
    ],
  };
  const subs = subscriptions(data, new Date(2026, 11, 3, 12));
  assert.equal(subs.length, 1);
  assert.equal(subs[0].status, "running");
  assert.equal(subs[0].tx.note, "Bank BV");
});

test("one that really ended still stops; a different category doesn't carry it on", () => {
  const data = {
    categories,
    transactions: [
      ...["2026-05-01", "2026-06-01", "2026-07-01"].map((d) => tx("ins", "Old policy", 30, d)),
      ...["2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01", "2026-12-01"].map((d) => tx("home", "Mortgage", 1400, d)),
    ],
  };
  const subs = subscriptions(data, new Date(2026, 11, 3, 12));
  assert.equal(subs.find((s) => s.name === "Old policy").status, "stopped");
  assert.equal(subs.find((s) => s.name === "Mortgage").status, "running");
});
