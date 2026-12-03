// The mortgage as booked against its schedule — a made-up household in
// November 2026: two annuity parts (€162,000 over 334 months + €238,000 over
// 360, 4.1%) cost about €1,964 a month; a statement read only €1,040; the tax
// office pays €540 back each month. Run: npm run test:calc
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./tsAlias.mjs", import.meta.url);
const { isMortgageName, mortgageMonth } = await import("../mortgageCheck.ts");

const syn = { updated_at: "", deleted_at: null };
const nov = new Date(2026, 10, 1);
const part = (id, principal, term) => ({ ...syn, id, property_id: "home", name: id, kind: "annuity", principal, rate: "4.1", fixed_until: null, start_date: "2025-12-01", term_months: term, nhg: false, extra_monthly: "0.00", sort_order: 0 });
const tx = (id, type, amount, note, category_id, day = 27) => ({ ...syn, id, type, amount, note, category_id, date: new Date(2026, 10, day, 12).toISOString(), is_auto_income: false, is_fixed_expense: type === "expense", recurrence_id: null, account_id: "acct" });
const close = (a, b, d = 0.01) => assert.ok(Math.abs(a - b) < d, `${a} ≠ ${b}`);

function bart(transactions) {
  return {
    profile: {}, accounts: [], budgets: [], incomeRecords: [], holdings: [],
    categories: [{ ...syn, id: "hyp", name: "Hypotheek", parent_id: null, is_income_category: false }, { ...syn, id: "ov", name: "Overig inkomen", parent_id: null, is_income_category: true }],
    properties: [{ ...syn, id: "home", name: "Huis", value: "450000", value_date: null, purchase_price: null, purchase_date: null, country: "NL", sort_order: 0 }],
    mortgageParts: [part("101", "162000.00", 334), part("102", "238000.00", 360)],
    transactions,
  };
}

test("mortgage names in the app's languages", () => {
  for (const n of ["Hypotheek", "Mortgage", "Hypothek", "Hipoteca", "Prêt immobilier", "住宅ローン", "房贷"]) assert.ok(isMortgageName(n), n);
  for (const n of ["Huur", "Rent", "Energie", null]) assert.equal(isMortgageName(n), false);
});

test("on schedule: the parts' payment, split into interest and repayment", () => {
  const m = mortgageMonth(bart([]), nov);
  close(m.expected, 1964, 5);
  close(m.interest + m.repayment, m.expected);
  assert.ok(m.interest > m.repayment);
  assert.equal(m.booked, 0);
  assert.equal(m.off, false); // nothing booked: nothing to warn about
});

test("a partly booked payment is flagged; the refund makes it net", () => {
  const m = mortgageMonth(bart([tx("a", "expense", "1040.00", "Hypotheek", "hyp"), tx("r", "income", "540.00", "Belastingdienst (voorlopige teruggaaf nov)", "ov", 16)]), nov);
  close(m.booked, 1040);
  close(m.refund, 540);
  assert.equal(m.off, true);
  close(m.net, 1040 - 540);
});

test("the full payment matches; net is the payment less the refund", () => {
  const m = mortgageMonth(bart([tx("a", "expense", "1964.06", "Hypotheek", "hyp"), tx("r", "income", "540.00", "Belastingdienst (voorlopige teruggaaf nov)", "ov", 16)]), nov);
  assert.equal(m.off, false);
  close(m.net, 1424.06);
});

test("two debits (one per part) add up", () => {
  const m = mortgageMonth(bart([tx("a", "expense", "1040.00", "Hypotheek", "hyp"), tx("b", "expense", "924.06", "Hypotheek deel 2", "hyp", 28)]), nov);
  close(m.booked, 1964.06);
  assert.equal(m.off, false);
});

test("no mortgage parts: no check", () => {
  assert.equal(mortgageMonth({ ...bart([]), mortgageParts: [] }, nov), null);
});
