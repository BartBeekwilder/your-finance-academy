"use client";

import { useMemo, useState } from "react";
import { money } from "@/lib/finance/format";
import { paydayOutlook } from "@/lib/finance/payday";
import type { FinanceData } from "@/lib/finance/types";
import { intlLocale, t } from "@/lib/i18n";

// Dashboard: "Haal ik het tot payday?" (Bart, 30 Nov). The money on your
// everyday accounts day by day until the next salary — fixed costs and known
// extras on their day, the usual spending spread over the days — with what
// you can spend a day until then and the lowest point on the way.

const W = 640, H = 120, PAD = 6;

export default function PaydayOutlook({ data, now, currency }: { data: FinanceData; now: Date; currency: string }) {
  const o = useMemo(() => paydayOutlook(data, now), [data, now]);
  const [open, setOpen] = useState(false);
  if (!o || o.days.length < 1) return null;
  const day = (d: Date) => d.toLocaleDateString(intlLocale(), { weekday: "short", day: "numeric", month: "short" });
  const values = [o.start, ...o.days.map((x) => x.balance)];
  // The line's own range (with some air), so a small dip shows; zero joins in
  // once the line comes near it.
  const min = Math.min(...values), max = Math.max(...values);
  const air = Math.max((max - min) * 0.25, Math.abs(max) * 0.02, 1);
  const lo = min - air < air * 2 ? Math.min(0, min - air) : min - air, hi = max + air;
  const x = (i: number) => PAD + (i / Math.max(values.length - 1, 1)) * (W - 2 * PAD);
  const y = (v: number) => PAD + (1 - (v - lo) / (hi - lo || 1)) * (H - 2 * PAD);
  const path = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const lowIndex = o.days.indexOf(o.low) + 1;
  // Ample: the lowest point stays above a week of usual spending; tight:
  // above zero; short: below zero somewhere before payday.
  const tone = o.below ? "short" : o.low.balance < o.usualPerDay * 7 ? "tight" : "ample";
  const color = tone === "short" ? "var(--pf-red)" : tone === "tight" ? "var(--pf-orange)" : "var(--pf-green)";
  const coming = o.events.filter((e) => e.amount < 0);
  const daysLeft = o.daysToGo - 1;
  return (
    <section className="pf-card pf-payday" data-tone={tone} aria-label={t("Will I make it to payday?")}>
      <div className="pf-payday-head">
        <div style={{ display: "grid", gap: 4, minWidth: 0 }}>
          <span className="pf-payday-kicker">{t("Will I make it to payday?")}</span>
          <span className="pf-payday-when">
            {o.late
              ? t("Your salary isn't in yet — expected today")
              : daysLeft <= 0 ? t("Payday is today") : t("Payday {date} · {n} days to go", { date: day(o.payday), n: daysLeft })}
          </span>
        </div>
        <div className="pf-payday-free">
          <b className="pf-rounded" style={{ color: o.freePerDay < 0 ? "var(--pf-red)" : undefined }}>{money(o.freePerDay, currency)}</b>
          <span>{t("a day to spend until then")}</span>
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="pf-payday-chart" role="img" aria-label={t("Everyday accounts until payday, lowest {amount} on {date}", { amount: money(o.low.balance, currency), date: day(o.low.date) })}>
        {lo < 0 && <line x1={0} x2={W} y1={y(0)} y2={y(0)} stroke="var(--pf-red)" strokeOpacity={0.5} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
        <path d={`${path} L${x(values.length - 1)},${H} L${x(0)},${H} Z`} fill={color} fillOpacity={0.12} />
        <path d={path} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {o.days.map((d, i) => (d.events.some((e) => e.amount < 0) ? <circle key={i} cx={x(i + 1)} cy={y(d.balance)} r={2.5} fill="var(--pf-ink-2)" /> : null))}
        <circle cx={x(lowIndex)} cy={y(o.low.balance)} r={4} fill={color} />
      </svg>

      <div className="pf-payday-facts">
        <span>{t("Now")} <b className="pf-rounded">{money(o.start, currency)}</b></span>
        <span>{t("Lowest")} <b className="pf-rounded" style={{ color }}>{money(o.low.balance, currency)}</b> · {day(o.low.date)}</span>
        <span>{t("Before the salary")} <b className="pf-rounded">{money(o.endBalance, currency)}</b></span>
        {o.salary > 0 && <span>{t("After the salary")} <b className="pf-rounded">{money(o.afterSalary, currency)}</b></span>}
      </div>
      {o.below && <p className="pf-payday-warn">{t("At your usual spending your everyday accounts go below zero on {date}.", { date: day(o.below.date) })}</p>}

      {coming.length > 0 && (
        <>
          <button type="button" className="pf-link pf-payday-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? t("Hide what's coming") : t("{n} payments still to come · {amount}", { n: coming.length, amount: money(-coming.reduce((s, e) => s + e.amount, 0), currency) })}
          </button>
          {open && (
            <ul className="pf-payday-list">
              {o.events.map((e, i) => (
                <li key={i}>
                  <span>{day(e.date)}</span>
                  <span className="pf-payday-name">{e.name || t("Fixed costs")}{e.kind === "extra" ? ` · ${t("known extra")}` : ""}</span>
                  <b className="pf-rounded" style={{ color: e.amount < 0 ? undefined : "var(--pf-green)" }}>{money(e.amount, currency)}</b>
                </li>
              ))}
              <li className="pf-payday-usual">
                <span />
                <span className="pf-payday-name">{t("Usual spending, {amount} a day", { amount: money(o.usualPerDay, currency) })}</span>
                <b className="pf-rounded">{money(-o.variable, currency)}</b>
              </li>
            </ul>
          )}
        </>
      )}
      <small className="pf-payday-note">{t("Current accounts, cash and credit cards; savings stay out of it.")}</small>
    </section>
  );
}
