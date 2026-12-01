// Do the screens tell one story? (Bart, 30 Nov: "ik wil echt dat alles heel
// erg goed getest wordt, ook de relaties tussen de verschillende tabs en
// tegels"). Read-only. Runs the app's own calculations on the data exactly
// as every screen sees it (advances, repayments and spread purchases split
// off, as FinanceProvider does), and checks three kinds of things:
//
//  1. Relations: the dashboard tiles, Expenses, Budgets, Liquidity, the
//     balance sheet, the years view, the month report and the money model
//     give the same figure for the same thing.
//  2. Continuity: where one month ends the next one starts, every month of
//     the year; the balance sheet of a past month continues into today.
//  3. Reactions: book one thing (an expense, an income, income still to
//     receive, an advance, a repayment, a spread purchase, a fixed cost, a
//     deleted row) and every screen moves by exactly what it should — and
//     nothing else moves.
//
// On fictional data at many moments (the 1st just after midnight, mid-month,
// the last evening of a month, 1 January, 31 December, a leap day), with and
// without market prices.
//   node scripts/app-logic.mjs                 fictional data, all moments
//   node scripts/app-logic.mjs --file <json>   a data file, now only
//   TZ=America/New_York node scripts/app-logic.mjs   (another time zone)
import { createJiti } from "jiti";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const j = createJiti(import.meta.url, { alias: { "@": root } });
const L = (p) => j.import(path.join(root, p));
const calc = await L("lib/finance/calc.ts");
const { monthReport } = await L("lib/finance/monthReport.ts");
const { withAdvances, openAdvances } = await L("lib/finance/advances.ts");
const { withRepayments, repaidIn } = await L("lib/finance/repayments.ts");
const { withSpread, spreadBookValue } = await L("lib/finance/spread.ts");
const { investmentsValue } = await L("lib/finance/quotes.ts");
const { buildDemoData } = await L("lib/finance/demo.ts");
const { moneyModelBase } = await L("components/finance/MoneyModel.tsx").catch(() => ({}));
const { wealthMonth } = await L("lib/finance/wealthReport.ts");
const { monthSummary } = await L("lib/finance/progressModel.ts");
const { pastYear } = await L("lib/finance/pastYear.ts");
const { isSalaryName } = await L("lib/finance/salary.ts");
const { extrasIn } = await L("lib/finance/extras.ts");
const { paydayOutlook } = await L("lib/finance/payday.ts");

const args = process.argv.slice(2);
const fileArg = args.includes("--file") ? args[args.indexOf("--file") + 1] : null;
const verbose = args.includes("-v");

// ---------------------------------------------------------------- helpers
const r2 = (x) => (Math.round(x * 100) / 100).toFixed(2);
let checks = 0;
const fails = [];
const notes = new Map(); // known differences, counted not failed
let where = "";
function same(name, a, b, tol = 0.01) {
  checks++;
  if (!(Math.abs(a - b) <= tol)) fails.push(`[${where}] ${name}: ${r2(a)} vs ${r2(b)} (diff ${r2(a - b)})`);
}
function ok(name, cond, detail = "") {
  checks++;
  if (!cond) fails.push(`[${where}] ${name}${detail ? `: ${detail}` : ""}`);
}
const sum = (xs, f = (x) => x) => xs.reduce((a, x) => a + f(x), 0);
const n = (v) => (v == null ? 0 : Number(v));

/** The data as FinanceProvider shows it to every screen. */
const shown = (raw, market) => ({ ...withSpread(withRepayments(withAdvances(raw))), market });

/** A made-up price history per holding: daily points from two years back to
 *  `now`, wandering around 120% of the cost, so the market moves inside
 *  every month (and the 1st's price differs from the month before's). */
function fakeMarket(raw, now) {
  const out = {};
  const start = new Date(now.getFullYear() - 2, 0, 1).getTime();
  for (const [i, h] of raw.holdings.entries()) {
    const base = n(h.cost_basis) || 1000;
    const pts = [];
    for (let t = start; t <= now.getTime(); t += 86_400_000) {
      const d = (t - start) / 86_400_000;
      pts.push([t, Math.round(base * (1.2 + 0.15 * Math.sin(d / (17 + i * 5)) + 0.0004 * d) * 100) / 100]);
    }
    out[h.id] = pts;
  }
  return out;
}

