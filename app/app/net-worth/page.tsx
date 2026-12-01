"use client";

import InfoTip from "@/components/finance/InfoTip";

import { intlLocale, t } from "@/lib/i18n";
import Segmented from "@/components/finance/Segmented";
import { useMemo, useState } from "react";
import { useFinance } from "@/components/finance/FinanceProvider";
import type { Mode } from "@/components/finance/LiveTiles";
import NetWorthTile from "@/components/finance/NetWorthTile";
import PaydayTile from "@/components/finance/PaydayTile";
import NetWorthWaterfall from "@/components/finance/NetWorthWaterfall";
import AssetMixChart from "@/components/finance/AssetMixChart";
import Stat from "@/components/finance/Stat";
import YearsCompare from "@/components/finance/YearsCompare";
import { historyBack, yearTotals } from "@/lib/finance/compare";
import { accountFlows, live, netWorthFigures, num, pendingIncome, yearForecast } from "@/lib/finance/calc";
import { money, monthYear, monthName } from "@/lib/finance/format";
import { useNow } from "@/lib/motion";

// Net worth — the Income and Expenses pages' sibling: the live net worth
// tile (Month / Year, zoom, forecast, scrub), the period's figures, a
// waterfall of how it moved, the asset mix over time, where it sits (accounts and investments) and,
// in Year view, each month's closing value.

const ASSET_COLORS: Record<string, string> = { crypto: "#F7931A", stock: "#0A84FF", metal: "#D4AF37" };
const ACCOUNT_COLORS = ["#40c8e0", "#30d158", "#5e5ce6", "#64d2ff", "#bf5af2", "#ff9f0a"];

