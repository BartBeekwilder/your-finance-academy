"use client";

import { useMemo, useState } from "react";
import { money } from "@/lib/finance/format";
import { paydayOutlook } from "@/lib/finance/payday";
import type { FinanceData } from "@/lib/finance/types";
import { intlLocale, t } from "@/lib/i18n";

// Liquidity (Month): "Will I make it to payday?" (Bart, 1 Dec: moved off the
// dashboard, everything open). It answers in words first (comfortably / tight
// / short), then three numbers in plain language — left at payday, what you
// usually spend a day (why the line goes down), the most you could spend a
// day without hitting zero — the line from now to payday with the salary as a
// step up at the end, and the payments still to come.

const W = 640, H = 110, PAD = 6, STEP = 0.86; // days run to 86% of the width; the salary step after that

export default function PaydayTile({ data, now, currency }: { data: FinanceData; now: Date; currency: string }) {
  const o = useMemo(() => paydayOutlook(data, now), [data, now]);
  const [open, setOpen] = useState(true);
  if (!o || o.days.length < 1) return null;

  const day = (d: Date) => d.toLocaleDateString(intlLocale(), { weekday: "short", day: "numeric", month: "short" });
  const daysLeft = o.daysToGo - 1;
  const tone = o.below ? "short" : o.low.balance < o.usualPerDay * 7 ? "tight" : "ample";
  const color = tone === "short" ? "var(--pf-red)" : tone === "tight" ? "var(--pf-orange)" : "var(--pf-green)";
  const verdict = tone === "short"
    ? t("You'll run short on {date}", { date: day(o.below!.date) })
    : tone === "tight" ? t("You'll make it, but it's tight") : t("You'll make it to payday easily");

  // The line: now, each day's end, then the salary step on payday.
  const values = [o.start, ...o.days.map((x) => x.balance)];
  const top = o.salary > 0 ? o.afterSalary : -Infinity;
  const min = Math.min(...values), max = Math.max(...values, top);
  const air = Math.max((max - min) * 0.18, Math.abs(max) * 0.02, 1);
  const lo = min - air < air * 2 ? Math.min(0, min - air) : min - air, hi = max + air;
  const x = (i: number) => PAD + (i / Math.max(values.length - 1, 1)) * (W * STEP - 2 * PAD);
  const y = (v: number) => PAD + (1 - (v - lo) / (hi - lo || 1)) * (H - 2 * PAD);
  const last = values.length - 1;
  const path = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const lowIndex = o.days.indexOf(o.low) + 1;
  const lowIsEnd = lowIndex === last;
  const pos = (px: number, py: number) => ({ left: `${(px / W) * 100}%`, top: `${(py / H) * 100}%` });
  const coming = o.events.filter((e) => e.amount < 0);

  return (
    <section className="pf-card pf-payday pf-payday-tile" data-tone={tone} aria-label={t("Will I make it to payday?")}>
      <div className="pf-pt-head">
        <div className="pf-pt-answer">
          <span className="pf-payday-kicker">{t("Will I make it to payday?")}</span>
          <strong style={{ color }}>{verdict}</strong>
          <span className="pf-payday-when">
            {o.late
              ? t("Your salary isn't in yet — expected today")
              : daysLeft <= 0 ? t("Payday is today") : t("Payday {date} · {n} days to go", { date: day(o.payday), n: daysLeft })}
          </span>
        </div>
      </div>

      <div className="pf-pt-stats">
        <div><span>{t("Left on payday")}</span><b className="pf-rounded" style={{ color }}>{money(o.endBalance, currency)}</b><small>{t("just before your salary comes in")}</small></div>
        <div><span>{t("You usually spend")}</span><b className="pf-rounded">{money(o.usualPerDay, currency)} <em>{t("a day")}</em></b><small>{t("that's why the line goes down")}</small></div>
        <div><span>{t("At most")}</span><b className="pf-rounded" style={{ color: o.freePerDay < 0 ? "var(--pf-red)" : undefined }}>{money(o.freePerDay, currency)} <em>{t("a day")}</em></b><small>{t("then you'd reach €0 exactly on payday").replace("€0", money(0, currency))}</small></div>
      </div>

      <div className="pf-pt-chart">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={t("Everyday accounts until payday, lowest {amount} on {date}", { amount: money(o.low.balance, currency), date: day(o.low.date) })}>
          {lo < 0 && <line x1={0} x2={W} y1={y(0)} y2={y(0)} stroke="var(--pf-red)" strokeOpacity={0.5} strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
          <path d={`${path} L${x(last)},${H} L${x(0)},${H} Z`} fill={color} fillOpacity={0.12} />
          <path d={path} fill="none" stroke={color} strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          {o.days.map((d, i) => (d.events.some((e) => e.amount < 0) ? <circle key={i} cx={x(i + 1)} cy={y(d.balance)} r={2.5} fill="var(--pf-ink-2)" /> : null))}
          {o.salary > 0 && (
            <>
              <path d={`M${x(last)},${y(o.endBalance)} L${x(last)},${y(o.afterSalary)} L${W - PAD},${y(o.afterSalary)}`} fill="none" stroke="#30d158" strokeWidth={2} strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
            </>
          )}
        </svg>
        <span className="pf-pt-label" style={{ ...pos(x(0), y(o.start)), transform: "translate(0, -130%)" }}>{t("Now")} <b className="pf-rounded">{money(o.start, currency)}</b></span>
        {!lowIsEnd && (
          <span className="pf-pt-label" style={{ ...pos(x(lowIndex), y(o.low.balance)), transform: "translate(-50%, 35%)", color }}>{t("Lowest")} <b className="pf-rounded">{money(o.low.balance, currency)}</b> · {day(o.low.date)}</span>
        )}
        <span className="pf-pt-label" style={{ ...pos(x(last), y(o.endBalance)), transform: "translate(-100%, 35%)" }}><b className="pf-rounded" style={{ color }}>{money(o.endBalance, currency)}</b> {t("before your salary")}</span>
        {o.salary > 0 && (
          <span className="pf-pt-label pf-pt-salary" style={{ ...pos(W - PAD, y(o.afterSalary)), transform: "translate(-100%, -130%)" }}>+{money(o.salary, currency)} {t("salary")} → <b className="pf-rounded">{money(o.afterSalary, currency)}</b></span>
        )}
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
