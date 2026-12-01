"use client";

import TodayWorkTile from "@/components/finance/TodayWorkTile";
import PriceChangeNotice from "@/components/finance/PriceChangeNotice";
import { intlLocale, t } from "@/lib/i18n";
import { useEffect, useMemo, useRef, useState } from "react";
import BudgetBar from "@/components/finance/BudgetBar";
import BudgetScaleSwitch from "@/components/finance/BudgetScaleSwitch";
import { useBudgetCompare, useBudgetLargestFirst } from "@/lib/prefs";
import { useFlip } from "@/lib/useFlip";
import CategoryIcon from "@/components/finance/CategoryIcon";
import { useCategoryDetail } from "@/components/finance/CategoryDetail";
import { CategoryDonut } from "@/components/finance/charts";
import { useFinance } from "@/components/finance/FinanceProvider";
import LiveTiles from "@/components/finance/LiveTiles";
import LastUpdated from "@/components/finance/LastUpdated";
import FinishSetupCard from "@/components/finance/FinishSetupCard";
import { ConfirmMonths } from "@/components/finance/EarlierMonths";
import { PendingStatement } from "@/components/finance/ReadWithAI";
import AdvanceReminders from "@/components/finance/AdvanceReminders";
import SetupCelebration from "@/components/finance/SetupCelebration";
import { KeyFiguresStrip } from "@/components/finance/KeyFigures";
import NetWorthCard from "@/components/finance/NetWorthCard";
import MoneyModel from "@/components/finance/MoneyModel";
import BalanceCard from "@/components/finance/BalanceCard";
import CategoryBars from "@/components/finance/CategoryBars";
import Segmented from "@/components/finance/Segmented";
import Link from "next/link";
import type { Mode } from "@/components/finance/LiveTiles";
import YearsOverview from "@/components/finance/YearsOverview";
import { YearCompare } from "@/components/finance/Compare";
import { accountFlows, budgetIn, live, liveFixed, num } from "@/lib/finance/calc";
import ProgressStrip from "@/components/finance/ProgressStrip";
import SavingsChart from "@/components/finance/SavingsChart";
import SortableCategoryGrid from "@/components/finance/SortableCategoryGrid";
import YearLines from "@/components/finance/YearLines";
import { yearForecast, monthProgress, netWorthFigures, projectedNetIncome, spendByCategory, spendByCategoryYear, summarize, yearsWithData } from "@/lib/finance/calc";
import { money, monthYear } from "@/lib/finance/format";
import { investmentsValue } from "@/lib/finance/quotes";
import { upcomingFixedCosts } from "@/lib/finance/recurring";

