import { live, num, salaryTest } from "./calc";
import { investmentsValue } from "./quotes";
import { homes } from "./realEstate";
import { liveLoans, loanAt } from "./loans";
import { schedule, summarize as summarizePart } from "./mortgage";

import { t } from "@/lib/i18n";
import type { FinanceData, Transaction } from "./types";

// Help with the tax return (Bart, 30 Nov): what the return asks for, out of
// the books, for one calendar year — the balances on 1 January (the Dutch
// box 3 counts what you had then), the debts on that day, the home and its
// mortgage (interest paid that year), the year's income, and the spending
// that may be deductible (gifts, medical costs) to check. The app doesn't
// calculate tax; it gathers the numbers.

const year0 = (y: number) => new Date(y, 0, 1, 0, 0, 0);
const GIFTS = /gift|donat|goede doel|charit|schenk|spende|don |dons|doaç|regal|darowiz|bağış|пожертв|تبرع|दान|sumbang|từ thiện|寄付|기부|捐/i;
const CARE = /zorg|medic|health|apothe|pharma|tandarts|dentist|fysio|physio|arzt|zahnarzt|médic|dentiste|médico|medico|lekarz|sağlık|doktor|врач|лекар|طبي|दवा|dokter|bác sĩ|医|의료|治疗/i;
// Insurance premiums are a fixed cost, not a medical cost (they're not deductible).
const FITNESS = /gym|fitness|sport|yoga|pilates|crossfit|sportschool|fitnessstudio|salle de sport|gimnasio|palestra|academia|siłownia|spor salonu|фитнес|спортзал|جيم|जिम|ジム|헬스|健身/i;
const PREMIUM = /verzeker|insur|versicher|assur|seguro|assicur|ubezpiecz|sigorta|страхов|تأمين|बीमा|asuransi|bảo hiểm|保険|보험|保险/i;

export type TaxLine = { id: string; name: string; value: number; hint?: string };

/** The accounts' balances on 1 January of `year`: this year's are the
 *  accounts' own (they're kept as on 1 January); a closed year has them in
 *  its close. Null = not known (an earlier year that wasn't closed). */
function accountsOn(data: FinanceData, year: number, now: Date) {
  if (year === now.getFullYear()) return live(data.accounts).map((a) => ({ a, v: num(a.balance) }));
  const close = (data.profile.year_closes ?? []).find((c) => c.year === year);
  if (!close) return null;
  return live(data.accounts).filter((a) => a.id in close.accounts_start).map((a) => ({ a, v: num(close.accounts_start[a.id]) }));
}