const line = (bs, id) => bs.assets.find((l) => l.id === id) ?? bs.liabilities.find((l) => l.id === id);
const val = (bs, id) => line(bs, id)?.value ?? 0;
/** Liquidity on a balance sheet: the lines that are the live net worth. */
const liquidity = (bs) => val(bs, "accounts") + val(bs, "pending") + val(bs, "investments") + val(bs, "spread") + val(bs, "prepaid") + val(bs, "receivable") - val(bs, "advance");
const topCats = (d) => calc.live(d.categories).filter((c) => !c.parent_id && !c.is_income_category);

// ------------------------------------------------------- 1 + 2: relations
function relations(d, now) {
  const y = now.getFullYear(), mo = now.getMonth();
  const thisMonth = new Date(y, mo, 1);
  const nw = calc.netWorthFigures(d, now);
  const bsNow = calc.balanceSheet(d, now, thisMonth);

  // Month figures for every month of the year so far, and last December.
  const months = [...Array.from({ length: mo + 1 }, (_, m) => new Date(y, m, 1)), new Date(y - 1, 11, 1)];
  for (const m of months) {
    const label = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`;
    const r = monthReport(d, m, now);
    const s = calc.summarize(d.transactions, m);
    const tx = calc.live(d.transactions).filter((t) => calc.inMonth(t, m));
    same(`${label} report spent = summary spent`, r.spent, s.spent);
    same(`${label} report income = the month's income rows`, r.income, sum(tx.filter((t) => t.type === "income"), (t) => n(t.amount)));
    same(`${label} per-day chart income = report income`, sum(r.perDay, (x) => x.income), r.income);
    same(`${label} per-day chart spending = report spent`, sum(r.perDay, (x) => x.fixed + x.variable), r.spent);
    same(`${label} fixed + variable = spent`, r.fixedTotal + r.variableTotal, r.spent);
    same(`${label} report categories add up to spent`, sum(r.categories, (c) => c.spent), r.spent);
    same(`${label} report fixed list = fixed total`, sum(r.fixed, (t) => n(t.amount)), r.fixedTotal);
    // Expenses › categories against the category sheet (categoryYear) and the dashboard category cards.
    const byCat = calc.spendByCategory(d, m);
    for (const c of topCats(d)) {
      const cy = calc.categoryYear(d, c, new Date(m.getFullYear(), m.getMonth(), 15));
      same(`${label} category "${c.name}": card = category sheet`, byCat.find((e) => e.category.id === c.id)?.spent ?? 0, cy.months[m.getMonth()].total);
    }
    ok(`${label} no category is spent twice`, sum(byCat, (e) => e.spent) <= s.spent + 0.01, `${r2(sum(byCat, (e) => e.spent))} > ${r2(s.spent)}`);
    for (const e of byCat) ok(`${label} "${e.category.name}" fixed part ≤ spent`, e.fixed <= e.spent + 0.005);
    // Budget ring / Budgets page: a finished month's expected is what was spent.
    if (m < thisMonth) {
      const ex = calc.expectedByCategory(d, m, now);
      same(`${label} budgets: a finished month's expected = spent`, sum([...ex.values()], (e) => e.expected), s.spent);
    }
  }

  // Expenses › year against the twelve months.
  for (const c of topCats(d)) {
    const yearCat = calc.spendByCategoryYear(d, y).find((e) => e.category.id === c.id)?.spent ?? 0;
    const months12 = sum(Array.from({ length: 12 }, (_, m) => calc.spendByCategory(d, new Date(y, m, 1)).find((e) => e.category.id === c.id)?.spent ?? 0));
    same(`year view "${c.name}" = its twelve months`, yearCat, months12);
  }
  // The 12-month bars.
  for (const p of calc.last12Months(d.transactions, now)) {
    const s = calc.summarize(d.transactions, p.month);
    same(`12-month bars ${p.month.getMonth() + 1}/${p.month.getFullYear()}`, p.income - p.expense, s.income - s.spent);
  }

  // This month: Expenses forecast = Budgets = budget ring = tile sparkline.
  const ex = [...calc.expectedByCategory(d, thisMonth, now).values()];
  const fc = calc.yearForecast(d, now);
  const sNow = calc.summarize(d.transactions, thisMonth);
  const xNow = extrasIn(d, y, mo, now);
  same("forecast this month = budgets' expected (or what's booked, if more) + extras to come", fc[0].spent, Math.max(sum(ex, (e) => e.expected), sNow.spent) + xNow.spent);
  for (const f of fc.slice(1)) {
    const x = extrasIn(d, y, f.month, now);
    same(`forecast month ${f.month + 1}: income = projected + known extras`, f.income, calc.projectedNetIncome(d, new Date(y, f.month, 1)) + x.income);
  }
  ok("forecast: this month spends at least what's booked", fc[0].spent + 0.01 >= sNow.spent);
  same("forecast income this month = projected + other income + extras to come", fc[0].income, calc.projectedNetIncome(d, thisMonth) + calc.otherIncome(d, thisMonth) + xNow.income);
  // Payday outlook: starts at the everyday accounts as the balance sheet has them.
  const po = paydayOutlook(d, now);
  if (po) {
    const everyday = (line(bsNow, "accounts")?.parts ?? []).filter((p) => ["checking", "cash", "credit"].includes(calc.live(d.accounts).find((a) => a.id === p.id)?.type));
    same("payday outlook starts at the balance sheet's everyday accounts", po.start, sum(everyday, (p) => p.value));
    same("payday outlook: last day = start + everything coming − usual spending", po.endBalance, po.start + sum(po.events, (e) => e.amount) - po.variable, 0.05);
    ok("payday outlook: lowest point is a day on the way", po.days.includes(po.low));
  }
  ok("forecast covers the rest of the year", fc.length === 12 - mo);
  for (const e of ex) ok("budgets: expected ≥ already spent (variable)", e.expected + 0.01 >= e.spent - e.fixed, JSON.stringify(e));

  // Liquidity: one model behind the tile, the page and the waterfalls.
  same("liquidity: start of month = 1 January + finished months", nw.base, nw.startOfYear + sum(nw.finished));
  same("liquidity: change = work + market", nw.liveChange(now.getTime()), nw.workChange(now.getTime()) + nw.marketChange(now.getTime()));
  same("liquidity: no market move at the 1st", nw.marketChange(thisMonth.getTime() - 1), 0, 0.01);
  same("liquidity: no work at the 1st", nw.workChange(thisMonth.getTime()), calc.otherIncome(d, thisMonth, thisMonth.getTime()) - repaidIn(d, thisMonth, thisMonth.getTime()), 0.01);
  same("liquidity: holdings now = investments value", nw.holdingsTotal, investmentsValue(d, now).total);
  // The month-to-date chart's last point is the Balance tile.
  const flows = calc.accountFlows(d, now);
  const mtd = calc.monthToDate(d, now);
  const last = mtd.points[mtd.points.length - 1];
  same("month chart's last point = Balance tile (work change)", last.income - last.spent - repaidIn(d, thisMonth, now.getTime()), nw.workChange(now.getTime()));
  // …and every earlier point is the tile at that day's end (the dashboard's month path).
  for (const p of mtd.points.slice(0, -1)) {
    const at = new Date(y, mo, p.day + 1).getTime() - 1;
    same(`month chart day ${p.day} = tile at that day's end`, p.income - p.spent - repaidIn(d, thisMonth, at), nw.workChange(at));
  }
  ok("month chart has one point per day so far", mtd.points.length === now.getDate());

  // Balance sheet: every month of the year continues into the next.
  for (const [label, bs] of [["now", bsNow], ...Array.from({ length: mo }, (_, m) => [`end of month ${m + 1}`, calc.balanceSheet(d, now, new Date(y, m, 1))])]) {
    same(`balance sheet ${label}: assets − debts = equity`, bs.totalAssets - bs.totalDebt, bs.equity);
    same(`balance sheet ${label}: asset lines add up`, sum(bs.assets, (l) => l.value), bs.totalAssets);
    same(`balance sheet ${label}: debt lines add up`, sum(bs.liabilities, (l) => l.value), bs.totalDebt);
    for (const l of [...bs.assets, ...bs.liabilities]) {
      if (l.parts?.length) same(`balance sheet ${label}: "${l.name}" parts add up`, sum(l.parts, (p) => p.value), l.value);
      ok(`balance sheet ${label}: "${l.name}" is a number`, Number.isFinite(l.value));
    }
    ok(`balance sheet ${label}: no Correction line under Accounts`, !line(bs, "accounts")?.parts?.some((p) => p.id === "unassigned"), r2(line(bs, "accounts")?.parts?.find((p) => p.id === "unassigned")?.value ?? 0));
  }
  for (let m = 0; m < mo; m++) {
    const bs = calc.balanceSheet(d, now, new Date(y, m, 1));
    same(`end of month ${m + 1}: liquidity = 1 Jan + months so far (Liquidity page)`, liquidity(bs), nw.startOfYear + sum(nw.finished.slice(0, m + 1)));
  }
  // Today's sheet against the Liquidity tile.
  // Fixed costs not paid yet (still to come, or booked for later this month).
  const bookedLater = sum(calc.live(d.transactions).filter((t) => t.type === "expense" && t.is_fixed_expense && calc.inMonth(t, thisMonth) && new Date(t.date) > now), (t) => n(t.amount));
  const upcoming = calc.liveFixed(d, now) - sNow.fixed + bookedLater;
  const f = Math.min((now.getTime() - thisMonth.getTime()) / (nw.days * 86_400_000), 1);
  // The tile counts fixed costs still to come this month from the 1st; the
  // balance sheet only what has been paid (prepaid) — that part differs.
  same("balance sheet now: liquidity = Liquidity tile (less fixed costs still to come)", liquidity(bsNow), nw.base + nw.liveChange(now.getTime()) + upcoming * f, 0.05);
  const upcomingGap = upcoming * f;
  if (upcomingGap > 0.005) notes.set("tile vs balance sheet: fixed costs still to come", (notes.get("tile vs balance sheet: fixed costs still to come") ?? 0) + 1);

  // Accounts one by one (Liquidity › accounts, key figures' cash) = the sheet's Accounts.
  const accountsNow = sum(calc.live(d.accounts), (a) => n(a.balance) + (flows.get(a.id) ?? 0));
  same("accounts one by one = balance sheet Accounts", accountsNow, val(bsNow, "accounts"));
  same("Amounts to receive = income without an account + open advances",
    val(bsNow, "pending"),
    sum(calc.pendingIncome(d, now), (t) => n(t.amount)) + sum(openAdvances(d, now), (t) => n(t.amount)));
  same("spread purchases line = their book value", val(bsNow, "spread"), spreadBookValue(d, now, now).total);

  // Years view (Balance over time › Years): today's column is today's sheet.
  const yrs = calc.balanceYears(d, now);
  const i = yrs.years.length - 1;
  same("years view: today's assets = balance sheet", sum(yrs.assets, (s) => s.values[i]), bsNow.totalAssets, 0.05);
  const eq = yrs.funding.find((s) => s.id === "equity");
  same("years view: today's equity = balance sheet equity", eq?.values[i] ?? 0, Math.max(bsNow.equity, 0), 0.05);
  same("years view: funding = assets (each year)", sum(yrs.funding, (s) => s.values[i]), sum(yrs.assets, (s) => s.values[i]), 0.05);

  // Report equity line and its change.
  const rep = monthReport(d, thisMonth, now);
  same("report equity = balance sheet equity", rep.equity, bsNow.equity, 0.5);
  if (mo > 0) {
    const prev = calc.balanceSheet(d, now, new Date(y, mo - 1, 1));
    same("report: equity change = this month's sheet − last month's", rep.equityChange, bsNow.equity - prev.equity, 0.5);
  }

  // PDF "Your wealth": the accounts at the month's end are the balance sheet's
  // (and the key figures' cash): every account except investment accounts.
  const liquidParts = (bs) => (line(bs, "accounts")?.parts ?? []).filter((p) => p.id !== "unassigned" && calc.live(d.accounts).find((a) => a.id === p.id)?.type !== "investment");
  const cashNow = sum(calc.live(d.accounts).filter((a) => a.type !== "investment"), (a) => n(a.balance) + (flows.get(a.id) ?? 0));
  same("PDF wealth: accounts now = key figures' cash", wealthMonth(d, thisMonth, now, null).liqEnd, cashNow);
  for (let m = 0; m < mo; m++) {
    const w = wealthMonth(d, new Date(y, m, 1), now, null);
    const bs = calc.balanceSheet(d, now, new Date(y, m, 1));
    same(`PDF wealth month ${m + 1}: accounts at the end = balance sheet's accounts`, w.liqEnd, sum(liquidParts(bs), (p) => p.value));
    if (m > 0) same(`PDF wealth month ${m + 1}: starts where month ${m} ended`, w.liqStart, wealthMonth(d, new Date(y, m - 1, 1), now, null).liqEnd);
    same(`PDF wealth month ${m + 1}: equity = balance sheet`, w.sheet.equity, bs.equity);
    // Month close: the same three numbers as the report.
    const ms = monthSummary(d, new Date(y, m, 1), now);
    const rp = monthReport(d, new Date(y, m, 1), now);
    same(`month close ${m + 1}: income = report`, ms.income, rp.income);
    same(`month close ${m + 1}: spent = report`, ms.spent, rp.spent);
    same(`month close ${m + 1}: equity = balance sheet`, ms.equity, bs.equity);
  }
  // Expenses › last year (pastYear): its categories and months add up.
  const py = pastYear(d, y - 1);
  same("last year: categories add up to the total", sum(py.rows, (r) => r.spent), py.total);
  ok("last year: months cover at least the total booked", sum(py.months) + 0.01 >= sum(calc.spendByCategoryYear(d, y - 1), (r) => r.spent));

  // Money model starts from the balance sheet.
  if (moneyModelBase) {
    const b = moneyModelBase(d, now);
    same("money model: equity = balance sheet equity", b.cash + b.invest + b.home - b.mortgage - b.otherDebt, bsNow.equity, 0.05);
    ok("money model: month parts not negative", b.income >= 0 && b.fixed >= 0 && b.repay >= 0 && b.variable >= 0, JSON.stringify(b));
  }

  return { nw, bsNow };
}

