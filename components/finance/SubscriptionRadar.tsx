"use client";

import { useMemo, useState } from "react";
import CategoryIcon from "./CategoryIcon";
import { editProps } from "@/lib/finance/editTransaction";
import { money, monthYear } from "@/lib/finance/format";
import { renewal } from "@/lib/finance/insurance";
import { subscriptions } from "@/lib/finance/subscriptions";
import type { FinanceData } from "@/lib/finance/types";
import { intlLocale, t } from "@/lib/i18n";

// Expenses: the subscription radar (Bart, 30 Nov). Every fixed cost that
// comes back month after month with what it costs a year, the ones that got
// more expensive, new ones and ones that stopped — and the insurance
// policies you can still cancel before they renew.

export default function SubscriptionRadar({ data, now, currency }: { data: FinanceData; now: Date; currency: string }) {
  const subs = useMemo(() => subscriptions(data, now), [data, now]);
  const [all, setAll] = useState(false);
  const cats = new Map(data.categories.map((c) => [c.id, c]));
  const running = subs.filter((s) => s.status !== "stopped");
  const stopped = subs.filter((s) => s.status === "stopped");
  const policies = (data.insurancePolicies ?? [])
    .filter((p) => !p.deleted_at)
    .map((p) => ({ p, r: renewal({ renewalDate: p.renewal_date, noticeMonths: p.notice_months }, now) }))
    .filter((x) => x.r && x.r.canStillCancel && x.r.daysToCancel <= 60)
    .sort((a, b) => a.r!.daysToCancel - b.r!.daysToCancel);
  if (!running.length && !policies.length) return null;
  const perYear = running.reduce((s, x) => s + x.perYear, 0);
  const shown = all ? running : running.slice(0, 8);
  const date = (d: Date) => d.toLocaleDateString(intlLocale(), { day: "numeric", month: "long" });
  return (
    <section id="subscriptions" style={{ display: "grid", gap: 12, scrollMarginTop: 80 }}>
      <h2 className="pf-section-title">{t("Fixed costs & subscriptions")}</h2>
      <div className="pf-card pf-subs">
        <div className="pf-subs-total">
          <span>{t("{n} running, together", { n: running.length })}</span>
          <b className="pf-rounded">{money(perYear, currency)}</b>
          <span>{t("a year · {amount} a month", { amount: money(perYear / 12, currency) })}</span>
        </div>
        {shown.map((s) => {
          const c = s.category_id ? cats.get(s.category_id) : undefined;
          const up = s.before !== null && s.amount > s.before;
          return (
            <div key={s.key} className="pf-row pf-subs-row" {...editProps(s.tx)}>
              {c ? <CategoryIcon icon={c.icon} colorHex={c.color_hex} size={28} /> : <span style={{ width: 28 }} />}
              <span className="pf-subs-name">
                <span>{s.name || t("Fixed costs")}</span>
                <small>
                  {s.status === "new" ? t("New since {month}", { month: monthYear(s.first) })
                    : s.changedAt && s.before !== null ? t("{dir} in {month}: was {before}", { dir: up ? t("Up") : t("Down"), month: monthYear(s.changedAt), before: money(s.before, currency) })
                    : s.varies ? t("Varies by use · average")
                    : t("Since {month}", { month: monthYear(s.first) })}
                </small>
              </span>
              <span className="pf-subs-amount">
                <b className="pf-rounded" style={{ color: up ? "var(--pf-orange)" : s.before !== null ? "var(--pf-green)" : undefined }}>{money(s.amount, currency)}</b>
                <small>{t("{amount} a year", { amount: money(s.perYear, currency) })}</small>
              </span>
            </div>
          );
        })}
        {running.length > 8 && (
          <button type="button" className="pf-link" style={{ justifySelf: "start", fontSize: "0.82rem", padding: "8px 16px" }} onClick={() => setAll((v) => !v)}>
            {all ? t("Show fewer") : t("Show all {n}", { n: running.length })}
          </button>
        )}
        {stopped.length > 0 && (
          // Stopped ones open their last booking too — wrongly stopped is
          // fixed there (3 Dec, Bart: everything must be editable).
          <p className="pf-subs-stopped">
            {t("Stopped:")}{" "}
            {stopped.map((s, i) => (
              <span key={s.key}>
                {i > 0 && ", "}
                <span className="pf-subs-stopped-name" {...editProps(s.tx)}>{s.name || t("Fixed costs")}</span>
              </span>
            ))}
          </p>
        )}
      </div>
      {policies.length > 0 && (
        <div className="pf-card pf-subs">
          {policies.map(({ p, r }) => (
            <div key={p.id} className="pf-row pf-subs-row">
              <span className="pf-subs-name">
                <span>{p.name || p.insurer}</span>
                <small>{t("Renews on {date}", { date: date(r!.next) })}</small>
              </span>
              <span className="pf-subs-amount">
                <b style={{ color: r!.daysToCancel <= 14 ? "var(--pf-orange)" : undefined }}>{t("Cancel by {date}", { date: date(r!.cancelBy) })}</b>
                <small>{r!.daysToCancel === 0 ? t("Today") : r!.daysToCancel === 1 ? t("Tomorrow") : t("In {n} days", { n: r!.daysToCancel })}</small>
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