export default function NetWorthPage() {
  const { data, now, saveAccount } = useFinance();
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null);
  const [lit, setLit] = useState<string | null>(null);
  const currency = data.profile.currency_code;
  const [view, setView] = useState<Mode | "years">("month");
  const mode: Mode = view === "years" ? "year" : view;
  // Years: income, spending and what was saved per calendar year (imported
  // year totals where there are no transactions); this year as expected.
  const years = useMemo(() => {
    const rows = yearTotals(data, now, yearForecast(data, now), { back: historyBack(data, now, 0), sample: false });
    return rows
      .filter((y) => y.income || y.spent || y.incomeAhead || y.spentAhead)
      .map((y) => {
        const income = y.income + y.incomeAhead, spent = y.spent + y.spentAhead, saved = income - spent;
        const live = y.year === now.getFullYear();
        return {
          year: y.year,
          values: [income, spent, saved, income > 0 ? saved / income : 0],
          live,
          note: live ? t("expected for the whole year, {amount} saved so far", { amount: money(y.income - y.spent, currency) }) : y.incomeMissing ? t("no income data") : y.yearly ? t("year total") : undefined,
        };
      });
  }, [data, now, currency]);
  const nw = netWorthFigures(data, now);
  const tick = useNow(1000);
  const nowValue = nw.base + nw.liveChange(tick);
  // Ahead: the forecast (no market) on top of where it stands now.
  const ahead = nowValue - nw.workChange(tick);
  const monthEnd = ahead + (nw.forecast[0]?.change ?? 0);
  const yearEnd = ahead + nw.forecast.reduce((t, f) => t + f.change, 0);
  const savedThisYear = nw.workDone.reduce((t, v) => t + v, 0) + nw.workChange(tick);
  // A percentage only means something on a solid positive starting point.
  const pct = (from: number, to: number, since: string) =>
    from > 0 && from >= Math.abs(to) * 0.1 ? `${to >= from ? "+" : ""}${(((to - from) / from) * 100).toLocaleString(intlLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% ${since}` : since[0].toUpperCase() + since.slice(1);

  // Where it sits: each account (its starting value) plus what's been saved
  // this year, and the investments per kind (stocks together, crypto, metals)
  // at their real value — the latest live price, else what was paid.
  const realOf = (h: (typeof data.holdings)[number]) => {
    const pts = data.market?.[h.id];
    if (pts?.length) return { value: pts[pts.length - 1][1], real: true };
    return h.cost_basis && (h.cost_basis_currency ?? currency) === currency ? { value: num(h.cost_basis), real: false } : null;
  };
  const kinds = new Map<string, { value: number; count: number; real: boolean }>();
  for (const h of live(data.holdings)) {
    const v = realOf(h);
    if (!v) continue;
    const k = kinds.get(h.asset_type) ?? { value: 0, count: 0, real: false };
    k.value += v.value;
    k.count++;
    k.real ||= v.real;
    kinds.set(h.asset_type, k);
  }
  const KIND_NAME: Record<string, string> = { stock: "Stocks", crypto: "Crypto", metal: "Metals" };
  // Accounts: their 1 January balance plus what was booked on them this
  // year; what wasn't booked on an account stays under "Saved this year".
  const flows = accountFlows(data, new Date(tick));
  const tagged = [...flows.values()].reduce((a, b) => a + b, 0);
  // Ready cash (Bart, 25 Nov): what's at hand today — every account
  // (current, savings, cash, card), not investments.
  const readyAccounts = live(data.accounts).filter((a) => a.type !== "investment");
  const readyCash = readyAccounts.reduce((sum, a) => sum + num(a.balance) + (flows.get(a.id) ?? 0), 0);
  const pendingTotal = pendingIncome(data, new Date(tick), false).reduce((a, x) => a + num(x.amount), 0);
  const parts = [
    { id: "saved", name: t("Saved this year"), kind: t("Cash flow"), value: nowValue - nw.accountsTotal - nw.holdingsTotal - tagged - pendingTotal, color: "#30d158" },
    ...(pendingTotal > 0.005 ? [{ id: "pending", name: t("Amounts to receive"), kind: t("Not on an account yet"), value: pendingTotal, color: "#66d4cf" }] : []),
    ...live(data.accounts)
      .filter((a) => num(a.balance) !== 0 || flows.has(a.id))
      .map((a, i) => ({ id: a.id, name: a.name || t("Account"), kind: t("Account"), value: num(a.balance) + (flows.get(a.id) ?? 0), color: ACCOUNT_COLORS[i % ACCOUNT_COLORS.length], account: a })),
    ...[...kinds].map(([kind, k]) => ({
      id: `kind-${kind}`,
      name: t(KIND_NAME[kind] ?? kind),
      kind: `${k.count === 1 ? t("1 holding") : t("{n} holdings", { n: k.count })} · ${k.real ? t("Market value") : t("At cost")}`,
      value: k.value,
      color: ASSET_COLORS[kind] ?? "#8e8e93",
    })),
  ].sort((a, b) => b.value - a.value);
  const partsTotal = parts.reduce((t, p) => t + Math.max(p.value, 0), 0);
  // The bar's pieces with the middle of each (0–1), for the tooltip.
  let acc = 0;
  const pieces = parts
    .filter((p) => p.value > 0)
    .map((p) => {
      const center = partsTotal ? (acc + p.value / 2) / partsTotal : 0;
      acc += p.value;
      return { ...p, center };
    });
  const litPiece = pieces.find((p) => p.id === lit);

  // Closing value of each month this year (finished months as entered).
  const closes = nw.finished.reduce<{ month: Date; change: number; close: number }[]>((acc, change, m) => {
    const prev = acc.length ? acc[acc.length - 1].close : nw.startOfYear;
    return [...acc, { month: new Date(now.getFullYear(), m, 1), change, close: prev + change }];
  }, []);

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ fontSize: "2rem", fontWeight: 700 }}>{t("Liquidity")} <InfoTip id="liquidity" /></h1>
        <Segmented label={t("Period")} value={view} onChange={setView} options={[{ value: "month", label: t("Month") }, { value: "year", label: t("Year") }, { value: "years", label: t("Years") }]} />
      </header>

      {view === "years" ? (
        <YearsCompare
          years={years}
          metrics={[
            { label: t("Income"), color: "#30d158", better: "up" },
            { label: t("Spent"), color: "#ff453a", better: "down" },
            { label: t("Saved"), color: "#40c8e0", better: "up" },
            { label: t("Savings rate"), color: "#bf5af2", better: "up", pct: true },
          ]}
          bars={[0, 1]}
          line={2}
          currency={currency}
          empty={t("No years with income or spending yet.")}
        />
      ) : (<>
      <NetWorthTile data={data} currency={currency} mode={mode} />

      <div key={mode} className="pf-readout" style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
        <Stat label={t("Liquidity now")} value={money(nowValue, currency)} color="#40c8e0" hint={t("Saved this year {v1}", { v1: money(savedThisYear, currency, { signed: true }) })} />
        <Stat
          label={t("Ready cash")}
          value={money(readyCash, currency)}
          color="#64d2ff"
          hint={readyAccounts.length ? t("All accounts today · {pct}% of your liquidity", { pct: nowValue > 0 ? Math.round((readyCash / nowValue) * 100) : 0 }) : t("No account yet")}
        />
        {mode === "month" ? (
          <>
            <Stat
              label={t("Change this month")}
              value={money(nowValue - nw.base, currency, { signed: true })}
              color={nowValue >= nw.base ? "var(--pf-green)" : "var(--pf-red)"}
              hint={pct(nw.base, nowValue, t("since the 1st"))}
            />
            <Stat label={t("Expected at month end")} value={money(monthEnd, currency)} hint={t("Forecast to the end of {v1}", { v1: monthName(now) })} />
            <Stat label={t("Start of month")} value={money(nw.base, currency)} />
          </>
        ) : (
          <>
            <Stat
              label={t("Change this year")}
              value={money(nowValue - nw.startOfYear, currency, { signed: true })}
              color={nowValue >= nw.startOfYear ? "var(--pf-green)" : "var(--pf-red)"}
              hint={pct(nw.startOfYear, nowValue, t("since 1 January"))}
            />
            <Stat label={t("Expected at year end")} value={money(yearEnd, currency)} hint={t("Forecast to December")} />
            <Stat label={t("Start of year")} value={money(nw.startOfYear, currency)} />
          </>
        )}
      </div>

      {/* Will the everyday accounts make it to payday? (moved here from the dashboard) */}
      {mode === "month" && <PaydayTile data={data} now={now} currency={currency} />}

      <NetWorthWaterfall data={data} now={now} currency={currency} mode={mode} />

      <section>
        <h2 className="pf-section-title">{t("Asset mix over time")}</h2>
        <AssetMixChart data={data} now={now} currency={currency} />
      </section>

      <section>
        <h2 className="pf-section-title">{t("Where it sits")}</h2>
        <div className="pf-card" style={{ padding: 16, display: "grid", gap: 14 }}>
          {/* Pointing at a piece names it (a tooltip above it) and lights
              its row below; pointing at a row lights its piece. */}
          <div className="pf-nw-splitwrap" onMouseLeave={() => setLit(null)}>
            <div className="pf-nw-split" data-lit={lit !== null}>
              {pieces.map((p, i) => (
                <span key={p.id} data-on={lit === p.id} onMouseEnter={() => setLit(p.id)} style={{ flex: p.value, background: p.color, animationDelay: `${i * 60}ms` }} />
              ))}
            </div>
            {litPiece && (
              <div key={litPiece.id} className="pf-nw-tip" style={{ left: `${Math.min(Math.max(litPiece.center * 100, 10), 90)}%` }}>
                <i style={{ background: litPiece.color }} />
                <b>{litPiece.name}</b>
                <span className="pf-rounded">{money(litPiece.value, currency)}</span>
                <span className="pf-rounded" style={{ color: "var(--pf-ink-3)" }}>{partsTotal ? Math.round((litPiece.value / partsTotal) * 100) : 0}%</span>
              </div>
            )}
          </div>
          <div style={{ display: "grid", gap: 2 }}>
            {parts.map((p) => {
              const acct = "account" in p ? p.account : null;
              const isEditing = acct && editing?.id === acct.id;
              const save = () => {
                if (!acct || !editing) return;
                const v = Number(editing.text.replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
                setEditing(null);
                // The typed amount is today's balance: store its 1 January value.
                if (Number.isFinite(v)) saveAccount({ id: acct.id, name: acct.name, type: acct.type, balance: v - (flows.get(acct.id) ?? 0) }).catch((e: Error) => alert(e.message));
              };
              return (
              <div key={p.id} className={`pf-row${acct ? " pf-nw-acct" : ""}`} data-lit={lit === p.id} style={{ padding: "8px 2px" }}
                onMouseEnter={() => setLit(p.id)}
                onMouseLeave={() => setLit(null)}
                onClick={acct && !isEditing ? () => setEditing({ id: acct.id, text: p.value.toFixed(2).replace(".", ",") }) : undefined}
                role={acct ? "button" : undefined} tabIndex={acct ? 0 : undefined}
                onKeyDown={acct && !isEditing ? (e) => { if (e.key === "Enter") setEditing({ id: acct.id, text: p.value.toFixed(2).replace(".", ",") }); } : undefined}>
                <span className="pf-cbar-swatch" style={{ background: p.color }} />
                <span style={{ flex: 1 }}>
                  {p.name} <span style={{ color: "var(--pf-ink-3)", fontSize: "0.75rem" }}>· {p.kind}</span>
                </span>
                {isEditing ? (
                  <input
                    className="pf-input pf-nw-acct-input"
                    autoFocus
                    inputMode="decimal"
                    aria-label={t("Balance today")}
                    value={editing!.text}
                    onChange={(e) => setEditing({ id: acct!.id, text: e.target.value })}
                    onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") setEditing(null); }}
                    onBlur={save}
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <span className="pf-rounded" style={{ fontWeight: 600 }}>{money(p.value, currency)}</span>
                )}
                <span className="pf-rounded" style={{ width: 44, textAlign: "right", color: "var(--pf-ink-3)", fontSize: "0.8rem" }}>
                  {partsTotal ? Math.round((Math.max(p.value, 0) / partsTotal) * 100) : 0}%
                </span>
              </div>
              );
            })}
            {parts.length === 0 && <div style={{ color: "var(--pf-ink-2)" }}>{t("Add an account balance or an investment to see where your money sits.")}</div>}
          </div>
          <div style={{ fontSize: "0.7rem", color: "var(--pf-ink-3)" }}>
            {t("Click an account to set its balance today. Accounts include what's booked on them this year; the rest of this year's income minus spending is under Saved this year. Investments at their live market value.")}
          </div>
        </div>
      </section>

      {view === "year" && (
        <section key="by-month" className="pf-readout">
          <h2 className="pf-section-title">{t("By month")}</h2>
          <div className="pf-card">
            {[...closes].reverse().map((c) => (
              <div key={c.month.toISOString()} className="pf-row">
                <span style={{ flex: 1 }}>{monthYear(c.month)}</span>
                <span className="pf-rounded" style={{ fontSize: "0.85rem", color: c.change >= 0 ? "var(--pf-green)" : "var(--pf-red)", width: 110, textAlign: "right" }}>
                  {money(c.change, currency, { signed: true })}
                </span>
                <span className="pf-rounded" style={{ fontWeight: 600, width: 120, textAlign: "right" }}>{money(c.close, currency)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
      </>)}
    </div>
  );
}