// ---------------------------------------------------- 3: reactions
/** Everything a screen shows, as numbers, to compare before and after. */
function snapshot(d, now) {
  const y = now.getFullYear(), mo = now.getMonth();
  const m = new Date(y, mo, 1);
  const s = calc.summarize(d.transactions, m);
  const nw = calc.netWorthFigures(d, now);
  const bs = calc.balanceSheet(d, now, m);
  const flows = calc.accountFlows(d, now);
  const cats = Object.fromEntries(calc.spendByCategory(d, m).map((e) => [e.category.id, e.spent]));
  const yearCats = Object.fromEntries(calc.spendByCategoryYear(d, y).map((e) => [e.category.id, e.spent]));
  const fc = calc.yearForecast(d, now);
  const mtd = calc.monthToDate(d, now).points.at(-1);
  return {
    income: s.income, spent: s.spent, fixed: s.fixed, variable: s.variable,
    work: nw.workChange(now.getTime()), live: nw.base + nw.liveChange(now.getTime()), base: nw.base,
    equity: bs.equity, assets: bs.totalAssets, debts: bs.totalDebt,
    accounts: val(bs, "accounts"), pending: val(bs, "pending"), spread: val(bs, "spread"), prepaid: val(bs, "prepaid"), receivable: val(bs, "receivable") - val(bs, "advance"),
    perAccount: Object.fromEntries(calc.live(d.accounts).map((a) => [a.id, n(a.balance) + (flows.get(a.id) ?? 0)])),
    cats, yearCats,
    forecast: fc[0].spent, forecastIncome: fc[0].income,
    chartIncome: mtd.income, chartSpent: mtd.spent,
    report: monthReport(d, m, now).spent,
  };
}

