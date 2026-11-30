"use client";

import { useState } from "react";
import { evalAmount } from "@/lib/finance/amountExpr";
import { extraDate, extrasOf, suggestedExtras } from "@/lib/finance/extras";
import { money } from "@/lib/finance/format";
import type { KnownExtra } from "@/lib/finance/types";
import { intlLocale, t } from "@/lib/i18n";
import { useFinance } from "./FinanceProvider";

// Known extras (Bart, 30 Nov): money that comes or goes once a year — holiday
// pay, a 13th month, the tax refund, the yearly car insurance. The forecast
// and the payday outlook count each one in its month. `kind`: the Income page
// lists the income ones, Expenses the spending ones; one list behind both.

const monthName = (m: number) => new Date(2026, m - 1, 1).toLocaleDateString(intlLocale(), { month: "long" });

export default function KnownExtras({ kind }: { kind: KnownExtra["type"] }) {
  const { data, now, updateProfile } = useFinance();
  const currency = data.profile.currency_code;
  const all = extrasOf(data);
  const list = all.filter((e) => e.type === kind).sort((a, b) => a.month - b.month || a.day - b.day);
  const [draft, setDraft] = useState<{ id?: string; name: string; month: number; day: number; amount: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const save = (next: KnownExtra[]) => updateProfile({ known_extras: next }).catch((e: Error) => setError(e.message));
  const suggestion = kind === "income" ? suggestedExtras(data, { holidayPay: t("Holiday pay") })[0] : undefined;
  const examples = kind === "income" ? t("e.g. holiday pay, 13th month, tax refund") : t("e.g. car insurance, road tax, a yearly subscription");

  const submit = () => {
    const amount = evalAmount(draft?.amount ?? "")?.value ?? NaN;
    if (!draft || !draft.name.trim() || !(amount > 0)) { setError(t("Fill in a name and an amount.")); return; }
    const row: KnownExtra = { id: draft.id ?? crypto.randomUUID(), name: draft.name.trim(), type: kind, month: draft.month, day: Math.min(Math.max(draft.day, 1), 31), amount: amount.toFixed(2) };
    void save([...all.filter((e) => e.id !== row.id), row]);
    setDraft(null);
    setError(null);
  };
  // When it comes next: this year while still ahead, else next year.
  const next = (e: KnownExtra) => {
    const d = extraDate(e, now.getFullYear());
    return d.getTime() >= now.getTime() ? d : extraDate(e, now.getFullYear() + 1);
  };

  return (
    <section style={{ display: "grid", gap: 12 }}>
      <h2 className="pf-section-title">{kind === "income" ? t("Known extra income") : t("Known yearly costs")}</h2>
      <div className="pf-card pf-extras">
        <p className="pf-extras-hint">
          {kind === "income"
            ? t("Money that comes once a year. The forecast and the payday outlook count it in its month, until it's booked.")
            : t("Costs that come once a year. The forecast and the payday outlook count them in their month, until they're booked.")}
        </p>
        {list.map((e) => (
          <div key={e.id} className="pf-row pf-extras-row">
            <span style={{ display: "grid", minWidth: 0 }}>
              <span>{e.name}</span>
              <small>{t("Every year on {day} {month} · next {date}", { day: e.day, month: monthName(e.month), date: next(e).toLocaleDateString(intlLocale(), { day: "numeric", month: "short", year: "numeric" }) })}</small>
            </span>
            <b className="pf-rounded" style={{ color: kind === "income" ? "var(--pf-green)" : undefined }}>{money(Number(e.amount), currency)}</b>
            <span style={{ display: "flex", gap: 6 }}>
              <button type="button" className="pf-chip" onClick={() => setDraft({ id: e.id, name: e.name, month: e.month, day: e.day, amount: String(e.amount) })}>{t("Change")}</button>
              <button type="button" className="pf-chip" aria-label={t("Delete {name}", { name: e.name })} onClick={() => void save(all.filter((x) => x.id !== e.id))}>×</button>
            </span>
          </div>
        ))}
        {draft ? (
          <form className="pf-extras-form" onSubmit={(ev) => { ev.preventDefault(); submit(); }}>
            <label>{t("Name")}<input className="pf-input" autoFocus value={draft.name} placeholder={examples} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
            <label>{t("Month")}
              <select className="pf-input" value={draft.month} onChange={(e) => setDraft({ ...draft, month: Number(e.target.value) })}>
                {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{monthName(i + 1)}</option>)}
              </select>
            </label>
            <label>{t("Day")}<input className="pf-input" inputMode="numeric" value={draft.day} onChange={(e) => setDraft({ ...draft, day: Number(e.target.value.replace(/\D/g, "")) || 1 })} /></label>
            <label>{t("Amount")}<input className="pf-input" inputMode="decimal" value={draft.amount} placeholder={money(0, currency)} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} /></label>
            <span style={{ display: "flex", gap: 8 }}>
              <button type="submit" className="pf-button">{t("Save")}</button>
              <button type="button" className="pf-chip" onClick={() => { setDraft(null); setError(null); }}>{t("Cancel")}</button>
            </span>
          </form>
        ) : (
          <div className="pf-extras-actions">
            <button type="button" className="pf-chip" onClick={() => setDraft({ name: "", month: now.getMonth() + 1, day: 1, amount: "" })}>+ {kind === "income" ? t("Add extra income") : t("Add a yearly cost")}</button>
            {suggestion && (
              <button type="button" className="pf-chip" onClick={() => setDraft({ name: suggestion.name, month: suggestion.month, day: suggestion.day, amount: String(suggestion.amount) })}>
                + {t("Holiday pay in May, about {amount}", { amount: money(Number(suggestion.amount), currency) })}
              </button>
            )}
          </div>
        )}
        {error && <p className="pf-extras-hint" style={{ color: "var(--pf-red)" }}>{error}</p>}
      </div>
    </section>
  );
}
