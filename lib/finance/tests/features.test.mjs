// The four features of 30 Nov 2026 (Bart: "doe 1, 2, 3, 5"): the payday
// outlook, known extras in the forecast, the subscription radar and the tax
// return helper. On the demo household. Run: npm run test:calc
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

register("./tsAlias.mjs", import.meta.url);
const { yearForecast, accountFlows, live } = await import("../calc.ts");
const { extrasIn, extrasBetween, bookedAs, suggestedExtras } = await import("../extras.ts");
const { paydayOutlook, nextPayday } = await import("../payday.ts");
const { subscriptions, priceChanges } = await import("../subscriptions.ts");
const { taxReturn, taxYearFor } = await import("../taxReturn.ts");
const { buildDemoData } = await import("../demo.ts");

const close = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);
const now = new Date(2026, 1, 10, 9, 0); // 10 February, salary due on the 25th
const demo = () => buildDemoData(now);
const extra = (o) => ({ id: `x-${o.name}`, type: "expense", month: 3, day: 15, amount: "600.00", ...o });
const withExtras = (d, extras) => ({ ...d, profile: { ...d.profile, known_extras: extras } });
const meta = { updated_at: "", deleted_at: null, is_auto_income: false, is_fixed_expense: false, recurrence_id: null, account_id: null, category_id: null };

// ---- 2. Known extras
test("an extra counts in its month's forecast, income and spending apart", () => {
  const base = demo();
  const d = withExtras(base, [extra({ name: "Car insurance", month: 3 }), extra({ name: "Holiday pay", type: "income", month: 5, day: 25, amount: "3100.00" })]);
  const before = yearForecast(base, now), after = yearForecast(d, now);
  // Months from February: index 1 = March, 3 = May.
  close(after[1].spent - before[1].spent, 600);
  close(after[3].income - before[3].income, 3100);
  close(after[0].spent - before[0].spent, 0);
  close(after[2].income - before[2].income, 0);
});

test("once booked, the extra doesn't count twice", () => {
  const base = demo();
  const e = extra({ name: "Car insurance", month: 2, day: 20 });
  const booked = { ...base, transactions: [...base.transactions, { ...meta, id: "ci", type: "expense", amount: "612.40", date: new Date(2026, 1, 9, 10).toISOString(), note: "Car insurance 2026" }] };
  assert.ok(bookedAs(booked, e, 2026));
  close(extrasIn(withExtras(booked, [e]), 2026, 1, now).spent, 0);
  close(extrasIn(withExtras(base, [e]), 2026, 1, now).spent, 600);
});

test("this month: only while its day is still ahead", () => {
  const base = demo();
  const e = extra({ name: "Gym yearly", month: 2, day: 5 });
  close(extrasIn(withExtras(base, [e]), 2026, 1, now).spent, 0);
});

test("extras between two moments, next year's too", () => {
  const d = withExtras(demo(), [extra({ name: "Tax refund", type: "income", month: 1, day: 30, amount: "400.00" })]);
  const list = extrasBetween(d, new Date(2026, 11, 1), new Date(2027, 1, 1));
  assert.equal(list.length, 1);
  assert.equal(list[0].date.getFullYear(), 2027);
});

test("a holiday pay suggestion from the gross pay, in May, not twice", () => {
  const d = demo();
  const [s] = suggestedExtras(d, { holidayPay: "Holiday pay" });
  assert.equal(s.month, 5);
  assert.ok(Number(s.amount) > 0 && Number(s.amount) < 12 * 0.08 * Number(d.profile.expected_gross_monthly));
  assert.equal(suggestedExtras(withExtras(d, [{ ...s, id: "h" }]), { holidayPay: "Holiday pay" }).length, 0);
});

// ---- 1. Payday outlook
test("payday: this month's while the salary isn't in, next month's after", () => {
  const d = demo();
  const p = nextPayday(d, now);
  assert.equal(p.date.getDate(), 25);
  assert.equal(p.date.getMonth(), 1);
  const after = new Date(2026, 1, 27, 9);
  const d2 = buildDemoData(after);
  assert.equal(nextPayday(d2, after).date.getMonth(), 2);
});

test("payday outlook: starts at the everyday accounts, ends after every cost and the usual spending", () => {
  const d = demo();
  const o = paydayOutlook(d, now);
  const flows = accountFlows(d, now);
  const start = live(d.accounts).filter((a) => ["checking", "cash", "credit"].includes(a.type)).reduce((s, a) => s + Number(a.balance) + (flows.get(a.id) ?? 0), 0);
  close(o.start, start);
  assert.equal(o.days.length, 16); // 10 … 25 February
  close(o.endBalance, o.start + o.events.reduce((s, e) => s + e.amount, 0) - o.variable, 0.02);
  // Free per day × the time left + what's coming = what's there now.
  const span = (new Date(2026, 1, 25, 23, 59, 59).getTime() - now.getTime()) / 86_400_000;
  close(o.freePerDay * span, o.start + o.events.reduce((s, e) => s + e.amount, 0), 0.05);
  assert.ok(o.low.balance <= o.days[0].balance + 0.01);
});

test("payday outlook: a known extra before payday is in it on its day", () => {
  const base = demo();
  const d = withExtras(base, [extra({ name: "Road tax", month: 2, day: 18, amount: "250.00" })]);
  const a = paydayOutlook(base, now), b = paydayOutlook(d, now);
  const day = b.days.find((x) => x.date.getDate() === 18);
  assert.ok(day.events.some((e) => e.name === "Road tax" && e.amount === -250));
  close(a.endBalance - b.endBalance, 250);
});

