import { advancesByAccount, openAdvances } from "./advances";
import { repaidIn, repaymentsByAccount } from "./repayments";
import { spreadBookValue } from "./spread";
import { budgetIn } from "./budgetPlan";
export { budgetIn };
import { investmentsByKind, investmentsValue } from "./quotes";
import { intlLocale, t } from "@/lib/i18n";
import { summarize as summarizePart } from "./mortgage";
import { homes } from "./realEstate";
import { liveLoans, loanAt } from "./loans";
import { money, shortMonth } from "./format";
import { isOtherIncomeName, isSalaryName } from "./salary";
import { upcomingFixedCosts } from "./recurring";
import { extrasIn } from "./extras";
import type { Account, Budget, Category, FinanceData, Holding, Money, Transaction } from "./types";

// Same rules as the iOS app's BudgetCalculator / DashboardView, so a given
// month's totals read identically on both platforms.

export const num = (v: Money | null | undefined) => (v ? Number(v) : 0);

export const live = <T extends { deleted_at: string | null }>(rows: T[]) =>
  rows.filter((r) => r.deleted_at === null);

export function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function inMonth(t: Transaction, month: Date) {
  // Compare in local time — the ISO string is UTC, so slicing it would put
  // a just-after-midnight transaction on the 1st into the previous month.
  return monthKey(new Date(t.date)) === monthKey(month);
}

/** A category's own id plus its direct subcategories' ids — spend logged on a
 *  subcategory counts toward the parent (Category.selfAndSubcategoryIDs). */
export function selfAndChildren(category: Category, categories: Category[]) {
  return new Set([category.id, ...categories.filter((c) => c.parent_id === category.id).map((c) => c.id)]);
}

export type MonthSummary = {
  income: number;
  spent: number;
  fixed: number;
  variable: number;
  balance: number;
};

export function summarize(transactions: Transaction[], month: Date): MonthSummary {
  let income = 0, fixed = 0, variable = 0;
  for (const t of live(transactions)) {
    if (!inMonth(t, month)) continue;
    const a = num(t.amount);
    if (t.type === "income") income += a;
    else if (t.is_fixed_expense) fixed += a;
    else variable += a;
  }
  const spent = fixed + variable;
  return { income, spent, fixed, variable, balance: income - spent };
}

export type CategorySpend = {
  category: Category;
  spent: number;
  /** The part of `spent` that is fixed costs (rent, subscriptions…). */
  fixed: number;
  budget: number | null;
  isOverBudget: boolean;
};

export function spendByCategory(data: FinanceData, month: Date): CategorySpend[] {
  const categories = live(data.categories);
  const tx = live(data.transactions).filter((t) => t.type === "expense" && inMonth(t, month));
  const budgets = live(data.budgets);

  return categories
    .filter((c) => !c.is_income_category && c.parent_id === null)
    .map((category) => {
      const ids = selfAndChildren(category, categories);
      const own = tx.filter((t) => t.category_id && ids.has(t.category_id));
      const spent = own.reduce((s, t) => s + num(t.amount), 0);
      const fixed = own.filter((t) => t.is_fixed_expense).reduce((s, t) => s + num(t.amount), 0);
      const budget = budgetIn(budgets, category.id, month);
      return { category, spent, fixed, budget, isOverBudget: budget !== null && spent > budget };
    })
    .filter((e) => e.spent > 0)
    .sort((a, b) => b.spent - a.spent);
}

export type MonthPoint = { month: Date; income: number; expense: number };

export function last12Months(transactions: Transaction[], now = new Date()): MonthPoint[] {
  return Array.from({ length: 12 }, (_, i) => {
    const month = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
    const s = summarize(transactions, month);
    return { month, income: s.income, expense: s.spent };
  });
}

/** Fraction of the month elapsed, for the iOS-style "live" pace figures. */
export function monthProgress(now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  return (now.getTime() - start) / (end - start);
}

/** Cost basis of holdings bought in `currency`. Holdings in other currencies
 *  are left out (and counted) rather than summed as if they were the same
 *  money — they join the total once exchange rates are synced in. */
export function investedIn(holdings: Holding[], currency: string) {
  let total = 0, skipped = 0;
  for (const h of live(holdings)) {
    if (!h.cost_basis) continue;
    if ((h.cost_basis_currency ?? currency) === currency) total += num(h.cost_basis);
    else skipped++;
  }
  return { total, skipped };
}

/** What each account gained this year so far (income − spending booked on
 *  it, up to `now`), by account id. An account's balance today is its
 *  1 January balance plus this. Spending without an account counts on the
 *  default account (as a bank app would); income without one hasn't landed
 *  anywhere yet — see pendingIncome. */
export function accountFlows(data: FinanceData, now: Date) {
  const out = new Map<string, number>();
  for (const [id, v] of accountInOut(data, now)) out.set(id, v.in - v.out);
  // Money advanced for someone and not paid back yet is off its account too
  // (the balance sheet lists it as Advanced), so every account balance —
  // Liquidity, the balance sheet, the check-in — matches the bank.
  const fallback = live(data.accounts).find((a) => a.is_default)?.id ?? null;
  for (const [id, v] of advancesByAccount(data, now, fallback)) out.set(id, (out.get(id) ?? 0) - v);
  return out;
}

/** Per account, what came in and went out this year up to `now` (the
 *  balance sheet's context under each account). */
