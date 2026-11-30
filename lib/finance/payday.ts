import { accountFlows, bookedSalary, live, num, projectedNetIncome, summarize } from "./calc";
import { extrasBetween } from "./extras";
import { upcomingFixedCosts } from "./recurring";
import type { FinanceData, Transaction } from "./types";

// "Haal ik het tot payday?" (Bart, 30 Nov): the money on your everyday
// accounts day by day until the next salary — the fixed costs and known
// extras still to come on their own day, and the usual variable spending
// spread over the days — so you see beforehand whether it gets tight. And
// what you can spend a day until then.
//
// Everyday accounts: current accounts, cash and credit cards (savings and
// investment accounts are left alone).

const DAY = 86_400_000;
const EVERYDAY = new Set(["checking", "cash", "credit"]);

export type PaydayEvent = { date: Date; name: string; amount: number; kind: "fixed" | "booked" | "extra" | "salary" };
export type PaydayDay = { date: Date; balance: number; events: PaydayEvent[] };

/** The payday the outlook runs to: this month's while the salary isn't in
 *  (today, when it's late), else next month's. Null without a payday. */
export function nextPayday(data: FinanceData, now: Date): { date: Date; late: boolean } | null {
  const day = num(data.profile.payday_day);
  if (!(day >= 1)) return null;
  const at = (y: number, m: number) => new Date(y, m, Math.min(day, new Date(y, m + 1, 0).getDate()), 12);
  const y = now.getFullYear(), m = now.getMonth();
  if (bookedSalary(data, new Date(y, m, 1)) > 0) return { date: at(y, m + 1), late: false };
  const thisMonth = at(y, m);
  const today = new Date(y, m, now.getDate()).getTime();
  if (new Date(thisMonth.getFullYear(), thisMonth.getMonth(), thisMonth.getDate()).getTime() >= today) return { date: thisMonth, late: false };
  return { date: new Date(y, m, now.getDate(), 12), late: true };
}

/** Usual variable spending per day: the finished months of this year with
 *  spending (else the three months before), per calendar day. */
export function usualPerDay(data: FinanceData, now: Date) {
  const y = now.getFullYear(), cur = now.getMonth();
  const months = Array.from({ length: cur }, (_, m) => new Date(y, m, 1)).filter((d) => summarize(data.transactions, d).spent > 0);
  const base = months.length ? months : [1, 2, 3].map((k) => new Date(y, cur - k, 1));
  const days = base.reduce((s, d) => s + new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), 0);
  return days ? base.reduce((s, d) => s + summarize(data.transactions, d).variable, 0) / days : 0;
}