export default function DashboardPage() {
  const { data, now } = useFinance();
  const openCategory = useCategoryDetail();
  const currency = data.profile.currency_code;
  const month = new Date(now.getFullYear(), now.getMonth(), 1);
  const s = summarize(data.transactions, month);
  // Budget rows: spending per category this month, with fixed costs still to
  // come this month (recurring, not yet booked) counted in too. A fixed cost
  // without a budget (the mortgage) gets its own amount as the bar's budget,
  // so the bar fills as the month is used — as on the Budgets page.
  // Fixed costs still to come this month, added to this year's slices
  // (byCategory below already holds them for the month).
  const withComing = (slices: { category: (typeof data.categories)[number]; spent: number }[]) => {
    const extra = new Map(byCategory.map((e) => [e.category.id, e.spent]));
    const booked = new Map(spendByCategory(data, month).map((e) => [e.category.id, e.spent]));
    const out = slices.map((e) => ({ ...e, spent: e.spent + Math.max((extra.get(e.category.id) ?? 0) - (booked.get(e.category.id) ?? 0), 0) }));
    for (const e of byCategory) if (!out.some((o) => o.category.id === e.category.id)) out.push({ category: e.category, spent: e.spent });
    return out;
  };
  const byCategory = (() => {
    const cats = live(data.categories);
    const topOf = (id: string | null) => { const c = cats.find((x) => x.id === id); return c?.parent_id ?? c?.id ?? null; };
    const upcoming = new Map<string, number>();
    for (const tx of upcomingFixedCosts(data, now)) { const top = topOf(tx.category_id); if (top) upcoming.set(top, (upcoming.get(top) ?? 0) + num(tx.amount)); }
    const rows = spendByCategory(data, month).map((e) => ({ ...e, spent: e.spent + (upcoming.get(e.category.id) ?? 0), fixed: e.fixed + (upcoming.get(e.category.id) ?? 0) }));
    for (const [id, v] of upcoming) {
      if (rows.some((r) => r.category.id === id)) continue;
      const c = cats.find((x) => x.id === id);
      if (c) rows.push({ category: c, spent: v, fixed: v, budget: budgetIn(live(data.budgets), c.id, month), isOverBudget: false });
    }
    return rows.map((e) => {
      const asFixed = e.budget === null && e.fixed > 0.005;
      return { ...e, asFixed, budget: e.budget ?? (asFixed ? e.fixed : null) };
    });
  })();
  const compareBudgets = useBudgetCompare();
  const maxBudget = Math.max(1, ...byCategory.map((e) => e.budget ?? 0));
  const largestFirst = useBudgetLargestFirst();
  const budgetsRef = useRef<HTMLDivElement>(null);
  useFlip(budgetsRef, largestFirst);
  const [spendMode, setSpendMode] = useState<Mode>("month");
  // The dashboard's period, top right: Month and Year drive the live tiles
  // (and the expenses chart); Years swaps in the multi-year overview.
  const [view, setView] = useState<Mode | "years" | "model">("month");
  const pick = (v: Mode | "years" | "model") => {
    setView(v);
    if (v === "month" || v === "year") setSpendMode(v);
  };

  // Liquidity: accounts + holdings (market value) on 1 January plus this year's
  // savings (netWorthFigures — the Net worth page's model, same as iOS).
  // This month on the live model (salary and fixed costs pro rata, other
  // income and variable spending as entered), not the raw entries: fixed
  // costs book on their day long before the salary comes in.
  const nw = netWorthFigures(data, now);

  // What the investments did by themselves: market value now against the
  // last close before today / this month / this year (live quotes only).
  const invest = useMemo(() => {
    if (!data.market) return undefined;
    const v = (at: Date) => investmentsValue(data, at).total;
    const nowV = v(now), y = now.getFullYear(), m = now.getMonth();
    const before = (d: Date) => nowV - v(new Date(d.getTime() - 1));
    return { day: before(new Date(y, m, now.getDate())), month: before(new Date(y, m, 1)), year: before(new Date(y, 0, 1)) };
  }, [data, now]);

  // Where the liquidity sits (the tile's bar): savings accounts as they
  // stand now, and the investments at market value; the rest is available.
  const flows = accountFlows(data, now);
  const savings = live(data.accounts).filter((a) => a.type === "savings").reduce((t, a) => t + num(a.balance) + (flows.get(a.id) ?? 0), 0);

  // A budget bar's parts: the category itself, then each subcategory (in
  // their order), drawn in shades of its colour — as on the Budgets page.
  const budgetParts = (id: string, spent: number) => {
    const subs = data.categories.filter((c) => c.parent_id === id && !c.deleted_at).sort((a, b) => a.sort_order - b.sort_order);
    const inMonthTx = data.transactions.filter((x) => x.type === "expense" && !x.deleted_at && new Date(x.date).getFullYear() === month.getFullYear() && new Date(x.date).getMonth() === month.getMonth());
    const sub = subs.map((c) => inMonthTx.filter((x) => x.category_id === c.id).reduce((a, x) => a + Number(x.amount), 0));
    return [Math.max(spent - sub.reduce((a, b) => a + b, 0), 0), ...sub];
  };

  return (
    <div style={{ display: "grid", gap: 28 }}>
      <SetupCelebration />
      <header style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "grid", gap: 8, justifyItems: "start" }}>
          <h1 style={{ fontSize: "clamp(1.6rem, 3vw, 2.1rem)", fontWeight: 700 }}>Dashboard - {monthYear(month)}</h1>
          <LastUpdated />
        </div>
        <div style={{ display: "grid", gap: 10, justifyItems: "end" }}>
          <Clock />
          <Segmented label={t("Period")} value={view} onChange={pick} options={[{ value: "month", label: t("Month") }, { value: "year", label: t("Year") }, { value: "years", label: t("Years") }, { value: "model", label: t("Money model") }]} />
        </div>
      </header>

      {/* After a quick start: finish the rest of the setup. */}
      <PendingStatement />
      <AdvanceReminders />
      <PriceChangeNotice />
      <FinishSetupCard />
      <ConfirmMonths />

      {/* Switching to or from the money model: the new view glides in. */}
      {view === "model" ? (
        <div key="model" className="pf-view-in">
          <MoneyModel data={data} now={now} currency={currency} />
        </div>
      ) : (
      <div key={view === "years" ? "years" : "dash"} className="pf-view-in" style={{ display: "grid", gap: 28, gridTemplateColumns: "minmax(0, 1fr)" }}>
      {/* Net worth with progress beside it. */}
      <section className="pf-dash-pair pf-dash-top">
        <NetWorthCard base={nw.base} liveChange={nw.liveChange} workChange={nw.workChange} monthForecast={nw.forecast[0]?.change ?? 0} year={view === "year" ? { start: nw.startOfYear, finished: nw.finished, rest: nw.forecast.slice(1).reduce((t, f) => t + f.change, 0) } : undefined} workBefore={nw.workDone.reduce((t, v) => t + v, 0)} savings={savings} investments={nw.holdingsTotal} invest={invest} currency={currency} />
        <ProgressStrip />
      </section>
      {/* Today's income from work, live — a size up from the tiles below. */}
      {view !== "years" && <TodayWorkTile data={data} currency={currency} />}
      {/* Tiles left; year lines + donut stacked right, stretched to equal height. */}
      <section style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", alignItems: "stretch" }}>
        {view === "years" ? (
          <YearsOverview data={data} now={now} currency={currency} />
        ) : (
          <LiveTiles
            data={data}
            monthStart={month}
            monthlyIncome={projectedNetIncome(data, month)}
            enteredIncome={s.income}
            fixed={liveFixed(data, now)}
            variable={s.variable}
            currency={currency}
            mode={view}
          />
        )}
        <div style={{ display: "grid", gap: 12, gridTemplateRows: "auto 1fr" }}>
          <YearLines data={data} now={now} currency={currency} monthlyIncome={projectedNetIncome(data, month)} />
          <CategoryDonut
            // This month with the fixed costs still to come (counted live by
            // the donut, like the Spent tile); this year gets them too.
            months={Array.from({ length: now.getMonth() + 1 }, (_, m) => (m === now.getMonth() ? byCategory : spendByCategory(data, new Date(now.getFullYear(), m, 1))))}
            years={yearsWithData(data, now).map((year) => ({ year, slices: year === now.getFullYear() ? withComing(spendByCategoryYear(data, year)) : spendByCategoryYear(data, year) }))}
            currency={currency}
            now={now}
          />
        </div>
      </section>

      <BalanceCard data={data} now={now} />

      {/* The Expenses page's chart (per day or per month, by category). */}
      <section style={{ display: "grid", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Link href="/app/expenses" className="pf-section-title pf-section-link" style={{ margin: 0 }}>
            {t("Expenses")} ›
          </Link>
          {view !== "years" && <Segmented size="sm" label={t("Period")} value={spendMode} onChange={setSpendMode} options={[{ value: "month", label: t("Month") }, { value: "year", label: t("Year") }]} />}
        </div>
        {view === "years" ? <YearCompare data={data} now={now} currency={currency} /> : <CategoryBars data={data} now={now} currency={currency} mode={spendMode} />}
      </section>

      {byCategory.length > 0 && (
        <section>
          <h2 className="pf-section-title">
            {t("Spending by Category")} <span style={{ textTransform: "none", color: "var(--pf-ink-3)" }}>{t("· drag to rearrange")}</span>
          </h2>
          {/* In the user's own order (sort_order), not by amount, so rearranging sticks. */}
          <SortableCategoryGrid categories={byCategory.map((e) => e.category).sort((a, b) => a.sort_order - b.sort_order)} />
        </section>
      )}

      <section>
        <h2 className="pf-section-title">{t("Savings")}</h2>
        <SavingsChart transactions={data.transactions} now={now} monthlyIncome={projectedNetIncome(data, month)} currency={currency} forecast={yearForecast(data, now)} />
      </section>

      <section>
        <h2 className="pf-section-title">{t("Budgets")} — {monthYear(month)}</h2>
        <div className="pf-card" ref={budgetsRef}>
          <BudgetScaleSwitch />
          {byCategory.length === 0 && <div className="pf-row" style={{ color: "var(--pf-ink-2)" }}>{t("No spending yet this month.")}</div>}
          {(largestFirst
            ? [...byCategory].sort((a, b) => (b.budget ?? 0) - (a.budget ?? 0))
            : [...byCategory].sort((a, b) => a.category.sort_order - b.category.sort_order)
          ).map((e) => (
            <button key={e.category.id} data-flip-key={e.category.id} className="pf-row pf-tap" onClick={(ev) => openCategory(e.category.id, ev.currentTarget)} style={{ display: "grid", gridTemplateColumns: "auto 1fr", alignItems: "center", gap: "6px 12px", width: "100%" }}>
              <CategoryIcon icon={e.category.icon} colorHex={e.category.color_hex} size={30} />
              <div style={{ display: "grid", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.92rem" }}>
                  <span>{e.category.name}</span>
                  {e.budget !== null && <span className="pf-rounded" style={{ fontSize: "0.78rem", color: "var(--pf-ink-3)" }}>{e.asFixed ? `${t("Fixed")} · ${money(e.budget, currency)}` : t("{amount} budget", { amount: money(e.budget, currency) })}</span>}
                </div>
                {e.budget !== null ? (
                  <BudgetBar spent={e.spent} budget={e.budget} color={`#${e.category.color_hex}`} currency={currency} monthFraction={monthProgress(now)} fixedMonthStart={e.category.is_fixed_expense || e.asFixed ? month : undefined} scaleMax={compareBudgets ? maxBudget : undefined} parts={budgetParts(e.category.id, e.spent)} />
                ) : (
                  <span className="pf-rounded" style={{ fontSize: "0.8rem", color: "var(--pf-ink-2)" }}>{t("{amount} spent · no budget", { amount: money(e.spent, currency) })}</span>
                )}
              </div>
            </button>
          ))}
        </div>
      </section>

      <KeyFiguresStrip />
      </div>
      )}
    </div>
  );
}

/** Live date and clock: re-renders each second, and the colon blinks in step with
 *  the real second (its animation is offset by the current millisecond). */
function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    // Start on the next whole second so the minute flips exactly on time.
    let interval: ReturnType<typeof setInterval>;
    const align = setTimeout(() => {
      setNow(new Date());
      interval = setInterval(() => setNow(new Date()), 1000);
    }, 1000 - (Date.now() % 1000));
    return () => {
      clearTimeout(align);
      clearInterval(interval);
    };
  }, []);
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  // Date first, then time — e.g. "Thu 15 Oct 2026 · 20:14".
  const date = now.toLocaleDateString(intlLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric" }).replace(",", "");
  return (
    <time className="pf-rounded pf-clock" dateTime={now.toISOString()} aria-label={`${date}, ${hh}:${mm}`}>
      {date}
      <span style={{ margin: "0 0.45em", opacity: 0.5 }}>·</span>
      {hh}
      <span className="pf-clock-colon" style={{ animationDelay: `-${now.getMilliseconds()}ms` }} aria-hidden>
        :
      </span>
      {mm}
    </time>
  );
}
