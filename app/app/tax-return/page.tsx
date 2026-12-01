"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useFinance } from "@/components/finance/FinanceProvider";
import Segmented from "@/components/finance/Segmented";
import { money } from "@/lib/finance/format";
import { countryOf } from "@/lib/finance/countries";
import { taxReturn, taxYearFor, type TaxLine } from "@/lib/finance/taxReturn";
import type { Transaction } from "@/lib/finance/types";
import { intlLocale, t } from "@/lib/i18n";

// Tax return (Bart, 30 Nov): what the return asks for, gathered from the
// books for one year — what you had and owed on 1 January, the home and its
// mortgage interest, the year's income, and gifts and medical costs that may
// be deductible. The app gathers; it doesn't calculate the tax.

export default function TaxReturnPage() {
  const { data, now } = useFinance();
  const currency = data.profile.currency_code;
  const def = taxYearFor(now);
  const [year, setYear] = useState(def);
  const r = useMemo(() => taxReturn(data, year, now), [data, year, now]);
  const years = [now.getFullYear() - 1, now.getFullYear()];
  // Dutch notes (box 3, WOZ, jaaropgaaf) only for the Netherlands.
  const nl = (countryOf(data.profile) ?? "").toUpperCase() === "NL";
  const jan1 = new Date(year, 0, 1).toLocaleDateString(intlLocale(), { day: "numeric", month: "long", year: "numeric" });

  const lines = (xs: TaxLine[], total: number, empty: string) => (
    <div className="pf-card">
      {xs.length === 0 && <div className="pf-row" style={{ color: "var(--pf-ink-3)" }}>{empty}</div>}
      {xs.map((l) => (
        <div key={l.id} className="pf-row" style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
          <span style={{ display: "grid", minWidth: 0 }}>
            <span>{l.name}</span>
            {l.hint && <small style={{ color: "var(--pf-ink-3)", fontSize: "0.74rem" }}>{l.hint}</small>}
          </span>
          <b className="pf-rounded" style={{ whiteSpace: "nowrap" }}>{money(l.value, currency)}</b>
        </div>
      ))}
      {xs.length > 1 && <div className="pf-tax-total"><span>{t("Total")}</span><span className="pf-rounded">{money(total, currency)}</span></div>}
    </div>
  );
  const txList = (xs: Transaction[], total: number, empty: string) => (
    <div className="pf-card">
      {xs.length === 0 && <div className="pf-row" style={{ color: "var(--pf-ink-3)" }}>{empty}</div>}
      <div className="pf-tax-list">
        {xs.map((x) => (
          <div key={x.id} className="pf-row" style={{ display: "grid", gridTemplateColumns: "6em minmax(0,1fr) auto", gap: 10 }}>
            <span style={{ color: "var(--pf-ink-2)" }}>{new Date(x.date).toLocaleDateString(intlLocale(), { day: "numeric", month: "short" })}</span>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{x.note || data.categories.find((c) => c.id === x.category_id)?.name || ""}</span>
            <span className="pf-rounded">{money(Number(x.amount), currency)}</span>
          </div>
        ))}
      </div>
      {xs.length > 0 && <div className="pf-tax-total"><span>{t("Total")}</span><span className="pf-rounded">{money(total, currency)}</span></div>}
    </div>
  );

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ fontSize: "2rem", fontWeight: 700 }}>{t("Tax return")}</h1>
        <Segmented label={t("Year")} value={String(year)} onChange={(v) => setYear(Number(v))} options={years.map((y) => ({ value: String(y), label: String(y) }))} />
      </header>
      <p className="pf-tax-note">
        {t("Everything the return asks for that's in your books, for {year}. The app gathers the numbers; it doesn't calculate your tax. Check them against your bank's and employer's annual statements.", { year })}
        {!r.finished && ` ${t("{year} isn't over yet: the figures run to today.", { year })}`}
      </p>

      <div className="pf-tax-grid">
        <section style={{ display: "grid", gap: 10 }}>
          <h2 className="pf-section-title">{t("What you had on {date}", { date: jan1 })}</h2>
          {nl && <p className="pf-tax-note">{t("For box 3 (savings and investments) the balances on 1 January count.")}</p>}
          {r.known ? (
            <>
              <h3 style={{ fontSize: "0.85rem", color: "var(--pf-ink-2)", margin: 0 }}>{t("Bank and savings accounts")}</h3>
              {lines(r.bank, r.bankTotal, t("No accounts"))}
              <h3 style={{ fontSize: "0.85rem", color: "var(--pf-ink-2)", margin: 0 }}>{t("Investments and other assets")}</h3>
              {lines(r.other, r.otherTotal, t("Nothing"))}
            </>
          ) : (
            <div className="pf-card"><div className="pf-row" style={{ color: "var(--pf-ink-2)" }}>
              {t("The balances on 1 January {year} are kept once {year} is closed.", { year })} <Link className="pf-link" href="/app/close-year">{t("Close the year")}</Link>
            </div></div>
          )}
        </section>

        <section style={{ display: "grid", gap: 10 }}>
          <h2 className="pf-section-title">{t("What you owed on {date}", { date: jan1 })}</h2>
          {lines(r.debts, r.debtTotal, t("No debts besides the mortgage"))}
          {r.home.map((h) => (
            <div key={h.id} className="pf-card" style={{ display: "grid", gap: 0 }}>
              <div className="pf-row" style={{ fontWeight: 600 }}>{h.name || t("Home")}</div>
              <div className="pf-row" style={{ display: "flex", justifyContent: "space-between" }}><span>{t("Mortgage interest paid in {year}", { year })}</span><b className="pf-rounded">{money(h.interest, currency)}</b></div>
              <div className="pf-row" style={{ display: "flex", justifyContent: "space-between" }}><span>{t("Mortgage on {date}", { date: jan1 })}</span><span className="pf-rounded">{money(h.debtStart, currency)}</span></div>
              <div className="pf-row" style={{ display: "flex", justifyContent: "space-between" }}><span>{t("Mortgage on 31 December")}</span><span className="pf-rounded">{money(h.debtEnd, currency)}</span></div>
              <div className="pf-row" style={{ display: "flex", justifyContent: "space-between" }}><span>{t("Value in your books")}</span><span className="pf-rounded">{money(h.value, currency)}</span></div>
              {nl && <p className="pf-tax-note" style={{ padding: "4px 16px 14px" }}>{t("The return uses the WOZ value from your municipality's letter, not this value. The interest is from your mortgage's schedule; your lender's annual statement has the exact amount.")}</p>}
            </div>
          ))}
        </section>

        <section style={{ display: "grid", gap: 10 }}>
          <h2 className="pf-section-title">{t("Income in {year}", { year })}</h2>
          <div className="pf-card">
            <div className="pf-row" style={{ display: "flex", justifyContent: "space-between" }}><span>{t("Salary, net")}</span><b className="pf-rounded">{money(r.salaryNet, currency)}</b></div>
            <div className="pf-row" style={{ display: "flex", justifyContent: "space-between" }}>
              <span>{t("Salary, gross")}</span>
              <span className="pf-rounded">{r.salaryGross > 0 ? money(r.salaryGross, currency) : "—"}{r.salaryGross > 0 && !r.grossKnown ? ` (${t("not every month")})` : ""}</span>
            </div>
            <div className="pf-row" style={{ display: "flex", justifyContent: "space-between" }}><span>{t("Other income")}</span><span className="pf-rounded">{money(r.otherIncome, currency)}</span></div>
          </div>
          <p className="pf-tax-note">{nl ? t("Your employer's annual statement (jaaropgaaf) has the gross pay and the tax already withheld; the tax office usually fills them in for you.") : t("Your employer's annual statement has the gross pay and the tax already withheld.")}</p>
        </section>

        <section style={{ display: "grid", gap: 10 }}>
          <h2 className="pf-section-title">{t("Possibly deductible")}</h2>
          <p className="pf-tax-note">{t("Found by their category or description. Only part of these may count — check the rules before you enter them.")}</p>
          <h3 style={{ fontSize: "0.85rem", color: "var(--pf-ink-2)", margin: 0 }}>{t("Gifts to charities")}</h3>
          {txList(r.gifts, r.giftsTotal, t("None found"))}
          <h3 style={{ fontSize: "0.85rem", color: "var(--pf-ink-2)", margin: 0 }}>{t("Medical costs (not the insurance premium)")}</h3>
          {txList(r.care, r.careTotal, t("None found"))}
        </section>
      </div>
    </div>
  );
}