test("payday outlook: next month's fixed costs before payday count when payday is next month", () => {
  const at = new Date(2026, 1, 27, 9);
  const d = buildDemoData(at);
  const o = paydayOutlook(d, at);
  assert.equal(o.payday.getMonth(), 2);
  const fixedInMarch = o.events.filter((e) => e.kind === "fixed" && e.date.getMonth() === 2);
  assert.ok(fixedInMarch.length > 0, "March's fixed costs before the 25th");
  assert.ok(fixedInMarch.every((e) => e.date.getDate() <= 25));
});

test("no payday set: no outlook", () => {
  const d = demo();
  assert.equal(paydayOutlook({ ...d, profile: { ...d.profile, payday_day: null } }, now), null);
});

// ---- 3. Subscription radar
test("subscriptions: fixed costs per chain, yearly cost, a price rise found", () => {
  const d = demo();
  const subs = subscriptions(d, now);
  assert.ok(subs.length > 0);
  for (const s of subs) if (s.status !== "stopped") close(s.perYear, s.amount * 12);
  // Raise one fixed cost this month: it shows as a change.
  // A fixed cost with the same amount every month (not energy, which varies by use).
  const steady = subs.find((s) => !s.varies && s.status === "running" && s.months >= 3);
  assert.ok(steady, "a steady fixed cost in the demo");
  const last = d.transactions.filter((t) => t.is_fixed_expense && !t.deleted_at && (t.recurrence_id ?? t.id) === steady.key && new Date(t.date) <= now).sort((a, b) => b.date.localeCompare(a.date))[0];
  assert.equal(new Date(last.date).getMonth(), 1, "booked this month");
  const raised = { ...d, transactions: d.transactions.map((t) => (t.id === last.id ? { ...t, amount: (Number(t.amount) + 2).toFixed(2) } : t)) };
  const ch = priceChanges(subscriptions(raised, now), now);
  assert.ok(ch.some((s) => s.key === steady.key && Math.abs(s.amount - s.before - 2) < 0.01 && s.changedAt.getMonth() === 1), JSON.stringify(ch.map((s) => [s.name, s.amount, s.before])));
  // Energy (by use) never reads as a price change.
  assert.ok(priceChanges(subs, now).every((s) => !s.varies));
});

test("subscriptions: one not seen for two months is stopped and costs nothing a year", () => {
  const d = demo();
  const subs = subscriptions(d, now);
  const s = subs[0];
  const gone = { ...d, transactions: d.transactions.filter((t) => !(t.is_fixed_expense && (t.recurrence_id ?? t.id) === s.key && new Date(t.date) >= new Date(2025, 11, 1))) };
  const after = subscriptions(gone, now).find((x) => x.key === s.key);
  if (after) { assert.equal(after.status, "stopped"); assert.equal(after.perYear, 0); }
});

// ---- 5. Tax return helper
test("tax return: this year's 1 January balances are the accounts', the home's interest is the year's", () => {
  const d = demo();
  const r = taxReturn(d, 2026, now);
  assert.ok(r.known);
  close(r.bankTotal, live(d.accounts).filter((a) => a.type !== "investment" && !(a.type === "credit" && Number(a.balance) < 0)).reduce((s, a) => s + Number(a.balance), 0));
  assert.ok(r.home.length === 1 && r.home[0].interest > 0 && r.home[0].debtEnd < r.home[0].debtStart);
  assert.ok(r.debtTotal > 0, "the demo's loans on 1 January");
});

test("tax return: an earlier year without a close is unknown; with a close it's the close's", () => {
  const d = demo();
  assert.equal(taxReturn(d, 2025, now).known, false);
  const acc = live(d.accounts)[0];
  const closed = { ...d, profile: { ...d.profile, year_closes: [{ year: 2025, closed_at: "", accounts_start: { [acc.id]: 1234.5 }, summary: { income: 0, spent: 0, saved: 0, savingsRate: 0, equity: 0 }, points: 0 }] } };
  const r = taxReturn(closed, 2025, now);
  assert.ok(r.known);
  close(r.bankTotal, 1234.5);
});

test("tax return: gifts and medical costs found, insurance premiums not", () => {
  const d = demo();
  const cats = [{ ...d.categories[0], id: "zorg", name: "Zorgkosten", is_income_category: false, parent_id: null }, { ...d.categories[0], id: "gift", name: "Goede doelen", is_income_category: false, parent_id: null }];
  const tx = [
    { ...meta, id: "t1", type: "expense", amount: "80.00", date: new Date(2025, 5, 1, 12).toISOString(), category_id: "zorg", note: "Tandarts" },
    { ...meta, id: "t2", type: "expense", amount: "140.00", date: new Date(2025, 5, 1, 12).toISOString(), category_id: "zorg", note: "Zorgverzekering premie" },
    { ...meta, id: "t3", type: "expense", amount: "25.00", date: new Date(2025, 6, 1, 12).toISOString(), category_id: "gift", note: "KWF" },
  ];
  const base = taxReturn({ ...d, categories: [...d.categories, ...cats] }, 2025, now);
  const r = taxReturn({ ...d, categories: [...d.categories, ...cats], transactions: [...d.transactions, ...tx] }, 2025, now);
  close(r.careTotal - base.careTotal, 80);
  close(r.giftsTotal - base.giftsTotal, 25);
  assert.ok(r.care.every((t) => !t.is_fixed_expense));
});

test("the year to prepare: last year until June, this year from July", () => {
  assert.equal(taxYearFor(new Date(2027, 2, 1)), 2026);
  assert.equal(taxYearFor(new Date(2026, 7, 1)), 2026);
});
