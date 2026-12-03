"use client";

import { t } from "@/lib/i18n";
import { live, monthToDate, num, spendByCategory, spendByCategoryYear, summarize, yearForecast } from "@/lib/finance/calc";
import { fixedCostsOf } from "./FixedCosts";
import Segmented from "./Segmented";
import { isMortgageName, mortgageMonth } from "@/lib/finance/mortgageCheck";
import { useState } from "react";
import { upcomingFixedCosts } from "@/lib/finance/recurring";
import { money } from "@/lib/finance/format";
import type { FinanceData } from "@/lib/finance/types";
import type { PastYear } from "@/lib/finance/pastYear";
import CategoryIcon from "./CategoryIcon";
import { useMonthFraction } from "./charts";
import type { Mode } from "./LiveTiles";

// The Expenses page's category tiles: "All" and one tile per category with
// what it took this month (or this year), its share of all spending and of
// the income over the same period (as entered). Picking one hands
// the page to that category (scopeToCategory); picking it again, or All,
// gives the whole picture back.

export default function CategoryTiles({ data, now, mode, currency, selected, onSelect, past }: {
  data: FinanceData;
  now: Date;
  mode: Mode;
  currency: string;
  selected: string | null;
  onSelect: (id: string | null) => void;
  /** Year view of an earlier year: bookings and imported totals (pastYear). */
  past?: PastYear;
}) {
  const month = new Date(now.getFullYear(), now.getMonth(), 1);
  const raw = past ? past.rows : (mode === "month" ? spendByCategory(data, month) : spendByCategoryYear(data, now)).map((r) => ({ category: r.category, spent: r.spent }));
  // Net (Bart, 25 Nov): the mortgage tile less the tax refund booked in the
  // period — they cancel out — and that refund out of the income too.
  const refund = past ? 0 : Array.from({ length: mode === "month" ? 1 : now.getMonth() + 1 }, (_, m) => mortgageMonth(data, mode === "month" ? month : new Date(now.getFullYear(), m, 1))?.refundBooked ?? 0).reduce((a, b) => a + b, 0);
  // Fixed costs live (Bart, 2 Dec — like the dashboard since 1 Dec): while
  // the period runs through today, this month's fixed costs (paid, booked
  // for later and still to come) count for the part of the month that has
  // passed, ticking; the month's full amount is a side note under the tile.
  const today0 = new Date();
  const runsToday0 = !past && (mode === "month"
    ? month.getFullYear() === today0.getFullYear() && month.getMonth() === today0.getMonth()
    : now.getFullYear() === today0.getFullYear());
  const thisMonth = new Date(today0.getFullYear(), today0.getMonth(), 1);
  const topOf = new Map(data.categories.map((c) => [c.id, c.parent_id ?? c.id]));
  const fixedMonth = new Map<string, number>(), bookedNow = new Map<string, number>();
  if (runsToday0) {
    for (const { tx } of fixedCostsOf(data, thisMonth, today0).rows) {
      const top = tx.category_id ? (topOf.get(tx.category_id) ?? tx.category_id) : "";
      if (top) fixedMonth.set(top, (fixedMonth.get(top) ?? 0) + num(tx.amount));
    }
    // A spread purchase's part of this month runs over the month like a
    // fixed cost — as on the dashboard (liveFixed) and the charts below
    // (3 Dec, Bart: a tile and the chart below disagreed).
    for (const x of live(data.transactions)) {
      const d = new Date(x.date);
      if (x.type !== "expense" || !x.is_fixed_expense || !x.category_id || d.getFullYear() !== thisMonth.getFullYear() || d.getMonth() !== thisMonth.getMonth()) continue;
      const top = topOf.get(x.category_id) ?? x.category_id;
      bookedNow.set(top, (bookedNow.get(top) ?? 0) + num(x.amount));
      if (x.spread_of) fixedMonth.set(top, (fixedMonth.get(top) ?? 0) + num(x.amount));
    }
  }
  const fraction = useMonthFraction(today0, fixedMonth.size > 0, 1000);
  /** What the tile shows instead of the booked fixed costs of this month. */
  const spreadDelta = (id: string) => (fixedMonth.get(id) ?? 0) * fraction - (bookedNow.get(id) ?? 0);
  const withUpcoming = [...raw];
  for (const id of fixedMonth.keys()) {
    if (withUpcoming.some((r) => r.category.id === id)) continue;
    const c = data.categories.find((x) => x.id === id && !x.deleted_at);
    if (c) withUpcoming.push({ category: c, spent: 0 });
  }
  const mortgageTop = withUpcoming.find((r) => isMortgageName(r.category.name))?.category.id;
  const [netView, setNetView] = useState(() => { try { return localStorage.getItem("pf-net-refund") === "1"; } catch { return false; } });
  const net = netView && refund > 0 && !!mortgageTop;
  // Net of the refund: this month's refund goes as the month passes too.
  const refundShown = runsToday0 && mode === "month" ? refund * fraction : refund;
  const cut = (id: string, v: number) => (net && id === mortgageTop ? Math.max(v - refundShown, 0) : v);
  const rows = withUpcoming.map((r) => ({ ...r, spent: cut(r.category.id, r.spent + spreadDelta(r.category.id)) }));
  const total = rows.reduce((s, r) => s + r.spent, 0);
  // What's fixed in each tile (Bart, 25 Nov): fixed costs booked in the
  // period, per top-level category (subcategories rolled in).
  const fixedBy = new Map<string, number>();
  if (!past) {
    const parentOf = new Map(data.categories.map((c) => [c.id, c.parent_id ?? c.id]));
    for (const x of live(data.transactions)) {
      const d = new Date(x.date);
      if (x.type !== "expense" || !x.is_fixed_expense || d.getFullYear() !== now.getFullYear() || (mode === "month" && d.getMonth() !== now.getMonth()) || !x.category_id) continue;
      const top = parentOf.get(x.category_id) ?? x.category_id;
      fixedBy.set(top, (fixedBy.get(top) ?? 0) + num(x.amount));
    }
  }
  for (const id of new Set([...fixedMonth.keys(), ...bookedNow.keys()])) fixedBy.set(id, Math.max((fixedBy.get(id) ?? 0) + spreadDelta(id), 0));
  if (net && mortgageTop) fixedBy.set(mortgageTop, cut(mortgageTop, fixedBy.get(mortgageTop) ?? 0));
  const fixedTotal = [...fixedBy.values()].reduce((a, b) => a + b, 0);
  // The third ring (month view): the whole month's fixed costs — paid, booked
  // for later and still to come — per category, against the income.
  const fixedRows: Row[] = [];
  if (mode === "month" && !past) {
    const parentOf = new Map(data.categories.map((c) => [c.id, c.parent_id ?? c.id]));
    const by = new Map<string, number>();
    for (const { tx } of fixedCostsOf(data, month, now).rows) {
      const top = tx.category_id ? (parentOf.get(tx.category_id) ?? tx.category_id) : "";
      by.set(top, (by.get(top) ?? 0) + num(tx.amount));
    }
    for (const [id, v] of by) {
      const c = data.categories.find((x) => x.id === id);
      fixedRows.push({ category: c ?? { id: "", color_hex: "8E8E93", name: t("No category") }, spent: v });
    }
    fixedRows.sort((a, b) => b.spent - a.spent);
  }
  const fixedLine = (fixed: number, spent: number) =>
    fixed > 0.005 ? <span className="pf-cattile-meta pf-cattile-fixed">{spent - fixed < 0.5 ? t("All fixed") : t("{amount} fixed", { amount: money(fixed, currency) })}</span> : null;
  // The month's full fixed amount, under a tile that spreads it (month view).
  const monthNote = (full: number) =>
    mode === "month" && full > 0.005 ? <span className="pf-cattile-meta pf-cattile-note">{t("{amount} this month in total", { amount: money(full, currency) })}</span> : null;
  /** The tile's amount with the rest of the month's fixed costs on top (and,
   *  net, the whole refund off). */
  const fullOf = (id: string, spent: number) =>
    spent + (fixedMonth.get(id) ?? 0) * (1 - fraction) + (net && id === mortgageTop ? refundShown - refund : 0);
  // "% of income": against the month's income — this month the expected
  // income (salary + side income), since the salary may not be in yet; a
  // finished month what came in. The year: finished months + this month.
  const today = new Date();
  const isThisMonth = month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth();
  const monthIncome = (m: Date) => {
    const entered = summarize(data.transactions, m).income;
    const current = m.getFullYear() === today.getFullYear() && m.getMonth() === today.getMonth();
    return current ? Math.max(entered, yearForecast(data, today)[0]?.income ?? entered) : entered;
  };
  const income = (net ? -refund : 0) + (past ? past.income :
    mode === "month"
      ? isThisMonth ? monthIncome(month) : summarize(data.transactions, month).income
      : Array.from({ length: now.getMonth() + 1 }, (_, m) => monthIncome(new Date(now.getFullYear(), m, 1))).reduce((a, b) => a + b, 0));
  // The second ring: earned so far against spent so far, both spread over
  // the month like the live tiles — salary and fixed costs (also those still
  // to come) as the month passes, side income and variable spending as
  // booked. Only while the period shown runs through today.
  const runsToday = !past && (mode === "month" ? isThisMonth : now.getFullYear() === today.getFullYear());
  const soFar = runsToday ? toDate(data, today, rows, mode === "year") : null;
  const ofIncome = (v: number) => (income > 0 ? t("{pct}% of income", { pct: Math.round((v / income) * 100) }) : null);
  const cats = live(data.categories);
  return (
    <>
    {refund > 0 && mortgageTop && (
      <div className="pf-net-toggle">
        <Segmented
          size="sm"
          label={t("Mortgage")}
          value={net ? "net" : "gross"}
          onChange={(v) => { setNetView(v === "net"); try { localStorage.setItem("pf-net-refund", v === "net" ? "1" : "0"); } catch {} }}
          // "Cash flow | Net" (Bart, 28 Nov: clearer than gross/net): cash
          // flow = as it goes through your account, the mortgage in full and
          // the refund as income; net = the mortgage less the refund.
          options={[{ value: "gross", label: t("Cash flow") }, { value: "net", label: t("Net of tax refund") }]}
        />
        <small>{net ? t("Mortgage less the tax refund {amount}; the refund is out of the income too", { amount: money(refund, currency) }) : t("As it goes through your account: the mortgage in full, the tax refund {amount} as income", { amount: money(refund, currency) })}</small>
      </div>
    )}
    <div className="pf-cattiles-wrap">
    <div className="pf-cattiles-row">
    <div className="pf-cattiles" role="tablist" aria-label={t("Categories")}>
      <button type="button" role="tab" aria-selected={selected === null} className="pf-cattile" data-on={selected === null} style={{ ["--c" as string]: "#ff453a" }} onClick={() => onSelect(null)}>
        <span className="pf-cattile-head">
          <span className="pf-cattile-all">∑</span>
          <span className="pf-cattile-name">{t("All")}</span>
        </span>
        <b className="pf-rounded">{money(total, currency)}</b>
        <span className="pf-cattile-bar"><span style={{ width: "100%" }} /></span>
        {ofIncome(total) && <span className="pf-cattile-meta pf-cattile-income" data-over={total > income}>{ofIncome(total)}</span>}
        {fixedLine(fixedTotal, total)}
        {fixedMonth.size > 0 && monthNote(rows.reduce((sum, r) => sum + fullOf(r.category.id, r.spent), 0))}
      </button>
      {rows.map(({ category: c, spent }, i) => {
        const subs = cats.filter((s) => s.parent_id === c.id).length;
        return (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={selected === c.id}
            className="pf-cattile"
            data-on={selected === c.id}
            data-dim={selected !== null && selected !== c.id}
            style={{ ["--c" as string]: `#${c.color_hex}`, animationDelay: `${i * 30}ms` }}
            onClick={() => onSelect(selected === c.id ? null : c.id)}
          >
            <span className="pf-cattile-head">
              <CategoryIcon icon={c.icon} colorHex={c.color_hex} size={22} />
              <span className="pf-cattile-name">{c.name}</span>
            </span>
            <b className="pf-rounded">{money(spent, currency)}</b>
            <span className="pf-cattile-bar"><span style={{ width: `${total ? (spent / total) * 100 : 0}%` }} /></span>
            <span className="pf-cattile-meta">
              {t("{pct}% of spending", { pct: Math.round(total ? (spent / total) * 100 : 0) })}{subs > 0 ? ` · ${subs === 1 ? t("1 subcategory") : t("{n} subcategories", { n: subs })}` : ""}
            </span>
            {ofIncome(spent) && <span className="pf-cattile-meta pf-cattile-income" data-over={spent > income}>{ofIncome(spent)}</span>}
            {fixedLine(fixedBy.get(c.id) ?? 0, spent)}
            {fixedMonth.has(c.id) && monthNote(fullOf(c.id, spent))}
          </button>
        );
      })}
    </div>
    <div className="pf-incomerings">
    {income > 0 && <IncomeRing rows={rows} income={income} currency={currency} label={mode === "year" && !past ? t("of this year's income spent") : t("of your income spent")} />}
    {soFar && soFar.income > 0 && <IncomeRing rows={soFar.rows} income={soFar.income} currency={currency} label={t("of the income earned so far spent")} />}
    {fixedRows.length > 0 && income > 0 && <IncomeRing rows={fixedRows} income={income} currency={currency} label={t("of your income goes to fixed costs")} />}
    </div>
    </div>
    </div>
    </>
  );
}

