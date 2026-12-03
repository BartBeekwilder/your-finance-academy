"use client";

import { useMemo, useState } from "react";
import { live, num } from "@/lib/finance/calc";
import { upcomingFixedCosts } from "@/lib/finance/recurring";
import type { FinanceData } from "@/lib/finance/types";
import { intlLocale, t } from "@/lib/i18n";
import type { Mode } from "./LiveTiles";
import { MixChart, type MixLine } from "./PortfolioMix";
import Segmented from "./Segmented";
import { useFinance } from "./FinanceProvider";
import { forecastEnd, forecastMonths, planEffect, planRows, restByMonth, type PlanRow } from "@/lib/finance/budgetForecast";
import { money, shortMonth } from "@/lib/finance/format";
import { withGoal } from "@/lib/finance/budgetPlan";

// Expenses › spending per category, added up over the period (Bart, 25 Nov:
// "the same table for expenses" as Investments › Value per holding): one
// band per top-level category, stacked (Amount) or as shares (Share), with
// the mix as a bar and a list at "now" or the day pointed at. Month: every
// day of the month up to today; Year: every day of the year up to today.
// The month of `now` counts its fixed costs (booked and still to come) spread
// evenly over the month, as the live tiles and the per-day chart do (3 Dec,
// Bart: the mortgage and other fixed costs were missing here).
// "Ahead" (3 Dec, Bart) carries the bands on to the end of the year as a
// forecast (lib/finance/budgetForecast), with every category's monthly budget
// on a slider beside it: the forecast follows the sliders live, the total saving
// shows on top, and "Save as my budgets" keeps them (from this month on).

