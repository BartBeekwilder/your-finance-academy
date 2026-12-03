import type { FinanceData, Transaction } from "./types";

// The subscription radar (Bart, 30 Nov): every fixed cost that comes back
// month after month, what it costs a year, and what changed — a price that
// went up (or down), one that's new, one that stopped. Insurance policies add
// when they can be cancelled.
//
// A fixed cost's chain: its recurrence id, else the same category and
// description (as the app copies fixed costs, lib/finance/recurring.ts).
// Own tiny helpers (types only), tested with plain node, ported to the apps.

const num = (v: string | number | null | undefined) => (v == null ? 0 : Number(v));
const mk = (d: Date) => d.getFullYear() * 12 + d.getMonth();

export type Subscription = {
  key: string;
  name: string;
  category_id: string | null;
  /** The latest month's amount. */
  amount: number;
  /** The month before's amount when it differs (a price change). */
  before: number | null;
  /** When the price changed (the first month at the new price). */
  changedAt: Date | null;
  /** The amount differs most months (energy, a phone bill by use): no
   *  price change is read from it; `amount` is then the average. */
  varies: boolean;
  /** Months seen in the last year. */
  months: number;
  first: Date;
  last: Date;
  perYear: number;
  status: "running" | "new" | "stopped";
  /** The latest booking — what a tap on the row opens in the editor. */
  tx: Transaction;
};

/** The fixed costs as subscriptions, seen at `now` (the last 13 months). */
export function subscriptions(data: Pick<FinanceData, "transactions" | "categories">, now: Date): Subscription[] {
  const cats = new Map(data.categories.map((c) => [c.id, c.name]));
  const from = mk(now) - 12;
  const chains = new Map<string, Transaction[]>();
  // Same category + note link copies entered by hand to their chain.
  const byText = new Map<string, string>();
  const rows = data.transactions
    .filter((t) => !t.deleted_at && t.type === "expense" && t.is_fixed_expense && !t.spread_of && !t.spread_months && !t.advance && !t.repays)
    .filter((t) => { const d = new Date(t.date); return mk(d) >= from && d <= now; })
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const t of rows) {
    const text = `${t.category_id ?? ""}|${(t.note ?? "").trim().toLowerCase()}`;
    const key = t.recurrence_id ?? byText.get(text) ?? t.id;
    if (!byText.has(text)) byText.set(text, key);
    const list = chains.get(key) ?? [];
    list.push(t);
    chains.set(key, list);
  }
  // The same fixed cost under a new name (3 Dec, Bart: the mortgage went
  // "Hypotheek" → the bank's name when the bank import took over, and showed as
  // stopped): a chain that ends, followed in the same category by one that
  // starts the next month or the one after, carries on as one.
  const span = (l: Transaction[]) => ({ first: mk(new Date(l[0].date)), last: mk(new Date(l[l.length - 1].date)) });
  for (let merged = true; merged; ) {
    merged = false;
    const order = [...chains.entries()].sort((a, b) => span(a[1]).first - span(b[1]).first);
    for (const [ka, la] of order) {
      const a = span(la);
      const next = order.find(([kb, lb]) => kb !== ka && lb[0].category_id && lb[0].category_id === la[0].category_id && span(lb).first > a.last && span(lb).first <= a.last + 2);
      if (!next) continue;
      chains.set(ka, [...la, ...next[1]]);
      chains.delete(next[0]);
      merged = true;
      break;
    }
  }
  const out: Subscription[] = [];
  for (const [key, list] of chains) {
    // One amount per month (two bookings in a month add up).
    const perMonth = new Map<number, number>();
    for (const t of list) perMonth.set(mk(new Date(t.date)), (perMonth.get(mk(new Date(t.date))) ?? 0) + num(t.amount));
    const months = [...perMonth.keys()].sort((a, b) => a - b);
    if (months.length < 2 && mk(now) - months[0] > 0) continue; // once, and not this month: not (yet) a subscription
    const lastM = months[months.length - 1];
    const values = months.map((m) => perMonth.get(m)!);
    // A price change: the same amount for at least two months, then another
    // one (which stays, or is this month's). An amount that differs most
    // months varies by use — no change is read from it.
    const steps = values.slice(1).filter((v, i) => Math.abs(v - values[i]) > 0.005).length;
    const varies = values.length >= 3 && steps > (values.length - 1) / 2;
    let amount = values[values.length - 1];
    let before: number | null = null, changedAt: Date | null = null;
    if (varies) amount = values.reduce((a, b) => a + b, 0) / values.length;
    else {
      for (let i = values.length - 2; i >= 1; i--) {
        if (Math.abs(values[i] - amount) <= 0.005) continue;
        if (Math.abs(values[i] - values[i - 1]) <= 0.005) { before = values[i]; changedAt = new Date(Math.floor(months[i + 1] / 12), months[i + 1] % 12, 1); }
        break;
      }
    }
    const lastT = list[list.length - 1];
    const status: Subscription["status"] = mk(now) - lastM >= 2 ? "stopped" : months[0] > from + 9 && months.length <= 3 ? "new" : "running";
    out.push({
      key,
      name: (lastT.note || (lastT.category_id ? cats.get(lastT.category_id) : "") || "").trim(),
      category_id: lastT.category_id,
      amount,
      before,
      changedAt,
      varies,
      months: months.length,
      first: new Date(list[0].date),
      last: new Date(lastT.date),
      perYear: status === "stopped" ? 0 : amount * 12,
      status,
      tx: lastT,
    });
  }
  return out.sort((a, b) => b.perYear - a.perYear || b.amount - a.amount);
}

/** Price changes in the last `months` months, biggest first. */
export function priceChanges(subs: Subscription[], now: Date, months = 3) {
  return subs
    .filter((s) => s.status !== "stopped" && s.before !== null && s.changedAt && mk(now) - mk(s.changedAt) < months)
    .sort((a, b) => Math.abs(b.amount - (b.before ?? 0)) - Math.abs(a.amount - (a.before ?? 0)));
}