export function paydayOutlook(data: FinanceData, now: Date) {
  const pay = nextPayday(data, now);
  if (!pay) return null;
  const accounts = live(data.accounts).filter((a) => EVERYDAY.has(a.type));
  if (!accounts.length) return null;
  const everyday = new Set(accounts.map((a) => a.id));
  const fallback = live(data.accounts).find((a) => a.is_default)?.id ?? accounts[0].id;
  const onEveryday = (t: Pick<Transaction, "account_id" | "type">) => {
    const id = t.account_id ?? (t.type === "expense" ? fallback : null);
    return !!id && everyday.has(id);
  };
  const flows = accountFlows(data, now);
  const start = accounts.reduce((s, a) => s + num(a.balance) + (flows.get(a.id) ?? 0), 0);
  const end = new Date(pay.date.getFullYear(), pay.date.getMonth(), pay.date.getDate(), 23, 59, 59);
  const cats = new Map(data.categories.map((c) => [c.id, c.name]));
  const label = (t: Transaction) => t.note || (t.category_id ? cats.get(t.category_id) : "") || "";

  const events: PaydayEvent[] = [];
  // Booked for later (a bill entered ahead, a refund on its way).
  for (const t of live(data.transactions)) {
    const d = new Date(t.date);
    if (t.spread_of || d <= now || d > end || !onEveryday(t)) continue;
    events.push({ date: d, name: label(t), amount: (t.type === "income" ? 1 : -1) * num(t.amount), kind: "booked" });
  }
  for (const t of data.repayments ?? []) {
    const d = new Date(t.date);
    if (d > now && d <= end && onEveryday(t)) events.push({ date: d, name: label(t), amount: -num(t.amount), kind: "booked" });
  }
  // Fixed costs still to come this month, then next month's (this month's
  // fixed costs on the same day) when payday is in a later month.
  const fixedThisMonth = [
    ...live(data.transactions).filter((t) => t.type === "expense" && t.is_fixed_expense && !t.spread_of && !t.advance && new Date(t.date).getFullYear() === now.getFullYear() && new Date(t.date).getMonth() === now.getMonth()),
    ...upcomingFixedCosts(data, now),
  ];
  for (const t of upcomingFixedCosts(data, now)) {
    const d = new Date(t.date);
    if (d > now && d <= end && onEveryday(t)) events.push({ date: d, name: label(t), amount: -num(t.amount), kind: "fixed" });
  }
  for (let k = 1; ; k++) {
    const m = new Date(now.getFullYear(), now.getMonth() + k, 1);
    if (m > end) break;
    const booked = live(data.transactions).filter((t) => t.type === "expense" && t.is_fixed_expense && new Date(t.date).getFullYear() === m.getFullYear() && new Date(t.date).getMonth() === m.getMonth());
    for (const t of fixedThisMonth) {
      if (!onEveryday(t)) continue;
      const chain = t.recurrence_id ?? t.id;
      if (booked.some((b) => (b.recurrence_id ?? b.id) === chain || (b.category_id === t.category_id && (b.note ?? "") === (t.note ?? "")))) continue;
      const day = Math.min(new Date(t.date).getDate(), new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate());
      const d = new Date(m.getFullYear(), m.getMonth(), day, 12);
      if (d > now && d <= end) events.push({ date: d, name: label(t), amount: -num(t.amount), kind: "fixed" });
    }
  }
  // Known extras on their day (the yearly insurance, holiday pay).
  for (const { extra, date } of extrasBetween(data, now, end)) {
    events.push({ date, name: extra.name, amount: (extra.type === "income" ? 1 : -1) * num(extra.amount), kind: "extra" });
  }
  // The salary itself on payday.
  const salary = projectedNetIncome(data, new Date(pay.date.getFullYear(), pay.date.getMonth(), 1));
  events.sort((a, b) => a.date.getTime() - b.date.getTime());

  // Day by day: today (what's left of it) until payday; usual variable
  // spending through each day, the salary at payday's end.
  const usual = usualPerDay(data, now);
  const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const nDays = Math.round((new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime() - today0.getTime()) / DAY) + 1;
  const days: PaydayDay[] = [];
  let balance = start;
  let variable = 0;
  for (let i = 0; i < nDays; i++) {
    const d0 = new Date(today0.getFullYear(), today0.getMonth(), today0.getDate() + i);
    const d1 = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + 1);
    const share = i === 0 ? Math.max((d1.getTime() - now.getTime()) / (d1.getTime() - d0.getTime()), 0) : 1;
    const todays = events.filter((e) => e.date >= d0 && e.date < d1);
    const v = usual * share;
    variable += v;
    balance += todays.reduce((s, e) => s + e.amount, 0) - v;
    days.push({ date: d0, balance, events: todays });
  }
  const low = days.reduce((best, x) => (x.balance < best.balance ? x : best), days[0]);
  const below = days.find((x) => x.balance < 0) ?? null;
  // Free to spend a day: what's there now, less everything still to come,
  // over the time until payday — the variable spending you can afford.
  const coming = events.reduce((s, e) => s + e.amount, 0);
  const spanDays = Math.max((end.getTime() - now.getTime()) / DAY, 1 / 24);
  const freePerDay = (start + coming) / spanDays;
  return {
    payday: pay.date,
    late: pay.late,
    start,
    salary,
    days,
    events,
    low,
    below,
    endBalance: balance,
    variable,
    afterSalary: balance + salary,
    usualPerDay: usual,
    freePerDay,
    daysToGo: nDays,
    accounts: accounts.length,
  };
}

export type PaydayOutlook = NonNullable<ReturnType<typeof paydayOutlook>>;