/** How much of your income you've spent so far, at a glance: income is the
 *  green ring, spending eats into it in shades of red (a shade per
 *  category, each its share of income); over 100% it's all red. */
type Row = { category: { id: string; color_hex: string; name: string }; spent: number };

/** Earned and spent up to `today`, per category: this month's fixed costs
 *  (booked + still to come) × the part of the month gone, plus what's been
 *  spent variably; a year adds its finished months as entered. */
function toDate(data: FinanceData, today: Date, rows: Row[], year: boolean) {
  const month = new Date(today.getFullYear(), today.getMonth(), 1);
  const days = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const f = Math.min((today.getTime() - month.getTime()) / (days * 86_400_000), 1);
  const cats = live(data.categories);
  const root = (id: string | null) => { const c = cats.find((x) => x.id === id); return c ? c.parent_id ?? c.id : null; };
  const upcoming = new Map<string, number>();
  for (const u of upcomingFixedCosts(data, today)) {
    const r = root(u.category_id);
    if (r) upcoming.set(r, (upcoming.get(r) ?? 0) + Number(u.amount));
  }
  const thisMonth = new Map(spendByCategory(data, month).map((r) => [r.category.id, r]));
  const out = rows.map((r) => {
    const m = thisMonth.get(r.category.id);
    const booked = m?.spent ?? 0, fixed = m?.fixed ?? 0;
    const spread = (fixed + (upcoming.get(r.category.id) ?? 0)) * f + (booked - fixed);
    return { category: r.category, spent: Math.max((year ? r.spent - booked : 0) + spread, 0) };
  });
  // Fixed costs still to come in a category with nothing booked yet.
  for (const [id, v] of upcoming) {
    const c = cats.find((x) => x.id === id);
    if (c && !out.some((r) => r.category.id === id)) out.push({ category: c, spent: v * f });
  }
  const pts = monthToDate(data, today).points;
  let income = pts[pts.length - 1]?.income ?? 0;
  if (year) for (let m = 0; m < today.getMonth(); m++) income += summarize(data.transactions, new Date(today.getFullYear(), m, 1)).income;
  return { rows: out.sort((a, b) => b.spent - a.spent), income };
}

