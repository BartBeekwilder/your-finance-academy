import type { FinanceData, KnownExtra, Transaction } from "./types";

// Known extras (Bart, 30 Nov): money that comes or goes once a year — holiday
// pay in May, a 13th month, the tax refund, the yearly car insurance. The
// forecast works with a usual month, so without these May reads too low and
// the month of the insurance too calm. Each extra counts in its month until
// something like it has been booked there (then the booking counts, not the
// extra twice), and not in the current month once its day has passed.
//
// Own tiny helpers (types only), so it's tested with plain node and ported
// to the apps.

const num = (v: string | number | null | undefined) => (v == null ? 0 : Number(v));

export const extrasOf = (data: Pick<FinanceData, "profile">): KnownExtra[] => data.profile.known_extras ?? [];

/** The extra's date in `year` (its day clamped to the month's length), noon. */
export function extraDate(e: Pick<KnownExtra, "month" | "day">, year: number) {
  const last = new Date(year, e.month, 0).getDate();
  return new Date(year, e.month - 1, Math.min(Math.max(e.day || 1, 1), last), 12);
}

const words = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter((w) => w.length >= 3);

/** Booked already: a transaction of the same kind in the extra's month
 *  whose note shares a word with its name ("Vakantiegeld 2026" ↔
 *  "vakantiegeld"), or within 15% of its amount in a category whose name
 *  shares a word. */
export function bookedAs(data: Pick<FinanceData, "transactions" | "categories">, e: KnownExtra, year: number): Transaction | null {
  const name = new Set(words(e.name));
  if (!name.size) return null;
  const cats = new Map(data.categories.map((c) => [c.id, c.name]));
  const amount = num(e.amount);
  for (const t of data.transactions) {
    if (t.deleted_at || t.type !== e.type || t.spread_of) continue;
    const d = new Date(t.date);
    if (d.getFullYear() !== year || d.getMonth() !== e.month - 1) continue;
    if (words(t.note ?? "").some((w) => name.has(w))) return t;
    const cat = t.category_id ? cats.get(t.category_id) : undefined;
    if (cat && words(cat).some((w) => name.has(w)) && Math.abs(num(t.amount) - amount) <= amount * 0.15) return t;
  }
  return null;
}

/** The extras still to come in `year`'s month `m` (0-based), seen at `now`:
 *  not booked, and in the current month only once their day is still ahead. */
export function extrasAhead(data: Pick<FinanceData, "profile" | "transactions" | "categories">, year: number, m: number, now: Date) {
  return extrasOf(data).filter((e) => {
    if (e.month - 1 !== m || !(num(e.amount) > 0)) return false;
    const at = extraDate(e, year);
    if (year === now.getFullYear() && m === now.getMonth() && at.getTime() <= now.getTime()) return false;
    if (year < now.getFullYear() || (year === now.getFullYear() && m < now.getMonth())) return false;
    return !bookedAs(data, e, year);
  });
}

/** Income and spending the extras add to `year`'s month `m` (0-based). */
export function extrasIn(data: Pick<FinanceData, "profile" | "transactions" | "categories">, year: number, m: number, now: Date) {
  let income = 0, spent = 0;
  for (const e of extrasAhead(data, year, m, now)) {
    if (e.type === "income") income += num(e.amount);
    else spent += num(e.amount);
  }
  return { income, spent };
}

/** Every extra still to come between two moments, with its date (for the
 *  payday outlook). */
export function extrasBetween(data: Pick<FinanceData, "profile" | "transactions" | "categories">, from: Date, to: Date) {
  const out: { extra: KnownExtra; date: Date }[] = [];
  for (let y = from.getFullYear(); y <= to.getFullYear(); y++) {
    for (const e of extrasOf(data)) {
      const date = extraDate(e, y);
      if (date <= from || date > to || !(num(e.amount) > 0) || bookedAs(data, e, y)) continue;
      out.push({ extra: e, date });
    }
  }
  return out.sort((a, b) => a.date.getTime() - b.date.getTime());
}

/** Suggestions to start from (the user changes or removes them): holiday pay
 *  in May — 8% of a year's gross pay, at the usual net share of gross — when
 *  the gross pay is known and it isn't on the list yet. */
export function suggestedExtras(data: Pick<FinanceData, "profile">, label: { holidayPay: string }): Omit<KnownExtra, "id">[] {
  const gross = num(data.profile.expected_gross_monthly), net = num(data.profile.expected_net_monthly);
  const have = extrasOf(data);
  const out: Omit<KnownExtra, "id">[] = [];
  if (gross > 0 && !have.some((e) => e.type === "income" && e.month === 5)) {
    const share = net > 0 ? Math.min(net / gross, 1) : 0.7;
    // Holiday pay is taxed at the special rate (higher than the monthly one): a little under the usual share.
    out.push({ name: label.holidayPay, type: "income", month: 5, day: 25, amount: (Math.round(gross * 12 * 0.08 * share * 0.92 / 10) * 10).toFixed(2) });
  }
  return out;
}
