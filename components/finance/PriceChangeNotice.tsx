"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { TrendingUp } from "lucide-react";
import { money } from "@/lib/finance/format";
import { priceChanges, subscriptions } from "@/lib/finance/subscriptions";
import { t } from "@/lib/i18n";
import { useFinance } from "./FinanceProvider";

// Dashboard: a fixed cost that got more expensive this month or last (the
// subscription radar, Bart 30 Nov). Seen = gone, until the next change.

const SEEN = "pf-price-seen";
const EVENT = "pf-price-seen";
const subscribe = (cb: () => void) => { window.addEventListener("storage", cb); window.addEventListener(EVENT, cb); return () => { window.removeEventListener("storage", cb); window.removeEventListener(EVENT, cb); }; };
const snapshot = () => { try { return localStorage.getItem(SEEN) ?? "[]"; } catch { return "[]"; } };

export default function PriceChangeNotice() {
  const { data, now } = useFinance();
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  if (raw === null) return null;
  let seen: string[] = [];
  try { seen = JSON.parse(raw); } catch { /* start over */ }
  const currency = data.profile.currency_code;
  const id = (s: { key: string; changedAt: Date | null }) => `${s.key}|${s.changedAt?.getFullYear()}-${s.changedAt?.getMonth()}`;
  const ups = priceChanges(subscriptions(data, now), now, 2).filter((s) => s.amount > (s.before ?? 0) && !seen.includes(id(s)));
  if (!ups.length) return null;
  const dismiss = () => {
    const next = [...seen, ...ups.map(id)].slice(-200);
    try { localStorage.setItem(SEEN, JSON.stringify(next)); } catch { /* private window */ }
    window.dispatchEvent(new Event(EVENT));
  };
  return (
    <section className="pf-card pf-advance-due" aria-label={t("Price changes")}>
      {ups.slice(0, 3).map((s) => (
        <div key={s.key} className="pf-advance-due-row">
          <span className="pf-acct-icon"><TrendingUp size={14} strokeWidth={2.4} /></span>
          <span className="pf-advance-due-text">
            {t("{name} went up from {before} to {after} a month ({year} a year more)", { name: s.name || t("Fixed costs"), before: money(s.before ?? 0, currency), after: money(s.amount, currency), year: money((s.amount - (s.before ?? 0)) * 12, currency) })}
          </span>
          <Link className="pf-chip" href="/app/expenses#subscriptions">{t("View")}</Link>
        </div>
      ))}
      <button type="button" className="pf-link" style={{ justifySelf: "end", fontSize: "0.8rem" }} onClick={dismiss}>{t("Got it")}</button>
    </section>
  );
}