export default function SpendingMix({ data, now, mode, currency, past = false }: { data: FinanceData; now: Date; mode: Mode; currency: string; past?: boolean }) {
  const [view, setView] = useState<"sofar" | "ahead">("sofar");
  const canAhead = !past;
  const ahead = canAhead && view === "ahead";
  // The forecast starts on 1 January, so the history leads into it (3 Dec,
  // Bart: in December the month alone showed only three days).
  const fromJan = mode === "year" || ahead;
  const model = useMemo(() => {
    const year = now.getFullYear();
    // From January — or, with no spending that early, from the month of the
    // first spending this year (never later than this month).
    const thisMonth1 = new Date(year, now.getMonth(), 1);
    const firstSpend = live(data.transactions).reduce((m, x) => {
      if (x.type !== "expense") return m;
      const d = new Date(x.date);
      return d.getFullYear() === year && d < m ? d : m;
    }, thisMonth1);
    const start = !fromJan ? thisMonth1 : new Date(year, firstSpend.getMonth(), 1);
    const days = Math.max(1, Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - start.getTime()) / 86_400_000) + 1);
    const times = Array.from({ length: days }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12).getTime());
    const cats = live(data.categories);
    const byId = new Map(cats.map((c) => [c.id, c]));
    const topOf = (id: string | null) => { const c = id ? byId.get(id) : undefined; return c ? (c.parent_id ?? c.id) : ""; };
    const perDay = new Map<string, number[]>();
    const monthStart = new Date(year, now.getMonth(), 1);
    const monthEnd = new Date(year, now.getMonth() + 1, 1);
    const inThisMonth = (d: Date) => d >= monthStart && d < monthEnd;
    // This month's fixed costs per category: booked, plus (this month only)
    // the recurring ones not booked yet — the same set as liveFixed.
    const fixed = new Map<string, number>();
    for (const x of live(data.transactions)) {
      if (x.type === "expense" && x.is_fixed_expense && inThisMonth(new Date(x.date))) fixed.set(topOf(x.category_id), (fixed.get(topOf(x.category_id)) ?? 0) + num(x.amount));
    }
    if (!past) for (const x of upcomingFixedCosts(data, now)) fixed.set(topOf(x.category_id), (fixed.get(topOf(x.category_id)) ?? 0) + num(x.amount));
    for (const x of live(data.transactions)) {
      if (x.type !== "expense") continue;
      const d = new Date(x.date);
      if (x.is_fixed_expense && inThisMonth(d)) continue; // spread below
      const k = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - start.getTime()) / 86_400_000);
      if (k < 0 || k >= days) continue;
      const id = topOf(x.category_id);
      const row = perDay.get(id) ?? new Array(days).fill(0);
      row[k] += num(x.amount);
      perDay.set(id, row);
    }
    // Spread: the share of the month passed by the end of each day — by
    // `now` on its own day, so the last point matches the live tiles.
    const monthMs = monthEnd.getTime() - monthStart.getTime();
    const spreadAt = times.map((_, k) => {
      const dayEnd = new Date(start.getFullYear(), start.getMonth(), start.getDate() + k + 1).getTime();
      const at = k === days - 1 ? Math.min(now.getTime(), dayEnd) : dayEnd;
      return Math.min(1, Math.max(0, (at - monthStart.getTime()) / monthMs));
    });
    const ids = new Set([...perDay.keys(), ...[...fixed.entries()].filter(([, v]) => v > 0.005).map(([id]) => id)]);
    const lines: MixLine[] = [...ids].map((id) => {
      let sum = 0;
      const row = perDay.get(id) ?? new Array(days).fill(0);
      const f = fixed.get(id) ?? 0;
      const c = byId.get(id);
      return { id: id || "none", name: c?.name ?? t("No category"), color: `#${c?.color_hex ?? "8E8E93"}`, values: row.map((v, k) => (sum += v) + f * spreadAt[k]) };
    });
    // Biggest at the bottom of the stack.
    lines.sort((a, b) => (b.values[days - 1] ?? 0) - (a.values[days - 1] ?? 0));
    return { times, lines };
  }, [data, now, fromJan, past]);

  // Slider values that differ from the budgets as they stand (id → a month).
  const [plans, setPlans] = useState<Map<string, number>>(new Map());
  // The category whose slider is held: lit in the chart.
  const [sliding, setSliding] = useState<string | null>(null);
  // The "all variable budgets" slider: a share lower, 0–0.5.
  const [allLess, setAllLess] = useState(0);
  const { setBudget } = useFinance();
  const rows = useMemo(() => (canAhead ? planRows(data, now) : []), [canAhead, data, now]);
  const end = forecastEnd(now);

  // The actual bands, carried on day by day to `end` with each category's
  // forecast: the rest of this month evenly over the days left, every later
  // month evenly over its days.
  const shown = useMemo(() => {
    if (!ahead) return model;
    const t0 = model.times[0];
    const startDay = new Date(t0);
    const lastDay = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1);
    const total = Math.round((new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate()).getTime() - new Date(startDay.getFullYear(), startDay.getMonth(), startDay.getDate()).getTime()) / 86_400_000) + 1;
    const known = model.times.length;
    const times = Array.from({ length: total }, (_, i) => new Date(startDay.getFullYear(), startDay.getMonth(), startDay.getDate() + i, 12).getTime());
    const months = forecastMonths(now, end);
    const monthIdx = (d: Date) => (d.getFullYear() - now.getFullYear()) * 12 + d.getMonth() - now.getMonth();
    const daysLeft = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
    // Per day after today, what a category adds.
    const perDay = (amounts: number[]) =>
      times.slice(known).map((tt) => {
        const d = new Date(tt);
        const i = monthIdx(d);
        if (i === 0) return amounts[0] / Math.max(daysLeft, 1);
        const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        // Today is the last of the month: its rest goes on the 1st.
        return amounts[i] / dim + (daysLeft === 0 && i === 1 && d.getDate() === 1 ? amounts[0] : 0);
      });
    const byLine = new Map(model.lines.map((l) => [l.id, l]));
    const cats = new Map(live(data.categories).map((c) => [c.id, c]));
    const build = (pl: Map<string, number>) => {
    const lines: MixLine[] = [];
    const seen = new Set<string>();
    for (const r of rows) {
      const id = r.id || "none";
      seen.add(id);
      const old = byLine.get(id);
      const c = r.category ?? cats.get(r.id);
      const values = old ? [...old.values] : new Array(known).fill(0);
      let sum = values[known - 1] ?? 0;
      const amounts = restByMonth(r, pl.get(r.id) ?? r.base, now, end);
      if (amounts.length !== months.length) continue;
      for (const v of perDay(amounts)) values.push((sum += v));
      lines.push({ id, name: old?.name ?? c?.name ?? t("No category"), color: old?.color ?? `#${c?.color_hex ?? "8E8E93"}`, values });
    }
    // Spent on something without a plan row (e.g. only in an earlier month): flat from today.
    for (const l of model.lines) if (!seen.has(l.id)) lines.push({ ...l, values: [...l.values, ...new Array(total - known).fill(l.values[known - 1] ?? 0)] });
    // Ordered by the forecast with the budgets as they stand — not as slid,
    // so a row never jumps away from under the finger (3 Dec, Bart).
    const baseEnd = new Map(rows.map((r) => [r.id || "none", restByMonth(r, r.base, now, end).reduce((a, b) => a + b, 0)]));
    const rank = (l: MixLine) => (l.values[known - 1] ?? 0) + (baseEnd.get(l.id) ?? 0);
    lines.sort((a, b) => rank(b) - rank(a));
    return lines;
    };
    // With budgets slid: the forecast as it stood, for the dashed line.
    const changed = [...plans.entries()].some(([id, v]) => Math.abs(v - (rows.find((r) => r.id === id)?.base ?? v)) > 0.005);
    return { times, lines: build(plans), ghost: changed ? build(new Map()) : undefined };
  }, [ahead, model, rows, plans, now, end, data.categories]);

  if (!model.lines.length || (model.times.length < 2 && !ahead)) return null;
  const day = (ms: number) => new Date(ms).toLocaleDateString(intlLocale(), { day: "numeric", month: "short" });
  const dayYear = (ms: number) => new Date(ms).toLocaleDateString(intlLocale(), { day: "numeric", month: "short", year: "numeric" });
  const lastMs = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 1, 12).getTime();
  // Ahead: a label at the start of every month (every other one past six).
  const monthTicks = ahead
    ? (() => {
        const ms = shown.times.filter((tt) => new Date(tt).getDate() === 1);
        const every = ms.length > 12 ? 3 : ms.length > 6 ? 2 : 1;
        return ms.filter((_, i) => i % every === 0).map((tt) => ({ t: tt, label: shortMonth(new Date(tt)) }));
      })()
    : undefined;
  const plan = ahead ? planUi({ from: dayYear(model.times[0]), rows, plans, setPlans: (m: Map<string, number>) => { if (!m.size) setAllLess(0); setPlans(m); }, allLess, setAllLess, setSliding, now, end, until: dayYear(lastMs), currency, soFar: model.lines.reduce((t, l) => t + (l.values[l.values.length - 1] ?? 0), 0), setBudget }) : null;
  return (
    <MixChart
      title={t("Spending per category, added up")}
      right={canAhead ? <Segmented label={t("Period")} value={view} onChange={setView} options={[{ value: "sofar", label: t("So far") }, { value: "ahead", label: t("To {date}", { date: dayYear(lastMs) }) }]} /> : undefined}
      times={shown.times}
      lines={shown.lines}
      currency={currency}
      labelAt={(k) => (ahead ? dayYear(shown.times[k]) : day(shown.times[k]))}
      nowLabel={ahead ? dayYear(lastMs) : t("Today")}
      nowPrefix={ahead ? t("Forecast") : mode === "month" ? t("This month") : t("This year")}
      xTicks={monthTicks}
      storageKey="pf-spendmix-hidden"
      futureFrom={ahead ? model.times[model.times.length - 1] + 12 * 3_600_000 : undefined}
      lit={ahead ? sliding : undefined}
      sideHead={plan?.head}
      rowExtra={plan?.rowExtra}
      sideFoot={plan?.foot}
      toneOf={plan?.toneOf}
      ghost={"ghost" in shown ? shown.ghost : undefined}
    />
  );
}

