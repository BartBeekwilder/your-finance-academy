"use client";

import { monthName, shortMonth } from "@/lib/finance/format";
import { intlLocale, t } from "@/lib/i18n";
import { useMemo, useState } from "react";
import { BalanceBars, BalanceTable, balanceColors } from "@/components/finance/BalanceSheet";
import { type Series } from "@/components/finance/AssetMixChart";
import { MixChart } from "@/components/finance/PortfolioMix";
import Segmented from "@/components/finance/Segmented";
import { useFinance } from "@/components/finance/FinanceProvider";
import EquityHero from "@/components/finance/EquityHero";
import EquityWaterfall from "@/components/finance/EquityWaterfall";
import SortableTiles from "@/components/finance/SortableTiles";
import StepSlider from "@/components/finance/StepSlider";
import YearsCompare from "@/components/finance/YearsCompare";
import { balanceSheet, balanceYears, netWorthFigures, num } from "@/lib/finance/calc";
import { openTransactionEditor } from "@/lib/finance/editTransaction";

// Balance sheet — the finances as a company's books: what you own (your own
// posts like a home, plus accounts, investments, prepaid costs and income
// still to receive, which are calculated) against what you owe (mortgage,
// loans) and the difference, equity — the headline, with its line over the
// year; the line's dots, or the slider under the bars, pick the month: the current
// month shows today's stand, earlier months their month-end stand. Your own
// posts are edited in place; editing an earlier month changes only that
// month, editing this month also sets the current value. A month with no
// stand of its own carries the latest earlier one forward.

