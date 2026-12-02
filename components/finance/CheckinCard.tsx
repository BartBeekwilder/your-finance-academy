"use client";

import { useState, type ReactNode } from "react";
import { Check, ChevronLeft, CircleCheck, Flame } from "lucide-react";
import { intlLocale, t } from "@/lib/i18n";
import { useFinance } from "@/components/finance/FinanceProvider";
import { accountFlows, live, num } from "@/lib/finance/calc";
import { CHECKIN_POINTS, CHECKIN_PREFIX, checkinDays, checkinState, coveredDays, dayKey, openDays, sinceLast, type CheckinInterval } from "@/lib/finance/checkin";
import { POINTS } from "@/lib/finance/progress";
import { money } from "@/lib/finance/format";
import { parseNumber } from "@/lib/finance/amountExpr";
import { openTransactionEditor } from "@/lib/finance/editTransaction";
import { useTween } from "./charts";
import InfoTip from "@/components/finance/InfoTip";

// "Are my books up to date?" — a short checklist once per period (Settings ›
// Check-in), as story cards like Month Wrapped: one question per card, each
// in its own colour, with a big "Yes, that's right" that ticks it and moves
// on, and a way to fix it right there (add an expense or income, type the
// bank's balance for the current account, check the other balances). The
// last card sums up; confirming records a check-in (lib/finance/checkin) and
// earns bonus points on top of the daily visit. On that card a strip of the
// month's days shows which are kept up; the open ones (since the last
// check-in) can be picked: "up to date through the 3rd" covers the open days
// up to it, and each of them not yet counted earns its day points too.
// Segments along the top show
// which questions are ticked; tap one to go back to it.

export function useCheckin() {
  const { data, now } = useFinance();
  const interval: CheckinInterval = data.profile.checkin_interval ?? "daily";
  const days = checkinDays(data.achievements ?? []);
  return { interval, ...checkinState(days, now, interval, data.profile.checkin_days) };
}

const shortDate = (d: Date) => d.toLocaleDateString(intlLocale(), { weekday: "short", day: "numeric", month: "short" });

type Item = { id: string; kicker: string; title: string; big: ReactNode; hint: string; bg: string; action: ReactNode; extra?: ReactNode };