function diff(a, b) {
  const out = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (typeof a[k] === "object" || typeof b[k] === "object") {
      const sub = diff(a[k] ?? {}, b[k] ?? {});
      if (Object.keys(sub).length) out[k] = sub;
    } else {
      const v = (b[k] ?? 0) - (a[k] ?? 0);
      if (Math.abs(v) > 0.005) out[k] = Math.round(v * 100) / 100;
    }
  }
  return out;
}

function expectMoves(name, before, after, expected, tol = 0.02) {
  const got = diff(before, after);
  const flat = (o, p = "") => Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
  const want = new Map(flat(expected));
  const have = new Map(flat(got));
  for (const k of new Set([...want.keys(), ...have.keys()])) {
    checks++;
    const w = want.get(k) ?? 0, h = have.get(k) ?? 0;
    if (Math.abs(w - h) > tol) fails.push(`[${where}] ${name}: ${k} moved ${r2(h)}, expected ${r2(w)}`);
  }
}

let seq = 0;
function tx(over) {
  seq++;
  return { id: `00000000-0000-4000-8000-e${String(seq).padStart(11, "0")}`, updated_at: "2026-01-01T00:00:00Z", deleted_at: null, note: `test ${seq}`, is_auto_income: false, is_fixed_expense: false, recurrence_id: null, category_id: null, account_id: null, ...over };
}