export function taxReturn(data: FinanceData, year: number, now: Date) {
  const jan1 = year0(year);
  const dec31 = new Date(year, 11, 31, 23, 59, 59);
  const cats = new Map(data.categories.map((c) => [c.id, c]));
  const catName = (id: string | null) => (id ? cats.get(id)?.name ?? "" : "");
  const topName = (id: string | null) => { const c = id ? cats.get(id) : undefined; return c?.parent_id ? catName(c.parent_id) : (c?.name ?? ""); };

  // 1 January: what you had.
  const acc = accountsOn(data, year, now);
  const bank: TaxLine[] = [], other: TaxLine[] = [], debts: TaxLine[] = [];
  for (const { a, v } of acc ?? []) {
    if (a.type === "investment") other.push({ id: a.id, name: a.name, value: v });
    else if (a.type === "credit" && v < 0) debts.push({ id: a.id, name: a.name, value: -v });
    else bank.push({ id: a.id, name: a.name, value: v });
  }
  const inv = investmentsValue({ ...data, holdings: live(data.holdings).filter((h) => new Date(h.date_added) < jan1) }, jan1);
  if (inv.total > 0.005) other.push({ id: "investments", name: t("Investments"), value: inv.total, hint: inv.real ? t("Market value on 1 January") : t("At cost (no prices from that day)") });
  // Your own posts (a car, a loan from family…): their stand at the end of the year before.
  const stands = live(data.balanceValues ?? []);
  for (const item of live(data.balanceItems ?? [])) {
    const rows = stands.filter((v) => v.item_id === item.id && v.month.slice(0, 7) <= `${year - 1}-12`).sort((a, b) => b.month.localeCompare(a.month));
    if (!rows.length) continue;
    const v = num(rows[0].value);
    if (v > 0.005) (item.side === "asset" ? other : debts).push({ id: item.id, name: item.name, value: v });
  }
  for (const loan of liveLoans(data)) {
    if (loan.start_date.slice(0, 10) > `${year}-01-01`) continue; // entered later: its stand is after the day
    const left = loanAt(loan, new Date(jan1.getTime() - 1)).balance;
    if (left > 0.005) debts.push({ id: loan.id, name: loan.name, value: left });
  }

  // The home: value, mortgage debt at both ends of the year, interest paid in it.
  const home = homes(data).map(({ property, parts }) => {
    const interest = parts.reduce((s, p) => s + schedule(p).filter((r) => r.month.getFullYear() === year).reduce((t, r) => t + r.interest, 0), 0);
    const debtStart = parts.reduce((s, p) => s + (p.start > new Date(jan1.getTime() - 1) ? 0 : summarizePart(p, new Date(year - 1, 11, 31)).balance), 0);
    const debtEnd = parts.reduce((s, p) => s + (p.start > dec31 ? 0 : summarizePart(p, dec31).balance), 0);
    return { id: property.id, name: property.name, value: num(property.value), interest, debtStart, debtEnd };
  });

  // The year's income: salary (net, and gross where entered) and the rest.
  const tx = live(data.transactions).filter((t) => !t.advance && !t.spread_of && new Date(t.date).getFullYear() === year);
  const incomeTx = tx.filter((t) => t.type === "income");
  // Salary by the app's own rule (as Income and the tiles count it).
  const salaryLike = salaryTest(data);
  const salaryTx = incomeTx.filter(salaryLike);
  const salaryNet = salaryTx.reduce((s, t) => s + num(t.amount), 0);
  const withGross = salaryTx.filter((t) => num(t.gross_amount) > 0);
  const salaryGross = withGross.reduce((s, t) => s + num(t.gross_amount), 0);
  const otherIncome = incomeTx.reduce((s, t) => s + num(t.amount), 0) - salaryNet;

  // Possibly deductible: gifts and medical costs (by category or note), to check.
  // Not fixed costs: premiums and subscriptions aren't the one-off costs that may be deductible.
  const pick = (re: RegExp, not?: RegExp) => tx.filter((t) => {
    if (t.type !== "expense" || t.is_fixed_expense) return false;
    const text = `${catName(t.category_id)} ${topName(t.category_id)} ${t.note ?? ""}`;
    return re.test(text) && !(not && not.test(text));
  });
  const gifts = pick(GIFTS);
  // Medical costs: their own category or note (a gym under "Health" isn't one).
  const care = tx.filter((t) => {
    if (t.type !== "expense" || t.is_fixed_expense) return false;
    const own = `${catName(t.category_id)} ${t.note ?? ""}`;
    const text = `${own} ${topName(t.category_id)}`;
    return CARE.test(text) && !PREMIUM.test(text) && !FITNESS.test(own);
  });
  const sumOf = (xs: Transaction[]) => xs.reduce((s, t) => s + num(t.amount), 0);

  const total = (xs: TaxLine[]) => xs.reduce((s, x) => s + x.value, 0);
  return {
    year,
    known: acc !== null,
    bank, other, debts,
    bankTotal: total(bank), otherTotal: total(other), debtTotal: total(debts),
    home,
    salaryNet, salaryGross, grossKnown: salaryTx.length > 0 && withGross.length === salaryTx.length, otherIncome,
    gifts, giftsTotal: sumOf(gifts),
    care, careTotal: sumOf(care),
    finished: year < now.getFullYear(),
  };
}

export type TaxReturn = ReturnType<typeof taxReturn>;

/** The year to prepare by default: last year until the return is in
 *  (through June), this year from July. */
export const taxYearFor = (now: Date) => (now.getMonth() < 6 ? now.getFullYear() - 1 : now.getFullYear());