export function accountInOut(data: FinanceData, now: Date) {
  const out = new Map<string, { in: number; out: number }>();
  const put = (id: string, v: number) => { const e = out.get(id) ?? { in: 0, out: 0 }; if (v >= 0) e.in += v; else e.out -= v; out.set(id, e); };
  const year = now.getFullYear();
  const fallback = live(data.accounts).find((a) => a.is_default)?.id ?? null;
  for (const t of live(data.transactions)) {
    if (t.spread_of) continue; // spread parts are bookkeeping, not cash
    const account = t.account_id ?? (t.type === "expense" ? fallback : null);
    if (!account) continue;
    const d = new Date(t.date);
    if (d.getFullYear() !== year || d > now) continue;
    put(account, (t.type === "income" ? 1 : -1) * num(t.amount));
  }
  // A repayment of a debt left its account too (it lowered the debt instead).
  for (const [id, v] of repaymentsByAccount(data, now, fallback)) put(id, -v);
  // A spread purchase left the account at once, in full.
  for (const t of live(data.transactions)) {
    const o = t.spread_of;
    if (!o || t.spread_index !== 1) continue;
    const account = o.account_id ?? fallback;
    const d = new Date(o.date);
    if (!account || d.getFullYear() !== year || d > now) continue;
    put(account, -num(o.amount));
  }
  return out;
}

/** Income entered this year without an account: money that's yours but
 *  hasn't landed on an account yet ("still to receive"). Choosing "Received
 *  on" for it moves it to that account. */