function reactions(raw, market, now) {
  const y = now.getFullYear(), mo = now.getMonth();
  const base = shown(raw, market);
  const before = snapshot(base, now);
  const add = (...rows) => snapshot(shown({ ...raw, transactions: [...raw.transactions, ...rows] }, market), now);
  const monthStart = new Date(y, mo, 1).getTime();
  const days = new Date(y, mo + 1, 0).getDate();
  const f = (now.getTime() - monthStart) / (days * 86_400_000);
  // Today, a little earlier (never before the 1st).
  const today = new Date(Math.max(now.getTime() - 60_000, monthStart + 1)).toISOString();
  const accounts = calc.live(raw.accounts);
  const def = accounts.find((a) => a.is_default) ?? accounts[0];
  const other = accounts.find((a) => a.id !== def.id) ?? def;
  const cats = topCats(base);
  const groceries = cats.find((c) => !c.is_fixed_expense) ?? cats[0];
  const sub = calc.live(base.categories).find((c) => c.parent_id === groceries.id);
  const fixedCat = cats.find((c) => c.is_fixed_expense) ?? cats[0];
  // An income category that counts as other income (not salary) for a small amount.
  const salaryLikeTest = calc.salaryTest(base);
  const otherInc = calc.live(base.categories).filter((c) => c.is_income_category).find((c) => !salaryLikeTest({ type: "income", amount: "50.00", category_id: c.id }));

  // A deleted row changes nothing.
  expectMoves("deleted expense", before, add(tx({ amount: "999.00", type: "expense", date: today, category_id: groceries.id, deleted_at: new Date().toISOString() })), {});

  // A variable expense today, on a subcategory, on the second account.
  const X = 123.45;
  expectMoves("expense today (subcategory, other account)", before, add(tx({ amount: X.toFixed(2), type: "expense", date: today, category_id: (sub ?? groceries).id, account_id: other.id })), {
    spent: X, variable: X, work: -X, live: -X, equity: -X, assets: -X, accounts: -X,
    perAccount: { [other.id]: -X }, cats: { [groceries.id]: X }, yearCats: { [groceries.id]: X },
    // Budgets/forecast: what's spent is in (the rest of the month at the usual pace).
    forecast: X, chartSpent: X, report: X,
  });

  // A fixed cost paid today: spent in full, the rest of the month prepaid.
  const F = 600;
  const fx = add(tx({ amount: F.toFixed(2), type: "expense", date: today, category_id: fixedCat.id, is_fixed_expense: true, account_id: def.id }));
  expectMoves("fixed cost today", before, fx, {
    spent: F, fixed: F, accounts: -F, perAccount: { [def.id]: -F }, prepaid: F * (1 - f),
    equity: -F * f, assets: -F * f, work: -F * f, live: -F * f, cats: { [fixedCat.id]: F }, yearCats: { [fixedCat.id]: F },
    forecast: fx.forecast - before.forecast, chartSpent: F * f, report: F,
  });

  // Other income today on an account.
  const I = 250;
  const inc = add(tx({ amount: I.toFixed(2), type: "income", date: today, category_id: otherInc?.id ?? null, account_id: def.id, note: "Other income test" }));
  if (otherInc) expectMoves("other income today (on an account)", before, inc, {
    income: I, work: I, live: I, equity: I, assets: I, accounts: I, perAccount: { [def.id]: I }, forecastIncome: I, chartIncome: I,
  });

  // A small amount in a Salary category before the salary is in (holiday
  // pay, €250): extra on top — the month's expected salary stays (Bart, 30 Nov).
  const salaryCat = calc.live(base.categories).find((c) => c.is_income_category && isSalaryName(c.name));
  const usual = n(base.profile.expected_net_monthly);
  if (salaryCat && usual > 1000 && calc.bookedSalary(base, new Date(y, mo, 1)) === 0) {
    expectMoves("small amount in Salary (salary not in yet)", before, add(tx({ amount: "250.00", type: "income", date: today, category_id: salaryCat.id, account_id: def.id })), {
      income: 250, work: 250, live: 250, equity: 250, assets: 250, accounts: 250, perAccount: { [def.id]: 250 }, forecastIncome: 250, chartIncome: 250,
    });
  }

  // Income still to receive (no account): owed, not on an account.
  const P = 80;
  const pend = add(tx({ amount: P.toFixed(2), type: "income", date: today, category_id: otherInc?.id ?? null, account_id: null, note: "To receive test" }));
  if (otherInc) expectMoves("income still to receive", before, pend, {
    income: P, work: P, live: P, equity: P, assets: P, pending: P, forecastIncome: P, chartIncome: P,
  });

  // An advance: not spending; off the account, onto Amounts to receive.
  const A = 300;
  expectMoves("advance (paid for someone)", before, add(tx({ amount: A.toFixed(2), type: "expense", date: today, category_id: groceries.id, account_id: def.id, advance: true })), {
    accounts: -A, pending: A, perAccount: { [def.id]: -A },
  });
  // …and paid back: nothing changes at all.
  expectMoves("advance paid back", before, add(tx({ amount: A.toFixed(2), type: "expense", date: today, category_id: groceries.id, account_id: def.id, advance: true, repaid_at: today })), {});

  // A repayment on a loan: liquidity down, debt down, equity the same, not spending.
  // (Not on the day the loan's stand was entered: a repayment that day is
  // taken to be in the stand already — loans.ts.)
  const ymd = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  const loan = calc.live(raw.loans ?? []).find((l) => l.start_date.slice(0, 10) !== ymd(new Date(today)));
  if (loan) {
    const R = 500;
    const rp = add(tx({ amount: R.toFixed(2), type: "expense", date: today, account_id: def.id, repays: loan.id }));
    expectMoves("loan repayment", before, rp, {
      // Equity stays (or gains the interest it saves on the 1st).
      accounts: -R, perAccount: { [def.id]: -R }, assets: -R, debts: rp.debts - before.debts, equity: before.debts - rp.debts - R,
      work: -R, live: -R,
    });
    // At least the amount; on the 1st before that month's payment also the
    // month's interest it saves.
    const saved = before.debts - rp.debts - R;
    ok("loan repayment: the debt goes down by the amount", saved > -0.02 && saved <= R * n(loan.rate) / 1200 + 0.02, r2(before.debts - rp.debts));
  }

  // A spread purchase (12 months): one part spent now, the rest an asset.
  const S = 1200;
  const sp = add(tx({ amount: S.toFixed(2), type: "expense", date: today, category_id: groceries.id, account_id: def.id, spread_months: 12 }));
  const part = 100;
  expectMoves("spread purchase over 12 months", before, sp, {
    spent: part, fixed: part, accounts: -S, perAccount: { [def.id]: -S }, spread: S - part, prepaid: part * (1 - f),
    equity: -part * f, assets: -part * f, work: -part * f, live: -part * f,
    cats: { [groceries.id]: part }, yearCats: { [groceries.id]: sp.yearCats[groceries.id] - (before.yearCats[groceries.id] ?? 0) },
    forecast: sp.forecast - before.forecast, chartSpent: part * f, report: part,
  });
  ok("spread purchase: this year counts only this year's parts", Math.abs((sp.yearCats[groceries.id] - (before.yearCats[groceries.id] ?? 0)) - part * (12 - mo)) < 0.02);

  // An expense dated later this month: not paid yet — the month counts it, the accounts don't.
  if (now.getDate() < days) {
    const later = new Date(y, mo, days, 12).toISOString();
    const L2 = 40;
    const lt = add(tx({ amount: L2.toFixed(2), type: "expense", date: later, category_id: groceries.id, account_id: def.id }));
    ok("expense later this month: in the month's spending", Math.abs(lt.spent - before.spent - L2) < 0.02);
    ok("expense later this month: not off the account yet", Math.abs(lt.perAccount[def.id] - before.perAccount[def.id]) < 0.02, r2(lt.perAccount[def.id] - before.perAccount[def.id]));
    ok("expense later this month: balance sheet Accounts unchanged", Math.abs(lt.accounts - before.accounts) < 0.02, r2(lt.accounts - before.accounts));
  }
}