export default function BalancePage() {
  const { data, now, setBalanceValue, renameBalanceItem, deleteBalanceItem, addBalanceItem, saveAccount, removeAccount, updateTransaction } = useFinance();
  const currency = data.profile.currency_code;
  const [sel, setSel] = useState(now.getMonth());
  const [view, setView] = useState<"months" | "years">("months");
  const month = new Date(now.getFullYear(), sel, 1);
  const sheet = balanceSheet(data, now, month, view === "years" ? "year" : "month");
  const prev = balanceSheet(data, now, new Date(now.getFullYear(), sel - 1, 1));
  const name = monthName(month);
  const label = sheet.isCurrent ? t("today") : t("end of {month}", { month: name });
  const [error, setError] = useState<string | null>(null);
  // Equity at the end of each month so far (today for this month).
  // Memoised: each sheet walks every transaction, and the slider re-renders often.
  const points = useMemo(
    () =>
      Array.from({ length: now.getMonth() + 1 }, (_, i) => {
        const d = new Date(now.getFullYear(), i, 1);
        const n = monthName(d);
        return { label: shortMonth(d), name: n, full: i === now.getMonth() ? t("Today") : t("End of {n}", { n }), value: balanceSheet(data, now, d).equity };
      }).concat(
        // Forecast to December: each later month-end's sheet (posts carried
        // forward, mortgages on their schedule) plus the cash the forecast
        // expects to be added from this month up to that month.
        (() => {
          const fc = netWorthFigures(data, now).forecast;
          const out: { label: string; name: string; full: string; value: number; forecast: boolean }[] = [];
          for (let m = now.getMonth() + 1; m < 12; m++) {
            const d = new Date(now.getFullYear(), m, 1);
            const n = monthName(d);
            const added = fc.filter((f) => f.month <= m).reduce((a, f) => a + f.change, 0);
            out.push({ label: shortMonth(d), name: n, full: t("End of {n} · forecast", { n }), value: balanceSheet(data, now, d).equity + added, forecast: true });
          }
          return out;
        })(),
      ),
    [data, now],
  );
  // Equity per year for the waterfall's Per year: imported year-end stands,
  // then today.
  const equityYears = useMemo(() => {
    const past = (data.yearSnapshots ?? [])
      .filter((y) => y.year < now.getFullYear())
      .sort((a, b) => a.year - b.year)
      .map((y) => ({ year: y.year, equity: Number(y.assets) - Number(y.liabilities) }));
    return past.length ? [...past, { year: now.getFullYear(), equity: balanceSheet(data, now, new Date(now.getFullYear(), now.getMonth(), 1)).equity, live: true }] : [];
  }, [data, now]);
  // Years: each year-end stand (imported snapshots; last year from the books
  // when it has none) and today's for this year.
  const years = useMemo(() => {
    const y0 = now.getFullYear();
    const byYear = new Map<number, { assets: number; debt: number }>();
    for (const y of data.yearSnapshots ?? []) if (y.year < y0) byYear.set(y.year, { assets: Number(y.assets), debt: Number(y.liabilities) });
    if (!byYear.has(y0 - 1)) {
      const s = balanceSheet(data, now, new Date(y0 - 1, 11, 1));
      if (s.totalAssets || s.totalDebt) byYear.set(y0 - 1, { assets: s.totalAssets, debt: s.totalDebt });
    }
    const today = balanceSheet(data, now, new Date(y0, now.getMonth(), 1));
    byYear.set(y0, { assets: today.totalAssets, debt: today.totalDebt });
    return [...byYear.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([year, v]) => ({ year, values: [v.assets, v.debt, v.assets - v.debt], live: year === y0, note: year === y0 ? t("today's stand") : t("on 31 December") }));
  }, [data, now]);
  const yearStart = useMemo(() => balanceSheet(data, now, new Date(now.getFullYear() - 1, 11, 1)).equity, [data, now]);
  // 2D view: each post through the year, one side at a time. Clicking a
  // segment in the bars picks it (and switches to its side).
  const [side, setSide] = useState<"assets" | "funding">("assets");
  const [picked, setPicked] = useState<string | null>(null);
  const colors = balanceColors(sheet);
  const mix = useMemo(() => {
    const map = new Map<string, Series>();
    const months = now.getMonth() + 1;
    for (let m = 0; m < months; m++) {
      const sh = balanceSheet(data, now, new Date(now.getFullYear(), m, 1));
      const lines = side === "assets" ? sh.assets : [...sh.liabilities, { id: "equity", name: t("Equity"), value: sh.equity }];
      for (const l of lines) {
        if (!map.has(l.id)) map.set(l.id, { id: l.id, name: l.name, color: "", values: new Array(months).fill(0) });
        map.get(l.id)!.values[m] = Math.max(l.value, 0);
      }
    }
    const list = [...map.values()].filter((s) => s.values.some((v) => v > 0.005));
    // Equity at the bottom of its side; the rest largest first.
    list.sort((a, b) => (a.id === "equity" ? -1 : b.id === "equity" ? 1 : b.values[months - 1] - a.values[months - 1]));
    return list;
  }, [data, now, side]);
  const spare = ["#8e8e93", "#66d4cf", "#ffd60a", "#ff9f0a", "#bf5af2", "#64d2ff"];
  const mixSeries = mix.map((s, i) => ({ ...s, color: colors.get(s.id) ?? spare[i % spare.length] }));
  // Balance over time › Years: each year-end, post by post as far as it can
  // be worked out (calc balanceYears), the rest of the imported totals as
  // "Other".
  const [overYears, setOverYears] = useState(false);
  const yearsModel = useMemo(() => balanceYears(data, now), [data, now]);
  const yearSeries = (side === "assets" ? yearsModel.assets : yearsModel.funding).map((s, i) => ({
    ...s,
    color: colors.get(s.id) ?? (s.id === "other-assets" || s.id === "other-debts" ? "#8e8e93" : spare[(i + 1) % spare.length]),
  }));
  const canYears = yearsModel.years.length > 1;
  const showYears = overYears && canYears;
  const pick = (id: string, s: "assets" | "funding") => {
    setSide(s);
    setPicked((p) => (p === id ? null : id));
  };
  // Equity today moves like the Balance tile: income earned minus fixed costs
  // used up as the month passes (prepaid shrinks, receivable grows).
  const nwFig = useMemo(() => netWorthFigures(data, now), [data, now]);
  const liveDelta = (at: number) => nwFig.liveChange(at) - nwFig.liveChange(now.getTime());
  const run = (p: Promise<void>) => p.then(() => setError(null)).catch((e: Error) => setError(e.message));

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ fontSize: "2rem", fontWeight: 700 }}>{t("Balance sheet")}</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          {view === "months" && (
            <span style={{ fontSize: "0.8rem", color: "var(--pf-ink-2)" }}>
              {name} {now.getFullYear()} · {sheet.isCurrent ? t("current stand") : t("month-end stand")}
            </span>
          )}
          <Segmented label={t("Period")} value={view} onChange={setView} options={[{ value: "months", label: t("Months") }, { value: "years", label: t("Years") }]} />
        </div>
      </header>

      {view === "years" ? (
        <YearsCompare
          years={years}
          metrics={[
            { label: t("Assets"), color: "#30d158", better: "up" },
            { label: t("Debts"), color: "#ff9f0a", better: "down" },
            { label: t("Equity"), color: "#40c8e0", better: "up" },
          ]}
          bars={[0, 1]}
          line={2}
          currency={currency}
          empty={t("No year-end stands yet.")}
        />
      ) : (
      <SortableTiles
        storageKey="pf-balance-tiles"
        tiles={[
          { id: "equity", label: t("Equity"), node: <EquityHero points={points} sel={sel} onSelect={setSel} totalAssets={sheet.totalAssets} label={label} currency={currency} current={now.getMonth()} liveDelta={liveDelta} /> },
          {
            id: "bars",
            label: t("Balance bars"),
            node: (
              <section className="pf-card" style={{ padding: 18, display: "grid", gap: 16 }}>
                {/* No key per month: the segments stay and glide to the
                    new month's widths instead of being rebuilt. */}
                <BalanceBars sheet={sheet} prev={prev} currency={currency} header={false} legend={false} picked={picked} onPick={pick} />
                <StepSlider
                  label={t("Month")}
                  animKey="balance-months"
                  value={sel}
                  steps={Array.from({ length: 12 }, (_, i) => {
                    const d = new Date(now.getFullYear(), i, 1);
                    const n = monthName(d);
                    return { label: shortMonth(d), short: n[0], full: `${n} ${now.getFullYear()}`, disabled: i > now.getMonth() };
                  })}
                  onChange={setSel}
                />
              </section>
            ),
          },
          {
            id: "table",
            label: t("Balance table"),
            node: (
              <section className="pf-card" style={{ padding: "18px 34px 18px 18px" }}>
                <BalanceTable
                  key={sel}
                  sheet={sheet}
                  prev={prev}
                  currency={currency}
                  since={monthName(new Date(now.getFullYear(), sel - 1, 1))}
                  edit={{
                    onValue: (id, v) => run(setBalanceValue(id, month, v)),
                    onRename: (id, n) => run(renameBalanceItem(id, n)),
                    onDelete: (id) => {
                      const line = [...sheet.assets, ...sheet.liabilities].find((l) => l.id === id);
                      if (confirm(t("Remove “{v1}” from the balance sheet, including its history?", { v1: line?.name ?? "" }))) run(deleteBalanceItem(id));
                    },
                    onAdd: (side) => run(addBalanceItem({ name: t("New post"), side, value: 0 })),
                    onAccount: (id, opening) => {
                      const a = data.accounts.find((x) => x.id === id);
                      if (a) run(saveAccount({ id, name: a.name, type: a.type, balance: opening }).then(() => undefined));
                    },
                    accounts: data.accounts.filter((a) => !a.deleted_at),
                    onEditAccount: (id, a) => {
                      const acc = data.accounts.find((x) => x.id === id);
                      if (acc) run(saveAccount({ id, name: a.name, type: a.type, balance: num(acc.balance) }).then(() => undefined));
                    },
                    onRemoveAccount: (id) => run(removeAccount(id)),
                    accountBookings: data.transactions.reduce<Record<string, number>>((m, x) => { if (x.account_id && !x.deleted_at) m[x.account_id] = (m[x.account_id] ?? 0) + 1; return m; }, {}),
                    // Nothing booked on a new account yet: its balance today is its start.
                    onAddAccount: (a) => run(saveAccount(a).then(() => undefined)),
                    // Income still to receive came in: on that account (dated
                    // today if it was entered for later).
                    onReceive: (id, accountId) => {
                      const tx = data.transactions.find((x) => x.id === id);
                      if (!tx) return;
                      const { id: _id, updated_at: _u, deleted_at: _d, ...rest } = tx;
                      void _id; void _u; void _d;
                      const later = new Date(tx.date) > now;
                      run(updateTransaction(id, { ...rest, account_id: accountId, ...(later ? { date: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12).toISOString() } : {}) }));
                    },
                    onAdvance: (id, action, origin) => {
                      const a = data.advances?.find((x) => x.id === id);
                      if (!a) return;
                      if (action === "open") return openTransactionEditor(a, origin);
                      // Paid back today (on the same account): off Amounts to receive.
                      // The start of the day, so the sheet's "now" is already past it.
                      const { id: _id, updated_at: _u, deleted_at: _d, ...rest } = a;
                      void _id; void _u; void _d;
                      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                      run(updateTransaction(id, { ...rest, repaid_at: (today < new Date(a.date) ? new Date(a.date) : today).toISOString() }));
                    },
                  }}
                />
                {error && <p style={{ color: "var(--pf-red)", fontSize: "0.8rem", marginTop: 10 }}>{error}</p>}
              </section>
            ),
          },
          {
            id: "waterfall",
            label: t("Equity waterfall"),
            node: (
              <EquityWaterfall
                years={equityYears}
                sheet={sheet}
                prev={prev}
                months={{ start: yearStart, points }}
                sel={sel}
                currency={currency}
              />
            ),
          },
          {
            id: "over-time",
            label: t("Balance over time"),
            node: (
              <section style={{ display: "grid", gap: 8 }}>
                <h2 className="pf-section-title">{t("Balance over time")}</h2>
                <MixChart
                  key={`${side}-${showYears}`}
                  title=""
                  right={
                    <span style={{ display: "inline-flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                      {canYears && (
                        <Segmented
                          size="sm"
                          label={t("Period")}
                          value={showYears ? "years" : "months"}
                          onChange={(v) => { setOverYears(v === "years"); setPicked(null); }}
                          options={[{ value: "months", label: t("Months") }, { value: "years", label: t("Years") }]}
                        />
                      )}
                      <Segmented
                        size="sm"
                        label={t("Side")}
                        value={side}
                        onChange={(v) => { setSide(v); setPicked(null); }}
                        options={[{ value: "assets", label: t("Assets") }, { value: "funding", label: t("Debt + equity") }]}
                      />
                    </span>
                  }
                  times={showYears ? yearsModel.years.map((_, i) => i) : mixSeries[0]?.values.map((_, m) => m) ?? []}
                  lines={showYears ? yearSeries : mixSeries}
                  currency={currency}
                  labelAt={(m) =>
                    showYears
                      ? yearsModel.years[m] === now.getFullYear() ? t("Today") : t("31 December {year}", { year: yearsModel.years[m] })
                      : m === now.getMonth() ? t("Today") : t("End of {n}", { n: monthName(new Date(now.getFullYear(), m, 1)) })
                  }
                  nowLabel={t("Today")}
                  xTicks={showYears ? yearsModel.years.map((y, i) => ({ t: i, label: String(y) })) : (mixSeries[0]?.values ?? []).map((_, m) => ({ t: m, label: shortMonth(new Date(now.getFullYear(), m, 1)) }))}
                  storageKey={`pf-balance-mix-hidden-${showYears ? "years-" : ""}${side}`}
                  lit={picked}
                  onPick={(id) => setPicked((p) => (p === id ? null : id))}
                  note={showYears ? t("Years: homes between purchase and today's value (estimate), mortgages on their schedule, investments at market value or cost; the rest of each year's imported total is under Other.") : t("Click a bar above or a band here to follow one post through the year.")}
                />
              </section>
            ),
          },
        ]}
      />
      )}

      <p style={{ fontSize: "0.75rem", color: "var(--pf-ink-3)", lineHeight: 1.5, maxWidth: 720 }}>
        {t("Posts marked auto follow from your accounts, transactions and holdings. Accounts: balances on 1 January plus what each month added. Investments: at market value. In the current month, Prepaid is the part of this month's fixed costs that covers the days ahead, and Receivable the income earned so far that hasn't come in yet. Your own posts: this month's value is the current stand; earlier months keep their own month-end value.")}
      </p>
    </div>
  );
}