export function pendingIncome(data: FinanceData, at: Date, laterThisMonth = true) {
  const year = at.getFullYear();
  // Also income entered for later this month (e.g. a refund you know is
  // coming on the 25th): it's owed to you already, and the month counts it.
  const sameMonth = (d: Date) => laterThisMonth && d.getFullYear() === year && d.getMonth() === at.getMonth();
  return live(data.transactions)
    .filter((t) => t.type === "income" && !t.account_id && new Date(t.date).getFullYear() === year && (new Date(t.date) <= at || sameMonth(new Date(t.date))))
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** The month's net income for the live Income/Balance tiles — iOS
 *  IncomeManager.projectedAmounts: the salary booked that month once it's
 *  in (it replaces the expectation, never adds to it), else that month's
 *  income record, else the usual net (settings, else the latest record),
 *  else (income never set up) whatever income was actually entered. */
export function projectedNetIncome(data: FinanceData, month: Date) {
  const booked = bookedSalary(data, month);
  if (booked > 0) return booked;
  const record = live(data.incomeRecords).find((r) => r.month.slice(0, 7) === monthKey(month));
  if (record) return num(record.net_amount);
  // No record for this month (e.g. December, with only November's): the
  // usual net — settings, else the latest record — not €0.
  const usual = usualNet(data);
  if (usual > 0) return usual;
  return summarize(data.transactions, month).income;
}

/** The salary booked in `month` (all salary-like income that month). */
export function bookedSalary(data: FinanceData, month: Date) {
  const salaryLike = salaryTest(data);
  let total = 0;
  for (const t of live(data.transactions)) {
    if (t.type !== "income" || t.spread_of || !salaryLike(t)) continue;
    const d = new Date(t.date);
    if (d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth()) total += num(t.amount);
  }
  return total;
}

/** The usual net pay: from settings, else the latest income record. */
function usualNet(data: FinanceData) {
  const set = num(data.profile.expected_net_monthly);
  if (set > 0) return set;
  const latest = live(data.incomeRecords).sort((a, b) => b.month.localeCompare(a.month))[0];
  return latest ? num(latest.net_amount) : 0;
}

/** Income that counts as salary: a salary category; never an "Other
 *  income" category; otherwise at least half the usual net pay. Everything
 *  else is other income (a side income, a one-off). */
export function salaryTest(data: FinanceData) {
  // A category's own name, else its parent's (a subcategory of Salary is salary).
  const byId = new Map(data.categories.map((c) => [c.id, c]));
  const name = (id: string | null) => {
    const c = id ? byId.get(id) : undefined;
    return isSalaryName(c?.name) || isOtherIncomeName(c?.name) || !c?.parent_id ? (c?.name ?? "") : (byId.get(c.parent_id)?.name ?? c.name);
  };
  const expected = usualNet(data);
  // A Salary category counts as the salary once that month's Salary
  // bookings reach half the usual net pay together (a salary in two parts
  // too). Below that it's extra on top: a small amount there (€250 of
  // holiday pay) never replaces the month's expected salary (Bart, 30 Nov).
  const salaryMonth = new Map<string, number>();
  for (const x of live(data.transactions)) {
    if (x.type !== "income" || x.spread_of || !isSalaryName(name(x.category_id))) continue;
    const k = monthKey(new Date(x.date));
    salaryMonth.set(k, (salaryMonth.get(k) ?? 0) + num(x.amount));
  }
  return (t: Transaction) => {
    const n = name(t.category_id);
    if (isSalaryName(n)) return expected <= 0 || (salaryMonth.get(monthKey(new Date(t.date))) ?? num(t.amount)) >= expected * 0.5;
    // "Other income" is a choice: never the salary, whatever the amount.
    if (isOtherIncomeName(n)) return false;
    return expected > 0 && num(t.amount) >= expected * 0.5;
  };
}

/** `month`'s other income (not salary), entered up to `at` (ms). The live
 *  figures accrue the salary evenly and add this on the day it came in. */
export function otherIncome(data: FinanceData, month: Date, at = Infinity) {
  const salaryLike = salaryTest(data);
  let total = 0;
  for (const t of live(data.transactions)) {
    if (t.type !== "income" || salaryLike(t)) continue;
    const d = new Date(t.date);
    if (d.getFullYear() !== month.getFullYear() || d.getMonth() !== month.getMonth() || d.getTime() > at) continue;
    total += num(t.amount);
  }
  return total;
}

export type CategoryMonth = { month: Date; total: number; budget: number | null; future: boolean };

/** Jan–Dec of `now`'s year for one category (subcategories included): spend
 *  per month and that month's budget. A month uses its own budget row, else
 *  the latest earlier one (budgets carry forward), else the current month's.
 *  Shared by the dashboard cards and the category sheet so they agree. */
export function categoryYear(data: FinanceData, category: Category, now: Date) {
  const ids = selfAndChildren(category, live(data.categories));
  // An income category counts its income (Bart, 24 Nov: its sheet stayed empty).
  const kind = category.is_income_category ? "income" : "expense";
  const expenses = live(data.transactions).filter((t) => t.type === kind && t.category_id && ids.has(t.category_id));
  const budgets = live(data.budgets)
    .filter((b) => b.category_id === category.id)
    .map((b) => ({ key: b.month.slice(0, 7), amount: num(b.amount) }))
    .sort((a, b) => a.key.localeCompare(b.key));
  const current = budgets.find((b) => b.key === monthKey(now));
  const budgetFor = (key: string) =>
    [...budgets].reverse().find((b) => b.key <= key)?.amount ?? current?.amount ?? budgets[0]?.amount ?? null;

  const totals = new Map<string, number>();
  for (const t of expenses) {
    const key = monthKey(new Date(t.date));
    totals.set(key, (totals.get(key) ?? 0) + num(t.amount));
  }
  const year = now.getFullYear();
  const months: CategoryMonth[] = Array.from({ length: 12 }, (_, m) => {
    const key = monthKey(new Date(year, m, 1));
    return { month: new Date(year, m, 1), total: totals.get(key) ?? 0, budget: budgetFor(key), future: m > now.getMonth() };
  });
  return { months, expenses };
}

/** Spend per top-level expense category over a whole calendar year
 *  (subcategories included), biggest first. For the current year that is
 *  1 January up to now. Accepts a Date (its year) or a year number. */
export function spendByCategoryYear(data: FinanceData, when: Date | number): { category: Category; spent: number }[] {
  const categories = live(data.categories);
  const year = typeof when === "number" ? when : when.getFullYear();
  const tx = live(data.transactions).filter((t) => t.type === "expense" && new Date(t.date).getFullYear() === year);
  return categories
    .filter((c) => !c.is_income_category && c.parent_id === null)
    .map((category) => {
      const ids = selfAndChildren(category, categories);
      return { category, spent: tx.filter((t) => t.category_id && ids.has(t.category_id)).reduce((s, t) => s + num(t.amount), 0) };
    })
    .filter((e) => e.spent > 0)
    .sort((a, b) => b.spent - a.spent);
}

/** Calendar years that have at least one transaction, oldest first, always
 *  including `now`'s year. */
export function yearsWithData(data: FinanceData, now: Date): number[] {
  const years = new Set(live(data.transactions).map((t) => new Date(t.date).getFullYear()));
  years.add(now.getFullYear());
  return [...years].filter((y) => y <= now.getFullYear()).sort((a, b) => a - b);
}

/** Day-by-day running totals for `now`'s month, using the same live rules
 *  as the dashboard tiles: income accrues evenly toward the month's
 *  projected net; fixed costs are spread evenly; variable spending counts
 *  on the day it happened. Day 1..today; the last point is "now", so it
 *  matches the tiles exactly. */
/** This month's fixed costs for the live figures: those booked, plus the
 *  ones still to come later this month (recurring copies not yet due) — all
 *  counted from the 1st, pro rata. */
export function liveFixed(data: FinanceData, now: Date) {
  const booked = summarize(data.transactions, new Date(now.getFullYear(), now.getMonth(), 1)).fixed;
  return booked + upcomingFixedCosts(data, now).reduce((s, t) => s + num(t.amount), 0);
}

export function monthToDate(data: FinanceData, now: Date) {
  const year = now.getFullYear(), m = now.getMonth();
  const start = new Date(year, m, 1).getTime();
  const days = new Date(year, m + 1, 0).getDate();
  const monthMs = days * 86_400_000;
  const income = projectedNetIncome(data, now);
  const fixedNow = liveFixed(data, now);
  // Variable spending counts from its moment, as on the Balance tile
  // (netWorthFigures.workChange): today's point is now, not today's end.
  const variable = live(data.transactions)
    .filter((t) => t.type === "expense" && !t.is_fixed_expense && inMonth(t, now))
    .map((t) => [new Date(t.date).getTime(), num(t.amount)] as const);
  const points: { day: number; income: number; spent: number }[] = [];
  for (let day = 1; day <= now.getDate(); day++) {
    // End of each finished day (the calendar's, also on a clock-change day); "now" for today.
    const at = day === now.getDate() ? now.getTime() : new Date(year, m, day + 1).getTime() - 1;
    const f = Math.min(1, (at - start) / monthMs);
    const spentVar = variable.reduce((s, [d, a]) => (d <= at ? s + a : s), 0);
    points.push({ day, income: income * f + otherIncome(data, now, at), spent: fixedNow * f + spentVar });
  }
  return { points, days };
}

/** Forecast for this month and the rest of `now`'s year, per month (not
 *  cumulative): income at the projected net (this month in full), spending at
 *  the average of the year's finished months — this month never less than
 *  what is already entered. Used by the tile sparklines' dotted line and the
 *  Expenses page, so they agree. */
/** What each expense category is expected to end `month` at — ONE rule for
 *  the Expenses forecast, the Budgets page and the budget ring:
 *    this month: variable spending so far + the usual variable spending for
 *      the rest of the month, and the fixed costs for the whole month (at
 *      least what they usually are);
 *    a month ahead: the usual (variable + fixed);
 *    a finished month: what was spent.
 *  "Usual" = the average of this year's finished months with spending (as
 *  Expenses' "Average / month"); in January, the three months before.
 *  Keyed by top-level category id; `""` holds uncategorised spending. */
export function expectedByCategory(data: FinanceData, month: Date, now: Date) {
  const y = now.getFullYear(), cur = now.getMonth();
  const isCurrent = month.getFullYear() === y && month.getMonth() === cur;
  const isFuture = month.getTime() > new Date(y, cur, 1).getTime();
  const f = isCurrent ? monthProgress(now) : isFuture ? 0 : 1;
  const finished = Array.from({ length: cur }, (_, m) => new Date(y, m, 1)).filter((d) => summarize(data.transactions, d).spent > 0);
  const base = finished.length ? finished : [1, 2, 3].map((k) => new Date(y, cur - k, 1));
  const per = (d: Date) => {
    const out = new Map<string, { spent: number; fixed: number }>();
    const s = summarize(data.transactions, d);
    let counted = 0, countedFixed = 0;
    for (const e of spendByCategory(data, d)) { out.set(e.category.id, { spent: e.spent, fixed: e.fixed }); counted += e.spent; countedFixed += e.fixed; }
    out.set("", { spent: Math.max(s.spent - counted, 0), fixed: Math.max(s.fixed - countedFixed, 0) });
    return out;
  };
  const history = base.map(per);
  const now_ = per(month);
  // This month's fixed costs still to come (recurring copies not yet due), per top-level category.
  const cats = new Map(live(data.categories).map((c) => [c.id, c]));
  const topOf = (id: string | null | undefined) => { const c = id ? cats.get(id) : undefined; return c ? (c.parent_id ?? c.id) : ""; };
  const coming = new Map<string, number>();
  if (isCurrent) for (const t of upcomingFixedCosts(data, now)) coming.set(topOf(t.category_id), (coming.get(topOf(t.category_id)) ?? 0) + num(t.amount));
  const ids = new Set<string>([...now_.keys(), ...history.flatMap((h) => [...h.keys()])]);
  const out = new Map<string, { spent: number; fixed: number; usualVar: number; usualFix: number; fixedMonth: number; expected: number }>();
  for (const id of ids) {
    const n = now_.get(id) ?? { spent: 0, fixed: 0 };
    const avg = (pick: (x: { spent: number; fixed: number }) => number) => (history.length ? history.reduce((t, h) => t + pick(h.get(id) ?? { spent: 0, fixed: 0 }), 0) / history.length : 0);
    const usualVar = avg((x) => x.spent - x.fixed), usualFix = avg((x) => x.fixed);
    // Fixed costs this month: what's booked plus what's still to come; only a
    // category with nothing booked yet falls back to its usual amount (21 Nov:
    // a partly booked mortgage was expected at its higher monthly average).
    const fixedMonth = n.fixed > 0 || (coming.get(id) ?? 0) > 0 ? n.fixed + (coming.get(id) ?? 0) : usualFix;
    const expected = isFuture ? usualVar + usualFix : !isCurrent ? n.spent : n.spent - n.fixed + usualVar * Math.max(1 - f, 0) + fixedMonth;
    out.set(id, { spent: n.spent, fixed: n.fixed, usualVar, usualFix, fixedMonth: isCurrent ? fixedMonth : isFuture ? usualFix : n.fixed, expected });
  }
  return out;
}

export function yearForecast(data: FinanceData, now: Date) {
  const year = now.getFullYear(), current = now.getMonth();
  const finished = Array.from({ length: current }, (_, m) => summarize(data.transactions, new Date(year, m, 1)).spent).filter((v) => v > 0);
  const thisMonth = summarize(data.transactions, new Date(year, current, 1));
  const avgSpent = finished.length ? finished.reduce((a, b) => a + b, 0) / finished.length : thisMonth.spent;
  const thisMonthExpected = Math.max([...expectedByCategory(data, new Date(year, current, 1), now).values()].reduce((t, e) => t + e.expected, 0), thisMonth.spent);
  return Array.from({ length: 12 - current }, (_, i) => {
    const m = current + i;
    // Known extras (holiday pay, the yearly insurance…) in their month, until booked.
    const extra = extrasIn(data, year, m, now);
    return {
      month: m,
      income: projectedNetIncome(data, new Date(year, m, 1)) + (i === 0 ? otherIncome(data, new Date(year, m, 1)) : 0) + extra.income,
      // This month: every category's expected month end (expectedByCategory),
      // so Expenses, Budgets and the budget ring agree.
      spent: (i === 0 ? thisMonthExpected : avgSpent) + extra.spent,
    };
  });
}

/** Net worth over the year, on the live tiles' rules — the same model as
 *  iOS (DashboardView.netWorthYearlyTrend): account balances + holdings are
 *  the starting point on 1 January; finished months move it by what was
 *  entered (income − spending) plus what the holdings did on the market,
 *  this month by the live Balance (projected income × fraction − fixed ×
 *  fraction − variable) plus the market since the 1st, the months ahead by
 *  the forecast (no market). `base` is the net worth at the start of this
 *  month — holdings at that day's prices (19 Nov 2026, Bart: start + change
 *  must add up to now, with or without investments). Holdings are valued at
 *  today's quantity (investmentsValue), so a move is the market, not a buy. */
export function netWorthFigures(data: FinanceData, now: Date) {
  const currency = data.profile.currency_code;
  const accounts = live(data.accounts);
  const accountsTotal = accounts.reduce((t, a) => t + num(a.balance), 0);
  // Investments at their market value (live quotes), else at cost (then they don't move).
  const cost = investedIn(data.holdings, currency).total;
  const inv = (at: number) => (data.market ? investmentsValue(data, new Date(at)).total : cost);
  const holdingsTotal = inv(now.getTime());
  const year = now.getFullYear(), current = now.getMonth();
  // The last price before a month starts (the dashboard's day/month/year rule).
  const before = (m: number) => inv(new Date(year, m, 1).getTime() - 1);
  // Liquidity: income − spending − debt repaid (repaying moves money to the
  // debt: liquidity goes down, equity stays).
  const workDone = Array.from({ length: current }, (_, m) => {
    const s = summarize(data.transactions, new Date(year, m, 1));
    return s.income - s.spent - repaidIn(data, new Date(year, m, 1));
  });
  const finished = workDone.map((w, m) => w + before(m + 1) - before(m));
  // A spread purchase from an earlier year: the money left before 1 January
  // (it's out of the accounts' balances), but this year's parts still count
  // as spending — so the part not yet used on 1 January belongs to the start.
  const spreadStart = spreadBookValue(data, new Date(year - 1, 11, 1)).total;
  const startOfYear = accountsTotal + spreadStart + before(0);
  const base = startOfYear + finished.reduce((a, b) => a + b, 0);
  const days = new Date(year, current + 1, 0).getDate();
  const thisMonth = summarize(data.transactions, new Date(year, current, 1));
  const fixedNow = liveFixed(data, now);
  const projected = projectedNetIncome(data, new Date(year, current, 1));
  const monthStart = new Date(year, current, 1).getTime();
  const marketAtStart = before(current);
  // This month's variable spending, by moment: it counts from the moment it
  // was spent (a day's path, today's change), never ahead of it (an expense
  // entered for later this month hasn't happened yet).
  const variable = live(data.transactions)
    .filter((t) => t.type === "expense" && !t.is_fixed_expense && inMonth(t, new Date(monthStart)))
    .map((t) => [new Date(t.date).getTime(), num(t.amount)] as const);
  const variableBy = (at: number) => variable.reduce((s, [d, a]) => (d <= at ? s + a : s), 0);
  /** This month's change from income and spending at time `at` (ms) — the Balance tile. */
  const workChange = (at: number) => {
    const f = Math.min(Math.max((at - monthStart) / (days * 86_400_000), 0), 1);
    return projected * f + otherIncome(data, new Date(monthStart), at) - (fixedNow * f + variableBy(at)) - repaidIn(data, new Date(monthStart), at);
  };
  /** What the holdings did on the market from the 1st to `at` (ms). */
  const marketChange = (at: number) => inv(at) - marketAtStart;
  /** This month's whole change at `at`: work + market. base + liveChange(now) is liquidity now. */
  const liveChange = (at: number) => workChange(at) + marketChange(at);
  const forecast = yearForecast(data, now).map((f) => ({ month: f.month, change: f.income - f.spent }));
  return { accountsTotal, spreadStart, holdingsTotal, base, startOfYear, finished, workDone, liveChange, workChange, marketChange, forecast, thisMonth, projected, days };
}

export type BalanceLine = {
  id: string;
  name: string;
  value: number;
  kind: "manual" | "auto";
  hint?: string;
  /** What an auto line is made of (accounts, kinds of investment) — the
   *  balance table unfolds it. */
  parts?: {
    id: string;
    name: string;
    value: number;
    hint?: string;
    /** An account: what was booked on it up to this sheet's moment, so a
     *  typed balance can be turned back into its 1 January balance. */
    flow?: number;
    /** Where to see / change it (e.g. the Investments page). */
    href?: string;
    /** A heading the part sits under (accounts: by kind, like a bank app). */
    group?: string;
    /** An open advance (its transaction id = `id`): can be marked paid back. */
    advance?: boolean;
    /** Income still to receive: can be marked received onto an account. */
    receive?: boolean;
  }[];
};

/** The balance sheet at the end of `month` (or now, for the current month),
 *  on the net worth model:
 *   Assets      — the user's own posts (home, car…); Accounts = account
 *                 balances on 1 January + what each month added (income −
 *                 spending), this month as actually entered; Investments at
 *                 cost; and, in the current month only, Prepaid (fixed costs
 *                 paid for the rest of the month) and Receivable (income
 *                 earned so far but not yet received).
 *   Liabilities — the user's posts (mortgage, loans…), plus Income received
 *                 in advance when more came in than has been earned yet.
 *   Equity      — assets − liabilities.
 *  Accounts + investments + prepaid + receivable − received in advance is
 *  exactly the live net worth, so equity = net worth + own assets − own
 *  liabilities. A post's month value is that month's stand, else the latest
 *  earlier one (before its first stand: the first one); the current month
 *  uses its current value. */
/** `context`: what the accounts' hint lines start from — the selected
 *  month's first day (the month view) or 1 January (the years view). */
export function balanceSheet(data: FinanceData, now: Date, month: Date, context: "month" | "year" = "month") {
  const year = now.getFullYear(), current = now.getMonth();
  const m = month.getFullYear() < year ? -1 : month.getMonth();
  const isCurrent = month.getFullYear() === year && m === current;
  const nw = netWorthFigures(data, now);
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const values = live(data.balanceValues ?? []);
  const postValue = (item: FinanceData["balanceItems"][number]) => {
    if (isCurrent) return num(item.current_value);
    const rows = values.filter((v) => v.item_id === item.id).sort((a, b) => b.month.localeCompare(a.month));
    // The latest stand up to this month; before the first stand, the first
    // one (a post entered today is assumed to have been there all along).
    const at = rows.find((v) => v.month.slice(0, 7) <= key(month)) ?? rows[rows.length - 1];
    return at ? num(at.value) : num(item.current_value);
  };
  const posts = live(data.balanceItems ?? []).sort((a, b) => a.sort_order - b.sort_order);

  const assets: BalanceLine[] = [];
  const liabilities: BalanceLine[] = [];
  for (const p of posts) (p.side === "asset" ? assets : liabilities).push({ id: p.id, name: p.name || t("Untitled"), value: postValue(p), kind: "manual" });

  // Real estate: each property at its value, each mortgage part at its
  // remaining debt at the end of the month (from its schedule).
  const monthEnd = isCurrent ? now : new Date(month.getFullYear(), month.getMonth() + 1, 0);
  for (const { property, parts } of homes(data)) {
    assets.push({ id: `property-${property.id}`, name: property.name || t("Home"), value: num(property.value), kind: "auto", hint: t("From Real estate") });
    for (const part of parts) {
      liabilities.push({ id: `mortgage-${part.id}`, name: part.name || t("Mortgage"), value: summarizePart(part, monthEnd).balance, kind: "auto", hint: t("From Real estate") });
    }
  }
  // Other loans: what's left at the end of the month (the debt goes down by
  // itself with each monthly payment, lib/finance/loans.ts).
  for (const loan of liveLoans(data)) {
    const left = loanAt(loan, monthEnd).balance;
    if (left > 0.005) liabilities.push({ id: `loan-${loan.id}`, name: loan.name || t("Loan"), value: left, kind: "auto", hint: t("From Loans") });
  }

  // Investments at their real (market) value at the end of the month — now
  // for this month; at cost while no quotes are loaded.
  const inv = investmentsValue(data, isCurrent ? now : new Date(month.getFullYear(), month.getMonth() + 1, 0, 23, 59));
  // Accounts: 1 January + what each month added from income and spending
  // (workDone). Not `finished`: that includes the market, which is in the
  // Investments line already (counting it here too showed as a Correction).
  const worked = (k: number) => nw.workDone.slice(0, Math.max(k, 0)).reduce((a, b) => a + b, 0);
  let cash = nw.accountsTotal + nw.spreadStart + worked(m + 1);
  if (isCurrent) {
    // Only what has happened by now: a fixed cost booked for later this
    // month (the mortgage on the 27th) hasn't left the accounts yet — so
    // Accounts matches the accounts one by one, with no Correction line.
    const upToNow = { ...data, transactions: live(data.transactions).filter((x) => new Date(x.date) <= now) };
    const s = summarize(upToNow.transactions, new Date(year, current, 1));
    const f = Math.min(Math.max((now.getTime() - new Date(year, current, 1).getTime()) / (nw.days * 86_400_000), 0), 1);
    cash = nw.accountsTotal + nw.spreadStart + worked(current) + s.income - s.spent - repaidIn(data, new Date(year, current, 1), now.getTime());
    const prepaid = s.fixed * (1 - f);
    // Receivable: the salary earned so far minus the salary entered (other
    // income isn't earned day by day — it's in Accounts or Amounts to receive).
    const earned = nw.projected * f - (s.income - otherIncome(upToNow, new Date(year, current, 1)));
    const book = spreadBookValue(data, now, now);
    assets.push({ id: "accounts", name: t("Accounts"), value: cash - book.total, kind: "auto", hint: t("Start of the year + what each month added") });
    assets.push({ id: "investments", name: t("Investments"), value: inv.total, kind: "auto", hint: inv.real ? t("Market value") : t("Holdings at cost") });
    if (book.total > 0.005) assets.push({ id: "spread", name: t("Spread purchases"), value: book.total, kind: "auto", hint: t("Paid, not yet used up (book value)") });
    // Prepaid, opened up: each fixed cost paid this month, the part of it
    // for the days still ahead.
    const fixedParts = new Map<string, { name: string; value: number; paid: number }>();
    const catName = new Map(data.categories.map((c) => [c.id, c.name]));
    for (const tx of live(data.transactions)) {
      if (tx.type !== "expense" || !tx.is_fixed_expense || tx.advance || !inMonth(tx, new Date(year, current, 1)) || new Date(tx.date) > now) continue;
      const key = tx.category_id ?? tx.note ?? tx.id;
      const e = fixedParts.get(key) ?? { name: (tx.category_id && catName.get(tx.category_id)) || tx.note || t("Fixed costs"), value: 0, paid: 0 };
      e.paid += num(tx.amount);
      e.value += num(tx.amount) * (1 - f);
      fixedParts.set(key, e);
    }
    const prepaidParts = [...fixedParts.entries()].map(([id, e]) => ({ id: `prepaid-${id}`, name: e.name, value: e.value, hint: t("{paid} paid · {left} days still ahead", { paid: money(e.paid, data.profile.currency_code), left: Math.max(nw.days - now.getDate(), 0) }) })).sort((a, b) => b.value - a.value);
    if (prepaid > 0.005) assets.push({ id: "prepaid", name: t("Prepaid"), value: prepaid, kind: "auto", hint: t("Fixed costs paid for the rest of the month"), ...(prepaidParts.length > 1 ? { parts: prepaidParts } : {}) });
    if (earned > 0.005) assets.push({ id: "receivable", name: t("Receivable"), value: earned, kind: "auto", hint: t("Income earned so far, not yet received"), parts: [
      { id: "receivable-earned", name: t("Salary earned so far"), value: nw.projected * f, hint: t("{net} net × {day} of {days} days", { net: money(nw.projected, data.profile.currency_code), day: (Math.round(f * nw.days * 10) / 10).toLocaleString(intlLocale()), days: nw.days }) },
      ...(s.income - otherIncome(upToNow, new Date(year, current, 1)) > 0.005 ? [{ id: "receivable-in", name: t("Salary already received"), value: -(s.income - otherIncome(upToNow, new Date(year, current, 1))) }] : []),
    ] });
    if (earned < -0.005) liabilities.push({ id: "advance", name: t("Income received in advance"), value: -earned, kind: "auto", hint: t("Received, not yet earned this month") });
  } else {
    // Spread purchases: paid at once, used up month by month — the part not
    // yet used comes off Accounts and shows as an asset (book value).
    const book = spreadBookValue(data, month);
    assets.push({ id: "accounts", name: t("Accounts"), value: cash - book.total, kind: "auto", hint: t("Start of the year + what each month added") });
    assets.push({ id: "investments", name: t("Investments"), value: inv.total, kind: "auto", hint: inv.real ? t("Market value") : t("Holdings at cost") });
    if (book.total > 0.005) assets.push({ id: "spread", name: t("Spread purchases"), value: book.total, kind: "auto", hint: t("Paid, not yet used up (book value)") });
  }

  // Breakdowns: Accounts per account (1 January + what was booked on it up
  // to the month's end), the rest of the year's cash flow on its own line;
  // Investments per kind.
  const at = isCurrent ? now : new Date(month.getFullYear(), month.getMonth() + 1, 0, 23, 59, 59);
  const acc = assets.find((l) => l.id === "accounts");
  // Amounts to receive, out of Accounts: income without an account (it was
  // counted in Accounts), and open advances (they left an account, but are
  // owed to you — not spending, so Accounts never counted them out).
  const pending = pendingIncome(data, at);
  const pendingTotal = pending.reduce((s2, x) => s2 + num(x.amount), 0);
  const advances = openAdvances(data, at);
  const advanceTotal = advances.reduce((s2, x) => s2 + num(x.amount), 0);
  if (acc && pendingTotal + advanceTotal > 0.005) {
    acc.value -= pendingTotal + advanceTotal;
    const cats = new Map(data.categories.map((c) => [c.id, c.name]));
    const day = (d: string) => new Date(d).toLocaleDateString(intlLocale(), { day: "numeric", month: "short" });
    assets.splice(assets.indexOf(acc) + 1, 0, {
      id: "pending",
      name: t("Amounts to receive"),
      value: pendingTotal + advanceTotal,
      kind: "auto",
      hint: t("Income not yet received on an account, and money you advanced"),
      parts: [
        ...pending.map((x) => ({
          id: x.id,
          name: `${x.note || (x.category_id ? cats.get(x.category_id) : "") || t("Income")} · ${day(x.date)}`,
          value: num(x.amount),
          receive: true,
          ...(advances.length ? { group: t("Income") } : {}),
        })),
        ...advances.map((x) => ({
          id: x.id,
          name: `${x.note || t("Advanced")} · ${day(x.date)}`,
          value: num(x.amount),
          group: t("Advanced"),
          advance: true,
        })),
      ],
    });
  }
  if (acc) {
    const flows = accountFlows(data, at);
    const inOut = accountInOut(data, at);
    // The month view's hints start on the month's first day (Bart, 18 Nov):
    // the balance at the end of the month before, and this month's in/out.
    // January (and the years view) start on 1 January.
    const fromMonth = context === "month" && month.getFullYear() === year && month.getMonth() > 0;
    const before = new Date(month.getFullYear(), month.getMonth(), 0, 23, 59, 59, 999);
    const flowsBefore = fromMonth ? accountFlows(data, before) : null;
    const inOutBefore = fromMonth ? accountInOut(data, before) : null;
    const firstDay = `1 ${shortMonth(new Date(month.getFullYear(), month.getMonth(), 1))}`;
    // Grouped by kind in a bank's order (current, savings, credit, cash,
    // investment accounts), each group in the order the accounts were added —
    // so it reads like the bank's own overview. Every kind is listed: one left
    // out showed its balance as a Correction (30 Nov).
    const KINDS: Account["type"][] = ["checking", "savings", "credit", "cash", "investment"];
    const GROUP: Record<string, string> = { checking: t("Current accounts"), savings: t("Savings accounts"), credit: t("Credit cards"), cash: t("Cash"), investment: t("Investment accounts") };
    const parts: NonNullable<BalanceLine["parts"]> = KINDS.flatMap((kind) =>
      live(data.accounts)
        .filter((a) => a.type === kind)
        .map((a) => {
          // Context: the balance the period started with, and what came in
          // and went out since.
          const cur = data.profile.currency_code;
          const ytd = inOut.get(a.id) ?? { in: 0, out: 0 };
          let hint: string;
          if (flowsBefore && inOutBefore) {
            const b = inOutBefore.get(a.id) ?? { in: 0, out: 0 };
            const io = { in: ytd.in - b.in, out: ytd.out - b.out };
            const start = money(num(a.balance) + (flowsBefore.get(a.id) ?? 0), cur);
            hint = io.in + io.out < 0.005
              ? t("{date} {start} · nothing booked on it this month", { date: firstDay, start })
              : t("{date} {start} · in {inflow} · out {outflow}", { date: firstDay, start, inflow: money(io.in, cur), outflow: money(io.out, cur) });
          } else {
            hint = ytd.in + ytd.out < 0.005
              ? t("1 Jan {start} · nothing booked on it this year", { start: money(num(a.balance), cur) })
              : t("1 Jan {start} · in {inflow} · out {outflow}", { start: money(num(a.balance), cur), inflow: money(ytd.in, cur), outflow: money(ytd.out, cur) });
          }
          return { id: a.id, name: a.name || t("Account"), value: num(a.balance) + (flows.get(a.id) ?? 0), flow: flows.get(a.id) ?? 0, group: GROUP[kind], hint };
        })
        // An empty savings pot isn't worth a line (it shows again once it
        // isn't); an empty current account, card or cash stays — you pay with it.
        .filter((p) => kind !== "savings" || Math.abs(p.value) >= 0.005),
    );
    const rest = acc.value - parts.reduce((s2, p) => s2 + p.value, 0);
    if (Math.abs(rest) >= 0.005) parts.push({ id: "unassigned", name: t("Correction"), value: rest, hint: t("Difference between your account balances and this year's bookings") });
    if (parts.length) acc.parts = parts;
  }
  const invLine = assets.find((l) => l.id === "investments");
  if (invLine) {
    const KIND: Record<string, string> = { stock: t("Stocks"), crypto: t("Crypto"), metal: t("Metals") };
    const kinds = investmentsByKind(data, at);
    invLine.parts = [...kinds]
      .map(([k, v]) => ({ id: `kind-${k}`, name: `${KIND[k] ?? k} · ${v.count === 1 ? t("1 holding") : t("{n} holdings", { n: v.count })}`, value: v.value, href: "/app/investments" }))
      .sort((a, b) => b.value - a.value);
  }

  const totalAssets = assets.reduce((t, l) => t + l.value, 0);
  const totalDebt = liabilities.reduce((t, l) => t + l.value, 0);
  const equity = totalAssets - totalDebt;
  return { assets, liabilities, totalAssets, totalDebt, equity, isCurrent };
}

export type BalanceYearSeries = { id: string; name: string; values: number[]; estimate?: boolean };

/** The balance per year-end, post by post as far as it can be worked out —
 *  for Balance over time › Years. Years: every imported year-end stand
 *  (yearSnapshots) and today. Worked out per year:
 *    homes — between the purchase (price, date) and today's value, linearly
 *      (an estimate; 0 before the purchase; without a purchase date, today's
 *      value is used only for this year);
 *    mortgage parts — the remaining debt on their schedule;
 *    investments — at market value where prices reach back, else at cost
 *      for what was held by then;
 *  and the rest of each year's imported total as "Other assets" / "Other
 *  debts" (this year: the remaining posts of today's sheet). Equity = assets
 *  − debts. Generic: works with any mix of snapshots, homes and holdings. */
export function balanceYears(data: FinanceData, now: Date) {
  const y0 = now.getFullYear();
  const snaps = new Map((data.yearSnapshots ?? []).filter((s) => s.year < y0).map((s) => [s.year, s]));
  const years = [...[...snaps.keys()].sort((a, b) => a - b), y0];
  const today = balanceSheet(data, now, new Date(y0, now.getMonth(), 1));
  const yearEnd = (y: number) => (y === y0 ? now : new Date(y, 11, 31, 23, 59));
  const firstPrice = Math.min(...Object.values(data.market ?? {}).map((p) => (p.length ? p[0][0] : Infinity)), Infinity);
  const investAt = (y: number) => {
    if (y === y0) return investmentsValue(data, now).total;
    const at = yearEnd(y);
    if (at.getTime() >= firstPrice) return investmentsValue(data, at).total;
    return live(data.holdings).filter((h) => Date.parse(h.date_added) <= at.getTime()).reduce((s, h) => s + num(h.cost_basis), 0);
  };
  const assets: BalanceYearSeries[] = [];
  const funding: BalanceYearSeries[] = [];
  for (const { property, parts } of homes(data)) {
    const pd = property.purchase_date ? new Date(property.purchase_date) : null;
    const price = num(property.purchase_price ?? property.value);
    const valueAt = property.value_date ? new Date(property.value_date) : now;
    assets.push({
      id: `property-${property.id}`,
      name: property.name || t("Home"),
      estimate: true,
      values: years.map((y) => {
        if (y === y0) return num(property.value);
        if (!pd) return 0;
        const at = yearEnd(y);
        if (at < pd) return 0;
        const k = valueAt > pd ? Math.min((at.getTime() - pd.getTime()) / (valueAt.getTime() - pd.getTime()), 1) : 1;
        return price + (num(property.value) - price) * k;
      }),
    });
    for (const part of parts) {
      funding.push({
        id: `mortgage-${part.id}`,
        name: part.name || t("Mortgage"),
        values: years.map((y) => (yearEnd(y) < part.start ? 0 : summarizePart(part, yearEnd(y)).balance)),
      });
    }
  }
  // Other loans: on their schedule from the stand on; before it, unknown
  // (it stays under Other debts).
  for (const loan of liveLoans(data)) {
    const from = new Date(loan.start_date);
    funding.push({ id: `loan-${loan.id}`, name: loan.name || t("Loan"), values: years.map((y) => (yearEnd(y) < from ? 0 : loanAt(loan, yearEnd(y)).balance)) });
  }
  const inv = years.map(investAt);
  if (inv.some((v) => v > 0.005)) assets.push({ id: "investments", name: t("Investments"), values: inv });
  // Your own posts (a loan from family, a student loan, a car…): today their
  // current value; an earlier year-end the latest stand entered up to then.
  // Before a post's first stand it's unknown, so it stays under Other.
  const stands = live(data.balanceValues ?? []);
  for (const item of live(data.balanceItems ?? []).sort((a, b) => a.sort_order - b.sort_order)) {
    const rows = stands.filter((v) => v.item_id === item.id).sort((a, b) => b.month.localeCompare(a.month));
    const values = years.map((y) => {
      if (y === y0) return num(item.current_value);
      const at = rows.find((v) => v.month.slice(0, 7) <= `${y}-12`);
      return at ? num(at.value) : 0;
    });
    (item.side === "asset" ? assets : funding).push({ id: item.id, name: item.name || t("Untitled"), values });
  }
  const totalA = years.map((y) => (y === y0 ? today.totalAssets : num(snaps.get(y)!.assets)));
  const totalD = years.map((y) => (y === y0 ? today.totalDebt : num(snaps.get(y)!.liabilities)));
  const knownA = years.map((_, i) => assets.reduce((s, a) => s + a.values[i], 0));
  const knownD = years.map((_, i) => funding.reduce((s, a) => s + a.values[i], 0));
  assets.push({ id: "other-assets", name: t("Other assets"), values: years.map((_, i) => Math.max(totalA[i] - knownA[i], 0)) });
  funding.push({ id: "other-debts", name: t("Other debts"), values: years.map((_, i) => Math.max(totalD[i] - knownD[i], 0)) });
  funding.unshift({ id: "equity", name: t("Equity"), values: years.map((_, i) => Math.max(totalA[i] - totalD[i], 0)) });
  const keep = (s: BalanceYearSeries[]) => s.filter((x) => x.values.some((v) => v > 0.005));
  return { years, assets: keep(assets), funding: keep(funding) };
}