// ---------------------------------------------------------------- run
function runAt(now, raw, market, label) {
  where = label;
  const d = shown(raw, market);
  try {
    relations(d, now);
    reactions(raw, market, now);
  } catch (e) {
    fails.push(`[${where}] crashed: ${e.stack?.split("\n").slice(0, 3).join(" | ")}`);
  }
}

/** The demo household plus what it doesn't have: a savings account, a credit
 *  card, an investment account and cash; bookings on each; income still to
 *  receive; an open advance and one paid back; a repayment on a loan last
 *  month; a spread purchase from three months ago and one from last year. */
function richer(raw, now) {
  const y = now.getFullYear(), mo = now.getMonth();
  const id = (k) => `00000000-0000-4000-8000-x${String(k).padStart(11, "0")}`;
  const acc = (k, name, type, balance) => ({ id: id(k), updated_at: "2026-01-01T00:00:00Z", deleted_at: null, name, type, balance, institution: null, is_default: false });
  const accounts = [...raw.accounts, acc(1, "Savings", "savings", "12000.00"), acc(2, "Credit card", "credit", "-450.00"), acc(3, "Broker cash", "investment", "3000.00"), acc(4, "Wallet", "cash", "120.00")];
  const cats = raw.categories.filter((c) => !c.deleted_at);
  const food = cats.find((c) => !c.is_income_category && !c.is_fixed_expense && !c.parent_id);
  const inc = cats.find((c) => c.is_income_category);
  const at = (m, d, h = 12) => new Date(y, m, d, h).toISOString();
  const T = (k, o) => ({ id: id(100 + k), updated_at: "2026-01-01T00:00:00Z", deleted_at: null, note: `rich ${k}`, is_auto_income: false, is_fixed_expense: false, recurrence_id: null, category_id: food.id, account_id: null, ...o });
  const rows = [];
  let k = 0;
  for (let m = 0; m <= mo; m++) {
    const d = m === mo ? Math.max(1, Math.min(now.getDate() - 1, 5)) : 5;
    if (new Date(y, m, d, 12) > now) continue;
    rows.push(T(k++, { amount: "64.10", type: "expense", date: at(m, d), account_id: id(2) }));     // card
    rows.push(T(k++, { amount: "200.00", type: "income", date: at(m, d), account_id: id(1), category_id: inc?.id ?? null, note: "Interest / side income" })); // savings in
    rows.push(T(k++, { amount: "15.00", type: "expense", date: at(m, d), account_id: id(4) }));      // cash
  }
  const loan = (raw.loans ?? []).find((l) => !l.deleted_at);
  if (mo > 0) {
    rows.push(T(k++, { amount: "1500.00", type: "expense", date: at(mo - 1, 10), account_id: id(1), spread_months: 6 }));
    if (loan) rows.push(T(k++, { amount: "750.00", type: "expense", date: at(mo - 1, 12), account_id: raw.accounts[0].id, repays: loan.id, category_id: null }));
    rows.push(T(k++, { amount: "90.00", type: "expense", date: at(mo - 1, 8), account_id: raw.accounts[0].id, advance: true, repaid_at: at(mo - 1, 20) }));
  }
  rows.push(T(k++, { amount: "2400.00", type: "expense", date: new Date(y - 1, 9, 3, 12).toISOString(), account_id: raw.accounts[0].id, spread_months: 24 }));
  const early = new Date(Math.max(new Date(y, mo, 1, 0, 1).getTime(), now.getTime() - 3_600_000)).toISOString();
  rows.push(T(k++, { amount: "45.00", type: "expense", date: early, account_id: raw.accounts[0].id, advance: true }));
  rows.push(T(k++, { amount: "35.00", type: "income", date: early, account_id: null, category_id: inc?.id ?? null, note: "Tikkie to receive" }));
  const salaris = { ...inc, id: id(9), name: "Salaris", sort_order: 99 };
  // Known extras: one next month (spending), holiday pay in May, one this month still ahead.
  const known_extras = [
    { id: "ke1", name: "Car insurance", type: "expense", month: ((mo + 1) % 12) + 1, day: 12, amount: "640.00" },
    { id: "ke2", name: "Holiday pay", type: "income", month: 5, day: 25, amount: "3100.00" },
    { id: "ke3", name: "Road tax", type: "expense", month: mo + 1, day: 28, amount: "210.00" },
  ];
  return { ...raw, profile: { ...raw.profile, known_extras }, accounts, categories: [...raw.categories, salaris], transactions: [...raw.transactions, ...rows] };
}