function IncomeRing({ rows, income, currency, label }: { rows: Row[]; income: number; currency: string; label: string }) {
  const total = rows.reduce((s, r) => s + r.spent, 0);
  const share = total / income;
  const R = 42, C = 2 * Math.PI * R;
  let at = 0;
  const segs = rows.map((r) => {
    const len = Math.min(r.spent / income, 1) * C;
    const seg = { id: r.category.id, color: `#${r.category.color_hex}`, len, start: at };
    at += len;
    return seg;
  }).filter((x) => x.len > 0.5 && x.start < C);
  const over = share > 1;
  return (
    <div className="pf-cattile pf-incomering" data-over={over || undefined} title={t("{spent} of {income} income", { spent: money(total, currency), income: money(income, currency) })}>
      <svg viewBox="0 0 100 100" width={104} height={104} aria-hidden>
        <circle cx={50} cy={50} r={R} fill="none" stroke="rgba(48,209,88,0.55)" strokeWidth={9} />
        <g transform="rotate(-90 50 50)">
          {segs.map((g, i) => (
            <circle key={g.id} cx={50} cy={50} r={R} fill="none" stroke={over ? "#ff453a" : `hsl(${4 + (i % 4) * 7}, ${88 - (i % 3) * 10}%, ${58 - (i % 5) * 6}%)`} strokeWidth={9}
              strokeDasharray={`${Math.max(Math.min(g.len, C - g.start) - 1.2, 0.3)} ${C}`} strokeDashoffset={-g.start}
              className="pf-incomering-seg" style={{ animationDelay: `${i * 70}ms` }} />
          ))}
        </g>
      </svg>
      <span className="pf-incomering-text">
        <b className="pf-rounded" style={{ color: over ? "var(--pf-red)" : undefined }}>{Math.round(share * 100)}%</b>
        <span>{label}</span>
        <em className="pf-rounded">{t("{spent} of {income}", { spent: money(total, currency), income: money(income, currency) })}</em>
      </span>
    </div>
  );
}