/** The forecast's controls, in the list beside the chart (3 Dec, Bart: so
 *  the effect shows right next to the slider): the saving on top, under every
 *  category with variable spending a slider with its monthly budget (fixed
 *  costs get a "fixed" tag), Reset and Save at the bottom. */
function planUi({ from, rows, plans, setPlans, allLess, setAllLess, setSliding, now, end, until, currency, soFar, setBudget }: {
  from: string; rows: PlanRow[]; plans: Map<string, number>; setPlans: (m: Map<string, number>) => void; allLess: number; setAllLess: (v: number) => void; setSliding: (id: string | null) => void;
  now: Date; end: Date; until: string; currency: string; soFar: number;
  setBudget: (categoryId: string, month: Date, amount: number) => Promise<void>;
}) {
  const effect = planEffect(rows, plans, now, end);
  const changed = [...plans.entries()].filter(([id, v]) => Math.abs(v - (rows.find((r) => r.id === id)?.base ?? v)) > 0.005);
  const byLine = new Map(rows.map((r) => [r.id || "none", r]));
  const adjustable = rows.filter((r) => r.adjustable && r.base > 0.005);
  const good = effect.saving > 0.5, bad = effect.saving < -0.5;
  const set = (id: string, v: number) => {
    const next = new Map(plans);
    next.set(id, v);
    setPlans(next);
  };
  const save = async () => {
    const month = new Date(now.getFullYear(), now.getMonth(), 1);
    for (const [id, v] of changed) await setBudget(id, month, Math.round(v * 100) / 100);
    setPlans(new Map());
  };

  // Two totals side by side (3 Dec, Bart): the forecast with the budgets as
  // they stand, and with the budgets as slid; the saving between them.
  const tone = good ? "good" : bad ? "bad" : undefined;
  const head = (
    <div className="pf-fc-head">
      <span className="pf-fc-label">{t("Spending {from} – {to}", { from, to: until })}</span>
      <div className="pf-fc-totals">
        <span className="pf-fc-tot">
          <small>{t("Forecast")}</small>
          <b className="pf-rounded">{money(soFar + effect.before, currency)}</b>
        </span>
        <span className="pf-fc-arrow" aria-hidden data-on={tone ? true : undefined}>→</span>
        <span className="pf-fc-tot" data-tone={tone}>
          <small>{t("With your budgets")}</small>
          <b className="pf-rounded">{money(soFar + effect.after, currency)}</b>
        </span>
      </div>
      <span className="pf-fc-saving" data-tone={tone}>
        {good
          ? t("You save {amount} · {month} a month", { amount: money(effect.saving, currency), month: money(effect.perMonth, currency) })
          : bad
            ? t("{amount} more · {month} a month", { amount: money(-effect.saving, currency), month: money(-effect.perMonth, currency) })
            : t("Slide a budget to see what it saves")}
      </span>
      {/* One slider for every variable budget at once, a share lower (3 Dec,
          Bart) — the same friendly rounding as the month close's goals;
          single categories can be slid on from there. */}
      <label className="pf-fc-all">
        <span className="pf-fc-all-name">{t("All variable budgets")}</span>
        <input
          className="pf-fc-range"
          type="range"
          min={0}
          max={0.5}
          step={0.01}
          value={allLess}
          disabled={!adjustable.length}
          onChange={(e) => {
            const g = Number(e.target.value);
            setAllLess(g);
            setPlans(new Map(adjustable.map((r) => [r.id, withGoal(r.base, g)])));
          }}
          style={{ ["--c" as string]: "var(--pf-green)", ["--base" as string]: "0%", ["--fill" as string]: `${(allLess / 0.5) * 100}%` }}
          aria-label={t("All variable budgets")}
        />
        <b className="pf-rounded" data-on={allLess > 0 || undefined}>{allLess > 0 ? `−${Math.round(allLess * 100)}%` : "0%"}</b>
      </label>
    </div>
  );

  const rowExtra = (lineId: string) => {
    const r = byLine.get(lineId);
    if (!r) return null;
    if (!r.adjustable) return <span className="pf-fc-fixed">{t("Fixed costs · {amount} a month", { amount: money(r.usualFix || r.fixedMonth, currency) })}</span>;
    const v = plans.get(r.id) ?? r.base;
    const step = r.base < 100 ? 5 : r.base < 1000 ? 10 : 50;
    const max = Math.max(step * 10, Math.ceil((Math.max(r.base, r.usualVar, r.varSoFar) * 2) / step) * step);
    const diff = r.base - v;
    return (
      <span className="pf-fc-row" style={{ ["--c" as string]: `#${r.category?.color_hex ?? "8E8E93"}`, ["--base" as string]: `${(r.base / max) * 100}%` }}>
        <input
          className="pf-fc-range"
          type="range"
          min={0}
          max={max}
          step={step}
          value={v}
          onChange={(e) => set(r.id, Number(e.target.value))}
          onPointerDown={() => setSliding(lineId)}
          onPointerUp={() => setSliding(null)}
          onFocus={() => setSliding(lineId)}
          onBlur={() => setSliding(null)}
          style={{ ["--fill" as string]: `${(v / max) * 100}%` }}
          aria-label={t("Budget for {name}", { name: r.category?.name ?? "" })}
        />
        <span className="pf-fc-val">
          <b className="pf-rounded">{t("{amount}/mo", { amount: money(v, currency) })}</b>
          {Math.abs(diff) > 0.5 && <small data-tone={diff > 0 ? "good" : "bad"}>{money(-diff, currency, { signed: true })}</small>}
        </span>
      </span>
    );
  };

  const foot = plans.size > 0 ? (
    <div className="pf-fc-foot">
      <button type="button" className="pf-chip" onClick={() => setPlans(new Map())}>{t("Reset")}</button>
      {changed.length > 0 && <button type="button" className="pf-button pf-button-sm" onClick={save}>{t("Save as my budgets")}</button>}
    </div>
  ) : null;

  // A category's new total until the end: green when slid down, red when up.
  const toneOf = (lineId: string) => {
    const r = byLine.get(lineId);
    const v = r ? plans.get(r.id) : undefined;
    if (!r || v === undefined || Math.abs(v - r.base) < 0.5) return undefined;
    return v < r.base ? ("good" as const) : ("bad" as const);
  };

  return { head, rowExtra, foot, toneOf };
}