if (fileArg) {
  const raw = JSON.parse(fs.readFileSync(fileArg, "utf8"));
  const now = new Date();
  runAt(now, raw, raw.market, `${path.basename(fileArg)} now`);
} else {
  const y = new Date().getFullYear();
  const moments = [
    new Date(), // now
    new Date(y, 0, 1, 0, 30), // 1 January just after midnight
    new Date(y, 0, 31, 23, 50),
    new Date(y, 1, 15, 9, 0),
    new Date(2028, 1, 29, 18, 0), // leap day
    new Date(y, 2, 31, 23, 59), // last minute of March (DST in Europe that weekend or close)
    new Date(y, 5, 1, 0, 5), // the 1st just after midnight
    new Date(y, 6, 16, 12, 0),
    new Date(y, 9, 27, 3, 0), // around the autumn clock change
    new Date(y, 11, 31, 23, 30), // New Year's Eve
  ];
  for (const now of moments) {
    const raw = buildDemoData(now);
    const label = now.toISOString().slice(0, 16);
    runAt(now, raw, undefined, `${label} at cost`);
    runAt(now, raw, fakeMarket(raw, now), `${label} market`);
    const rich = richer(raw, now);
    runAt(now, rich, fakeMarket(rich, now), `${label} rich`);
  }
}

console.log(`${checks} checks, ${fails.length} off  (TZ=${process.env.TZ ?? Intl.DateTimeFormat().resolvedOptions().timeZone})`);
for (const [k, v] of notes) console.log(`  · note: ${k} (${v}×)`);
const shown_ = verbose ? fails : fails.slice(0, 60);
for (const f of shown_) console.log("  ✗ " + f);
if (fails.length > shown_.length) console.log(`  … ${fails.length - shown_.length} more (-v)`);
process.exit(fails.length ? 1 : 0);