export default function CheckinCard({ onDone }: { onDone?: () => void }) {
  const { data, now, awardBadges, undoCheckin, saveAccount } = useFinance();
  const state = useCheckin();
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [at, setAt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [justDone, setJustDone] = useState(false);
  const currency = data.profile.currency_code;
  const since = sinceLast(live(data.transactions), state.last);
  const sinceText = state.last ? t("since {date}", { date: shortDate(state.last) }) : t("so far");
  const flows = accountFlows(data, now);
  const accounts = live(data.accounts).map((a) => ({ id: a.id, name: a.name || t("Account"), value: num(a.balance) + (flows.get(a.id) ?? 0) }));
  // The current account: the default checking account, else the first one.
  const checkingAcct = live(data.accounts).filter((a) => a.type === "checking").sort((a, b) => Number(b.is_default) - Number(a.is_default))[0];
  const checking = checkingAcct && accounts.find((a) => a.id === checkingAcct.id);
  const others = accounts.filter((a) => a.id !== checking?.id);
  const [fixing, setFixing] = useState<string | null>(null);
  // The days: kept up, still open (pickable), and through which day now.
  const ckDays = checkinDays(data.achievements ?? []);
  const open = openDays(ckDays, now);
  const [through, setThrough] = useState<string | null>(null);
  const upTo = through && open.includes(through) ? through : open[open.length - 1] ?? dayKey(now);
  const counted = new Set([...live(data.activityDays ?? []).map((a) => a.day.slice(0, 10)), ...coveredDays(ckDays)]);
  const newDays = open.filter((d) => d <= upTo && !counted.has(d)).length;
  // The bonus once a day: a second check-in the same day (through the 3rd,
  // then through the 4th) brings only its day points. Taking one back and
  // doing it again takes its points back first, so nothing is counted twice.
  const bonusToday = (data.achievements ?? []).some((a) => !a.deleted_at && a.code.startsWith(CHECKIN_PREFIX) && dayKey(new Date(a.earned_at)) === dayKey(now));
  const bonus = bonusToday ? 0 : CHECKIN_POINTS;
  const earn = bonus + newDays * POINTS.activeDay;
  const upToDate = new Date(Number(upTo.slice(0, 4)), Number(upTo.slice(5, 7)) - 1, Number(upTo.slice(8, 10)));
  const quickAdd = () => window.dispatchEvent(new Event("pf-quick-add"));
  // The latest bookings of a kind, newest first, so you see at a glance
  // whether you're caught up; those since the last check-in stand out.
  const catName = new Map(live(data.categories).map((c) => [c.id, c.name]));
  const from = state.last ? dayKey(state.last) : "";
  // Everything since the last check-in (at least the latest five, at most
  // forty); the list scrolls inside the card (Bart, 20 Nov: 9 booked, 5 shown).
  const latest = (type: "expense" | "income") => {
    const all = live(data.transactions)
      .filter((x) => x.type === type && new Date(x.date) <= now)
      .sort((a, b) => b.date.localeCompare(a.date));
    const fresh = all.filter((x) => x.date.slice(0, 10) > from).length;
    return all.slice(0, Math.min(Math.max(5, fresh), 40));
  };
  const recentList = (type: "expense" | "income") => {
    const rows = latest(type);
    if (!rows.length) return null;
    return (
      <ul className="pf-ck-recent" aria-label={type === "expense" ? t("Latest expenses") : t("Latest income")}>
        {rows.map((x) => (
          <li key={x.id} data-new={x.date.slice(0, 10) > from}>
            {/* Tap a booking to change or remove it (Bart, 2 Dec). */}
            <button type="button" className="pf-ck-recent-row" title={t("Edit transaction")} onClick={(e) => openTransactionEditor(x, e.currentTarget)}>
              <span className="pf-ck-recent-date">{shortDate(new Date(x.date))}</span>
              <span className="pf-ck-recent-name">{x.note?.trim() || (x.category_id && catName.get(x.category_id)) || (type === "expense" ? t("Expense") : t("Income"))}</span>
              <b className="pf-rounded">{money(num(x.amount), currency)}</b>
            </button>
          </li>
        ))}
      </ul>
    );
  };
  // Other balances are checked and corrected right here, not on another tab.
  const [editAccts, setEditAccts] = useState<Record<string, string> | null>(null);

  // Tick a card and move on (the saves below run before `items` exists, so
  // this one doesn't clamp; the last card simply opens the summary).
  const advance = (id: string) => {
    setTicked((s) => ({ ...s, [id]: true }));
    setAt((x) => x + 1);
  };
  async function saveAccts() {
    if (!editAccts) return;
    const list = live(data.accounts);
    for (const [id, raw0] of Object.entries(editAccts)) {
      const a = list.find((x) => x.id === id), shown = accounts.find((x) => x.id === id);
      if (!a || !shown) continue;
      const raw = raw0.trim().replace(/\s|€/g, ""), v0 = parseNumber(raw.replace(/^[-−]/, ""));
      if (v0 === null) continue;
      const v = /^[-−]/.test(raw) ? -v0 : v0;
      if (Math.abs(v - shown.value) < 0.005) continue;
      await saveAccount({ id: a.id, name: a.name, type: a.type, balance: v - (flows.get(a.id) ?? 0) }).catch((e: Error) => alert(e.message));
    }
    setEditAccts(null);
    advance("accounts");
  }
  async function fixBalance() {
    if (!checkingAcct || fixing === null) return;
    const raw = fixing.trim().replace(/\s|€/g, "");
    const v0 = parseNumber(raw.replace(/^[-−]/, ""));
    if (v0 === null) return;
    const v = /^[-−]/.test(raw) ? -v0 : v0;
    setFixing(null);
    // The typed amount is today's balance: store its 1 January value.
    await saveAccount({ id: checkingAcct.id, name: checkingAcct.name, type: checkingAcct.type, balance: v - (flows.get(checkingAcct.id) ?? 0) }).catch((e: Error) => alert(e.message));
    advance("checking");
  }
  const items: Item[] = [
    {
      id: "expenses",
      kicker: t("Expenses"),
      title: t("All expenses entered"),
      big: <Count value={since.expenses} />,
      hint: since.expenses === 1 ? t("1 expense entered {since}", { since: sinceText }) : t("{n} expenses entered {since}", { n: since.expenses, since: sinceText }),
      bg: "linear-gradient(160deg, #8f1d4a 0%, #3d1027 55%, #0d0d14 100%)",
      action: <button type="button" className="pf-ck-alt" onClick={quickAdd}>{t("Add expense")}</button>,
      extra: recentList("expense"),
    },
    {
      id: "income",
      kicker: t("Income"),
      title: t("All income entered"),
      big: <Count value={since.income} />,
      hint: since.income === 1 ? t("1 income entered {since}", { since: sinceText }) : t("{n} incomes entered {since}", { n: since.income, since: sinceText }),
      bg: "linear-gradient(160deg, #0f5c4a 0%, #0b2c26 55%, #0d0d14 100%)",
      action: <button type="button" className="pf-ck-alt" onClick={quickAdd}>{t("Add income")}</button>,
      extra: recentList("income"),
    },
    ...(checking ? [{
      id: "checking",
      kicker: checking.name,
      title: t("Current account balance still right?"),
      big: fixing === null ? <Count value={checking.value} currency={currency} /> : (
        <form className="pf-ck-fix" onSubmit={(e) => { e.preventDefault(); fixBalance(); }}>
          <input autoFocus inputMode="decimal" aria-label={t("Balance at the bank")} value={fixing} onChange={(e) => setFixing(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setFixing(null); }} />
          <button type="submit" className="pf-ck-yes">{t("Save")}</button>
        </form>
      ),
      hint: fixing === null ? t("In the app. Does your bank say the same?") : t("Type the balance your bank shows."),
      bg: "linear-gradient(160deg, #10427f 0%, #0c2340 55%, #0d0d14 100%)",
      action: fixing === null ? <button type="button" className="pf-ck-alt" onClick={() => setFixing(checking.value.toFixed(2).replace(".", ","))}>{t("Correct")}</button> : null,
    }] : []),
    {
      id: "accounts",
      kicker: t("Accounts"),
      title: checking && others.length ? t("Other balances match the bank") : t("Account balances match the bank"),
      big: (checking ? others : accounts).length ? (
        <form className="pf-ck-accts" onSubmit={(e) => { e.preventDefault(); void saveAccts(); }}>
          {(checking ? others : accounts).map((a) => (
            <span key={a.id}>
              <span>{a.name}</span>
              {editAccts ? (
                <input inputMode="decimal" aria-label={t("Balance of {name} at the bank", { name: a.name })} value={editAccts[a.id] ?? ""} onChange={(e) => setEditAccts({ ...editAccts, [a.id]: e.target.value })} onKeyDown={(e) => { if (e.key === "Escape") setEditAccts(null); }} />
              ) : (
                <b className="pf-rounded">{money(a.value, currency)}</b>
              )}
            </span>
          ))}
          {editAccts && <button type="submit" className="pf-ck-yes">{t("Save")}</button>}
        </form>
      ) : null,
      hint: editAccts ? t("Type the balances your bank shows; only the ones you change are saved.") : accounts.length ? "" : t("No accounts yet"),
      bg: "linear-gradient(160deg, #6b4a0f 0%, #2e2109 55%, #0d0d14 100%)",
      action: editAccts ? null : <button type="button" className="pf-ck-alt" onClick={() => setEditAccts(Object.fromEntries((checking ? others : accounts).map((a) => [a.id, a.value.toFixed(2).replace(".", ",")])))}>{t("Correct")}</button>,
    },
  ].filter((i) => i.id !== "accounts" || !checking || others.length > 0);

  const n = items.length;
  const all = items.every((i) => ticked[i.id]);
  // A tick can be taken back (Bart, 24 Nov): ticked → untick and stay;
  // not yet → tick and on to the next.
  const tick = (id: string) => {
    if (ticked[id]) { setTicked((s) => ({ ...s, [id]: false })); return; }
    setTicked((s) => ({ ...s, [id]: true }));
    setAt((x) => Math.min(x + 1, n));
  };
  const toggle = (id: string) => setTicked((s) => ({ ...s, [id]: !s[id] }));
  const confirm = async () => {
    if (!all || saving) return;
    setSaving(true);
    try {
      await awardBadges([{ code: `${CHECKIN_PREFIX}${upTo}`, points: bonus }]);
      setJustDone(true);
      setTimeout(() => onDone?.(), 1400);
    } finally {
      setSaving(false);
    }
  };

  const periodName = { daily: t("today"), "twice-weekly": t("this half-week"), weekly: t("this week") }[state.interval];

  if (state.done && !justDone) {
    return (
      <div className="pf-checkin pf-checkin-done">
        {/* The tick unticks: take the check-in back to do it again (an
            expense turned up after all). */}
        <button type="button" className="pf-checkin-undo" title={t("Untick to do it again")} aria-label={t("Untick to do it again")} onClick={() => state.last && undoCheckin(`${CHECKIN_PREFIX}${dayKey(state.last)}`).catch((e: Error) => alert(e.message))}>
          <Check size={13} strokeWidth={3.4} />
        </button>
        <span style={{ flex: 1 }}>
          <b>{t("Books up to date")}</b>
          <span>{t("Checked in {period} · through {date}", { period: periodName, date: shortDate(state.last ?? now) })} · {t("tap the tick to do it again")}</span>
        </span>
        {state.streak > 1 && <span className="pf-checkin-streak"><Flame size={14} /> {state.streak}</span>}
        <DayStrip now={now} covered={new Set(coveredDays(ckDays))} open={[]} upTo={null} />
      </div>
    );
  }

  const item = items[at];
  const go = (k: number) => { setFixing(null); setAt(Math.min(Math.max(k, 0), n)); };
  return (
    <div className="pf-ck">
      <div className="pf-ck-head">
        <b>{t("Bring your books up to date")} <InfoTip id="checkin" /></b>
        <span>
          {state.last ? t("Last check-in {date}", { date: shortDate(state.last) }) : t("No check-in yet")}
          {state.streak > 0 && ` · ${t("{n} in a row", { n: state.streak })}`}
        </span>
      </div>
      <div className="pf-wr-segs pf-ck-segs">
        {[...items.map((i) => i.id), "done"].map((id, k) => (
          <button key={id} type="button" aria-label={k < n ? items[k].title : t("Up to date")} data-state={k === at ? "now" : ticked[id] ? "done" : "next"} onClick={() => go(k)}>
            <i />
          </button>
        ))}
      </div>
      {item ? (
        <div key={item.id} className="pf-wr-card pf-ck-card" style={{ background: item.bg }}>
          <div className="pf-wr-body">
            <span className="pf-wr-kicker">{t("{n} of {total}", { n: at + 1, total: n })} · {item.kicker}</span>
            <h3 className="pf-wr-title">{item.title}</h3>
            {item.big && <div className="pf-ck-big">{item.big}</div>}
            {item.hint && <p className="pf-wr-line pf-wr-dim">{item.hint}</p>}
            {item.extra}
          </div>
          <div className="pf-ck-actions">
            {at > 0 && <button type="button" className="pf-ck-back" aria-label={t("Previous")} onClick={() => go(at - 1)}><ChevronLeft size={18} /></button>}
            {item.action}
            {fixing === null && !(item.id === "accounts" && editAccts) && (
              <button type="button" className="pf-ck-yes" data-on={!!ticked[item.id]} title={ticked[item.id] ? t("Untick to do it again") : undefined} onClick={() => tick(item.id)}>
                <Check size={16} strokeWidth={3} /> {t("Yes, that's right")}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div key="done" className="pf-wr-card pf-ck-card" data-done={justDone} style={{ background: "linear-gradient(160deg, #3b1d8f 0%, #1a1240 55%, #0d0d14 100%)" }}>
          <div className="pf-wr-body">
            <span className="pf-wr-kicker">{t("Check-in")}</span>
            <h3 className="pf-wr-title">{justDone ? t("Books up to date") : all ? t("All set.") : t("Almost there.")}</h3>
            <div className="pf-ck-days-wrap">
              <span className="pf-wr-dim">{t("Up to date through which day?")}</span>
              <DayStrip now={now} covered={new Set(justDone ? [...coveredDays(ckDays), ...open.filter((d) => d <= upTo)] : coveredDays(ckDays))} open={justDone ? [] : open} upTo={upTo} onPick={setThrough} />
              {!justDone && newDays > 0 && <span className="pf-wr-dim" style={{ fontSize: "0.78rem" }}>{t("+{n} points for {days} days kept up", { n: newDays * POINTS.activeDay, days: newDays })}</span>}
            </div>
            <div className="pf-ck-list">
              {items.map((i, k) => (
                <div key={i.id} className="pf-ck-row" data-on={!!ticked[i.id]}>
                  {/* The tick itself ticks or unticks; the title goes back to the question. */}
                  <button type="button" className="pf-ck-dot" role="checkbox" aria-checked={!!ticked[i.id]} aria-label={i.title} title={ticked[i.id] ? t("Untick to do it again") : undefined} onClick={() => toggle(i.id)}>
                    <Check size={12} strokeWidth={3.4} />
                  </button>
                  <button type="button" className="pf-ck-rowtitle" onClick={() => go(k)}>{i.title}</button>
                </div>
              ))}
            </div>
          </div>
          <div className="pf-ck-actions">
            <button type="button" className="pf-ck-back" aria-label={t("Previous")} onClick={() => go(n - 1)}><ChevronLeft size={18} /></button>
            <button type="button" className="pf-checkin-go" disabled={!all || saving || justDone} onClick={confirm}>
              {justDone ? <><CircleCheck size={16} /> {t("+{n} points", { n: earn })}</> : t("Up to date through {date} · +{n} points", { date: shortDate(upToDate), n: earn })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** This month's days in a row: kept up (green, ticked), still open (since
 *  the last check-in — tap one to be up to date through it; those up to it
 *  light up), and the days ahead (dim). Open days from last month show as
 *  a count before the 1st. */
function DayStrip({ now, covered, open, upTo, onPick }: { now: Date; covered: Set<string>; open: string[]; upTo: string | null; onPick?: (day: string) => void }) {
  const y = now.getFullYear(), m = now.getMonth();
  const n = new Date(y, m + 1, 0).getDate();
  const today = dayKey(now);
  const openSet = new Set(open);
  const earlier = open.filter((d) => d < dayKey(new Date(y, m, 1)) && (!upTo || d <= upTo)).length;
  const wd = (d: Date) => d.toLocaleDateString(intlLocale(), { weekday: "narrow" });
  return (
    <div className="pf-ck-days" role="group" aria-label={t("Days kept up")}>
      {earlier > 0 && <span className="pf-ck-day" data-state="pick" title={t("{n} days last month", { n: earlier })}><i>+{earlier}</i><b>…</b></span>}
      {Array.from({ length: n }, (_, k) => {
        const d = new Date(y, m, k + 1), key = dayKey(d);
        const state = covered.has(key) ? "done" : openSet.has(key) ? (upTo && key <= upTo ? "pick" : "open") : key > today ? "ahead" : "missed";
        const label = d.toLocaleDateString(intlLocale(), { weekday: "long", day: "numeric", month: "long" });
        return openSet.has(key) && onPick ? (
          <button key={key} type="button" className="pf-ck-day" data-state={state} data-today={key === today || undefined} aria-label={label} aria-pressed={state === "pick"} onClick={() => onPick(key)} style={{ ["--k" as string]: k }}>
            <i>{wd(d)}</i><b>{k + 1}</b>
          </button>
        ) : (
          <span key={key} className="pf-ck-day" data-state={state} data-today={key === today || undefined} title={label} style={{ ["--k" as string]: k }}>
            <i>{wd(d)}</i><b>{state === "done" ? <Check size={11} strokeWidth={3.4} /> : k + 1}</b>
          </span>
        );
      })}
    </div>
  );
}

/** A figure that counts up as its card comes in. */
function Count({ value, currency }: { value: number; currency?: string }) {
  const [v] = useTween([value], 900);
  return <span className="pf-rounded">{currency ? money(v, currency) : Math.round(v)}</span>;
}
