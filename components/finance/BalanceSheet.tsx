"use client";

import InfoTip from "./InfoTip";

import { t } from "@/lib/i18n";
import { Banknote, Check, ChevronRight, CreditCard, Landmark, Pencil, PiggyBank, Plus, TrendingUp, X } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useFlip } from "@/lib/useFlip";
import Segmented from "./Segmented";
import type { BalanceLine, balanceSheet } from "@/lib/finance/calc";
import { money } from "@/lib/finance/format";
import { useTickerNow } from "@/lib/motion";
import LiveAmount from "./LiveAmount";

// The balance sheet in two forms, shared by the Balance page and the
// dashboard card:
//   BalanceBars  — compact: what you own as one bar, what you owe plus
//                  your equity as a second bar of the same length (they
//                  always balance), equity in the headline with its change
//                  since the previous month.
//   BalanceTable — full: the two columns of the spreadsheet, Assets left,
//                  Liabilities + Equity right, equal totals with a ✓. On the
//                  Balance page the user's own posts are editable in place.

export type Sheet = ReturnType<typeof balanceSheet>;

// Cyan belongs to equity alone. The calculated asset lines keep one colour
// each wherever they sit (home indigo, accounts green, investments purple…);
// the user's own posts take the rest of the palette — no blues, so nothing
// reads as equity.
const AUTO_ASSET: [RegExp, string][] = [
  [/^property-/, "#5e5ce6"],
  [/^accounts$/, "#30d158"],
  [/^pending$/, "#66d4cf"],
  [/^investments$/, "#bf5af2"],
  [/^prepaid$/, "#d4af37"],
  [/^spread$/, "#a2845e"],
  [/^receivable$/, "#e8c547"],
];
const ASSET_COLORS = ["#a3e635", "#fb923c", "#c69c6d", "#da8fff", "#8e8e93", "#f472b6"];
const DEBT_COLORS = ["#ff453a", "#ff9f0a", "#ff375f", "#ffd60a", "#ac8e68", "#ff6961", "#e5484d"];
export const EQUITY = "#40c8e0";

function colorFor(side: "asset" | "debt", i: number, id?: string) {
  if (side === "debt") return DEBT_COLORS[i % DEBT_COLORS.length];
  const auto = id ? AUTO_ASSET.find(([re]) => re.test(id)) : undefined;
  return auto ? auto[1] : ASSET_COLORS[i % ASSET_COLORS.length];
}

/** The colour of every post in a sheet, as the bars draw it (by position
 *  among the positive posts per side), so other charts can match. */
export function balanceColors(sheet: Sheet) {
  const m = new Map<string, string>();
  sheet.assets.filter((l) => l.value > 0).forEach((l, i) => m.set(l.id, colorFor("asset", i, l.id)));
  sheet.liabilities.filter((l) => l.value > 0).forEach((l, i) => m.set(l.id, colorFor("debt", i)));
  m.set("equity", EQUITY);
  return m;
}

/** Change against the previous month, or null when there's nothing to compare. */
function delta(line: BalanceLine, prev: BalanceLine[] | undefined) {
  const before = prev?.find((p) => p.id === line.id);
  if (!before) return null;
  const d = line.value - before.value;
  return Math.abs(d) < 0.005 ? null : d;
}

export function BalanceBars({
  sheet,
  prev,
  currency,
  label,
  header = true,
  legend: showLegend = true,
  vertical = false,
  picked = null,
  onPick,
  liveDelta,
}: {
  sheet: Sheet;
  prev?: Sheet;
  currency: string;
  label?: string;
  /** The equity headline (off where the page shows its own). */
  header?: boolean;
  /** Names and amounts under the bars (off where the table follows). */
  legend?: boolean;
  /** Two upright columns side by side with the legend beside them (compact
   *  dashboard card), like a balance sheet drawn as two stacks. */
  vertical?: boolean;
  /** A post picked elsewhere (the 2D view): it stays lit. */
  picked?: string | null;
  /** Clicking a segment picks that post (side: assets or debt + equity). */
  onPick?: (id: string, side: "assets" | "funding") => void;
  /** Today's sheet: equity's live move since load, so it ticks. */
  liveDelta?: (at: number) => number;
}) {
  const tick = useTickerNow(!!liveDelta && sheet.isCurrent);
  const liveEquity = sheet.equity + (liveDelta && sheet.isCurrent ? liveDelta(tick) : 0);
  const equityNode = (size: string) =>
    liveDelta && sheet.isCurrent ? <LiveAmount value={liveEquity} currency={currency} size={size} /> : money(sheet.equity, currency);
  const [hover, setHover] = useState<{ name: string; value: number; color: string } | null>(null);
  const total = Math.max(sheet.totalAssets, sheet.totalDebt + Math.max(sheet.equity, 0), 1);
  const assets = sheet.assets.filter((l) => l.value > 0);
  const right = [
    ...sheet.liabilities.filter((l) => l.value > 0).map((l, i) => ({ ...l, color: colorFor("debt", i) })),
    ...(sheet.equity > 0 ? [{ id: "equity", name: t("Equity"), value: sheet.equity, kind: "auto" as const, color: EQUITY }] : []),
  ];
  const eqDelta = prev ? sheet.equity - prev.equity : null;
  const shown = hover;

  const assetLines = assets.map((l, i) => ({ ...l, color: colorFor("asset", i, l.id) }));
  const debtLines = right.filter((l) => l.id !== "equity");
  const legend = (lines: (BalanceLine & { color: string })[], title: string, total: number, max = Infinity) => (
    <div className="pf-bal-legend">
      <div className="pf-bal-legend-head">
        <span>{title}</span>
        <b className="pf-rounded">{money(total, currency)}</b>
      </div>
      {[...lines].sort((a, b) => (max < Infinity ? b.value - a.value : 0)).slice(0, max).map((l) => (
        <div
          key={l.id}
          className="pf-bal-legend-row"
          data-lit={hover?.name === l.name}
          onMouseEnter={() => setHover({ name: l.name, value: l.value, color: l.color })}
          onMouseLeave={() => setHover(null)}
        >
          <span className="pf-bal-dot" style={{ background: l.color }} />
          <span className="pf-bal-name">{l.name}</span>
          <span className="pf-rounded">{money(l.value, currency)}</span>
        </div>
      ))}
      {lines.length > max && <div className="pf-bal-legend-more">{t("+{n} more", { n: lines.length - max })}</div>}
    </div>
  );

  const row = (lines: (BalanceLine & { color: string })[], side: string) => (
    <div className="pf-bal-bar" data-vertical={vertical} data-pickable={!!onPick} aria-label={side} onMouseLeave={() => setHover(null)}>
      {lines.map((l, i) => (
        <span
          key={l.id}
          className="pf-bal-seg"
          data-equity={l.id === "equity"}
          data-lit={hover ? hover.name === l.name : picked === l.id}
          onClick={onPick ? () => onPick(l.id, lines === assetLines ? "assets" : "funding") : undefined}
          title={`${l.name} ${money(l.value, currency)}`}
          style={{ flexBasis: `${(l.value / total) * 100}%`, background: l.color, animationDelay: `${(vertical ? 200 : 0) + i * 60}ms` }}
          onMouseEnter={() => setHover({ name: l.name, value: l.value, color: l.color })}
        />
      ))}
    </div>
  );

  if (vertical) {
    return (
      <div className="pf-bal-v">
        <div className="pf-bal-v-cols">
          <div className="pf-bal-v-col">
            {row(assetLines, t("Assets"))}
            <span className="pf-bal-side">{t("Assets")}</span>
          </div>
          <div className="pf-bal-v-col">
            {row(right, t("Liabilities and equity"))}
            <span className="pf-bal-side">{t("Debt + equity")}</span>
          </div>
        </div>
        <div style={{ display: "grid", gap: 10, alignContent: "start", minWidth: 0 }}>
          <div>
            <div style={{ fontSize: "0.72rem", color: "var(--pf-ink-2)" }}>{t("Equity")}{label ? ` · ${label}` : ""}</div>
            <div className="pf-rounded" style={{ fontSize: "1.5rem", fontWeight: 700, color: sheet.equity >= 0 ? EQUITY : "var(--pf-red)" }}>{equityNode("1em")}</div>
            {eqDelta !== null && Math.abs(eqDelta) >= 0.005 && (
              <div style={{ fontSize: "0.68rem", color: eqDelta >= 0 ? "var(--pf-green)" : "var(--pf-red)" }}>{t("{amount} since last month", { amount: money(eqDelta, currency, { signed: true }) })}</div>
            )}
          </div>
          <div className="pf-bal-t">
            <div className="pf-bal-t-side">
              {legend(assetLines, t("Assets"), sheet.totalAssets, 5)}
              <div className="pf-bal-t-total">
                <span>{t("Total")}</span>
                <b className="pf-rounded">{money(sheet.totalAssets, currency)}</b>
              </div>
            </div>
            <div className="pf-bal-t-side">
              {debtLines.length > 0 ? (
                legend(debtLines, t("Liabilities"), sheet.totalDebt, 4)
              ) : (
                <div className="pf-bal-legend">
                  <div className="pf-bal-legend-head">
                    <span>{t("Liabilities")}</span>
                    <b className="pf-rounded">{money(0, currency)}</b>
                  </div>
                  <span style={{ fontSize: "0.75rem", color: "var(--pf-ink-3)" }}>
                    {t("No debts entered.")}{" "}
                    <a href="/app/balance" style={{ color: "var(--pf-brand-b)" }}>{t("Add a loan or mortgage")}</a>
                  </span>
                </div>
              )}
              <div
                className="pf-bal-legend-row pf-bal-t-equity"
                data-lit={hover?.name === t("Equity")}
                onMouseEnter={() => setHover({ name: t("Equity"), value: sheet.equity, color: EQUITY })}
                onMouseLeave={() => setHover(null)}
              >
                <span className="pf-bal-dot" style={{ background: EQUITY }} />
                <span className="pf-bal-name">{t("Equity")}</span>
                <span className="pf-rounded" style={{ color: sheet.equity >= 0 ? EQUITY : "var(--pf-red)" }}>{money(sheet.equity, currency)}</span>
              </div>
              <div className="pf-bal-t-total">
                <span>{t("Total")}</span>
                <b className="pf-rounded">{money(sheet.totalDebt + sheet.equity, currency)}</b>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: header ? "space-between" : "flex-end", alignItems: "baseline", gap: 12, flexWrap: "wrap", minHeight: 18 }}>
        {header && (
          <div>
            <div style={{ fontSize: "0.75rem", color: "var(--pf-ink-2)" }}>{t("Equity")}{label ? ` · ${label}` : ""}</div>
            <div className="pf-rounded" style={{ fontSize: "1.6rem", fontWeight: 700, color: sheet.equity >= 0 ? EQUITY : "var(--pf-red)" }}>
              {money(sheet.equity, currency)}
            </div>
            {eqDelta !== null && Math.abs(eqDelta) >= 0.005 && (
              <div style={{ fontSize: "0.7rem", color: eqDelta >= 0 ? "var(--pf-green)" : "var(--pf-red)" }}>{t("{amount} since last month", { amount: money(eqDelta, currency, { signed: true }) })}</div>
            )}
          </div>
        )}
        <span key={shown?.name ?? "idle"} className="pf-readout" style={{ fontSize: "0.75rem", color: "var(--pf-ink-2)", textAlign: "right" }}>
          {shown ? (
            <>
              <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 2, background: shown.color, marginRight: 6 }} />
              {shown.name} · <b style={{ color: "var(--pf-ink)" }}>{money(shown.value, currency)}</b> · {Math.round((shown.value / Math.max(sheet.totalAssets, 1)) * 100)}%
            </>
          ) : (
            <>
              {t("Own")} <b style={{ color: "var(--pf-ink)" }}>{money(sheet.totalAssets, currency)}</b> {t("· owe")} <b style={{ color: "var(--pf-ink)" }}>{money(sheet.totalDebt, currency)}</b>
            </>
          )}
        </span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 10px", alignItems: "center" }}>
        <span className="pf-bal-side">{t("Assets")}</span>
        {row(assetLines, t("Assets"))}
        <span className="pf-bal-side">{t("Debt + equity")}</span>
        {row(right, t("Liabilities and equity"))}
      </div>
      {showLegend && (
        <div className="pf-bal-legends">
          {legend(assetLines, t("Assets"), sheet.totalAssets)}
          {legend(debtLines, t("Liabilities"), sheet.totalDebt)}
        </div>
      )}
    </div>
  );
}

type Edit = {
  onValue: (id: string, value: number) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onAdd: (side: "asset" | "liability") => void;
  /** An account's balance at this sheet's moment was typed; `opening` is
   *  the 1 January balance that gives it. */
  onAccount?: (accountId: string, opening: number) => void;
  /** An open advance: open it in the editor, or mark it paid back. */
  onAdvance?: (id: string, action: "open" | "repaid", origin: Element | null) => void;
  /** Income still to receive: it came in on this account. */
  onReceive?: (id: string, accountId: string) => void;
  /** Accounts to receive onto: the current account first. */
  accounts?: { id: string; name: string; type: string; is_default: boolean }[];
  /** A new account (to pay with or save on), with its balance today. */
  onAddAccount?: (a: { name: string; type: AccountKind; balance: number }) => void;
  /** An account's name or kind changed (Bart, 2 Dec). */
  onEditAccount?: (id: string, a: { name: string; type: AccountKind }) => void;
  /** A closed account: it leaves the sheet, its bookings stay. */
  onRemoveAccount?: (id: string) => void;
  /** Bookings on each account (for the remove note). */
  accountBookings?: Record<string, number>;
};

type AccountKind = "checking" | "savings" | "credit" | "cash" | "investment";
const KIND_LABEL: Record<AccountKind, string> = { checking: "Current account", savings: "Savings account", credit: "Credit card", cash: "Cash", investment: "Investment account" };
const KIND_ICON: Record<AccountKind, typeof Landmark> = { checking: Landmark, savings: PiggyBank, credit: CreditCard, cash: Banknote, investment: TrendingUp };
/** Kinds offered for a new account; an investment account is only kept when it is one. */
const NEW_KINDS: AccountKind[] = ["checking", "savings", "credit", "cash"];

/** At the end of the unfolded Accounts: a grey "+ Add account" that opens a
 *  small form — kind, name, balance today. A card or cash then shows up under
 *  "Paid with" when booking an expense. */
function AddAccount({ i, open, currency, onAdd }: { i: number; open: boolean; currency: string; onAdd: NonNullable<Edit["onAddAccount"]> }) {
  const [editing, setEditing] = useState(false);
  const [type, setType] = useState<AccountKind>("checking");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const close = () => { setEditing(false); setName(""); setAmount(""); setType("checking"); };
  const save = () => {
    onAdd({ name: name.trim() || t(KIND_LABEL[type]), type, balance: parseAmount(amount) ?? 0 });
    close();
  };
  if (!editing) {
    return (
      <div className="pf-bal-part pf-bal-part-add" style={{ ["--i" as string]: i }}>
        <button type="button" className="pf-bal-add" tabIndex={open ? 0 : -1} onClick={() => setEditing(true)}>
          <Plus size={13} /> {t("Add account")}
        </button>
      </div>
    );
  }
  return (
    <div className="pf-bal-part pf-bal-acc-form" style={{ ["--i" as string]: i }}>
      <div className="pf-bal-acc-kinds" role="radiogroup" aria-label={t("Type")}>
        {NEW_KINDS.map((k) => {
          const Icon = KIND_ICON[k];
          return (
            <button key={k} type="button" role="radio" aria-checked={type === k} className="pf-chip pf-acct-chip" aria-pressed={type === k} onClick={() => setType(k)}>
              <span className="pf-acct-icon" data-type={k}><Icon size={13} strokeWidth={2.4} /></span>
              {t(KIND_LABEL[k])}
            </button>
          );
        })}
      </div>
      <div className="pf-bal-acc-fields">
        <input className="pf-input" autoFocus placeholder={t(KIND_LABEL[type])} aria-label={t("Account name")} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") close(); }} />
        <input className="pf-input pf-rounded" inputMode="decimal" placeholder={money(0, currency)} aria-label={t("Balance today")} value={amount} onChange={(e) => setAmount(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") close(); }} />
      </div>
      {type === "credit" && <small className="pf-bal-acc-hint">{t("Still to pay on the card? Enter it as a minus amount.")}</small>}
      <div className="pf-bal-acc-actions">
        <button type="button" className="pf-button" onClick={save}>{t("Add")}</button>
        <button type="button" className="pf-chip" onClick={close}>{t("Cancel")}</button>
      </div>
    </div>
  );
}

/** Change an account in place: kind and name, or remove it (two taps).
 *  The balance stays editable on the row itself. */
function EditAccount({ i, account, bookings, onSave, onRemove, onClose }: {
  i: number;
  account: { id: string; name: string; type: string; is_default: boolean };
  bookings: number;
  onSave: (a: { name: string; type: AccountKind }) => void;
  onRemove?: () => void;
  onClose: () => void;
}) {
  const start = (account.type in KIND_LABEL ? account.type : "checking") as AccountKind;
  const [type, setType] = useState<AccountKind>(start);
  const [name, setName] = useState(account.name);
  const [confirm, setConfirm] = useState(false);
  const kinds = start === "investment" ? [...NEW_KINDS, "investment" as const] : NEW_KINDS;
  const save = () => { onSave({ name: name.trim() || t(KIND_LABEL[type]), type }); onClose(); };
  return (
    <div className="pf-bal-part pf-bal-acc-form" style={{ ["--i" as string]: i }}>
      <div className="pf-bal-acc-kinds" role="radiogroup" aria-label={t("Type")}>
        {kinds.map((k) => {
          const Icon = KIND_ICON[k];
          return (
            <button key={k} type="button" role="radio" aria-checked={type === k} className="pf-chip pf-acct-chip" aria-pressed={type === k} onClick={() => setType(k)}>
              <span className="pf-acct-icon" data-type={k}><Icon size={13} strokeWidth={2.4} /></span>
              {t(KIND_LABEL[k])}
            </button>
          );
        })}
      </div>
      <div className="pf-bal-acc-fields" style={{ gridTemplateColumns: "1fr" }}>
        <input className="pf-input" autoFocus aria-label={t("Account name")} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") onClose(); }} />
      </div>
      {confirm && (
        <small className="pf-bal-acc-hint">
          {bookings > 0
            ? t("{n} bookings on it stay in your income and spending; only its balance leaves the balance sheet.", { n: bookings })
            : t("It leaves the balance sheet.")}
        </small>
      )}
      {account.is_default && <small className="pf-bal-acc-hint">{t("Your main account can't be removed")}</small>}
      <div className="pf-bal-acc-actions">
        <button type="button" className="pf-button" onClick={save}>{t("Save")}</button>
        <button type="button" className="pf-chip" onClick={onClose}>{t("Cancel")}</button>
        {onRemove && !account.is_default && (
          <button type="button" className="pf-chip" style={{ marginInlineStart: "auto", color: confirm ? "#fff" : "var(--pf-red)", background: confirm ? "var(--pf-red)" : undefined }}
            onClick={() => (confirm ? (onRemove(), onClose()) : setConfirm(true))}>
            <X size={13} /> {confirm ? t("Tap again to remove this account") : t("Remove account")}
          </button>
        )}
      </div>
    </div>
  );
}

type Order = "own" | "desc" | "asc";

// Auto lines with a Glossary entry (their ⓘ).
const TIP: Record<string, string> = { pending: "pending", receivable: "receivable", advance: "advance", prepaid: "prepaid", spread: "spread", investments: "real", unassigned: "correction" };

/** [since]: the month the grey change compares with ("October"), for its
 *  hover text; without it, "the end of last month". */
export function BalanceTable({ sheet, prev, currency, edit, since }: { sheet: Sheet; prev?: Sheet; currency: string; edit?: Edit; since?: string }) {
  const sinceText = since ? t("Change since the end of {month}", { month: since }) : t("Change since the end of last month");
  const balanced = Math.abs(sheet.totalAssets - (sheet.totalDebt + sheet.equity)) < 0.01;
  // Order of the posts: your own, or by amount either way (kept per browser);
  // switching glides every row to its new place.
  const [order, setOrder] = useState<Order>(() => {
    try {
      const v = localStorage.getItem("pf-balance-order");
      return v === "desc" || v === "asc" ? v : "own";
    } catch {
      return "own";
    }
  });
  const pick = (o: Order) => {
    capture();
    setOrder(o);
    try {
      localStorage.setItem("pf-balance-order", o);
    } catch {}
  };
  const box = useRef<HTMLDivElement>(null);
  const capture = useFlip(box, order);
  const sorted = (lines: BalanceLine[]) => (order === "own" ? lines : [...lines].sort((a, b) => (order === "desc" ? b.value - a.value : a.value - b.value)));
  return (
    <div style={{ display: "grid", gap: 10 }}>
    <div className="pf-bal-sort">
      <Segmented
        size="sm"
        label={t("Order")}
        value={order}
        onChange={pick}
        options={[
          { value: "own", label: t("Own order") },
          { value: "desc", label: t("Largest first") },
          { value: "asc", label: t("Smallest first") },
        ]}
      />
    </div>
    <div className="pf-bal-table" ref={box}>
      <div className="pf-bal-col">
        <h3 className="pf-bal-head">{t("Assets")} <InfoTip id="assets" /></h3>
        {sorted(sheet.assets).map((l) => (
          <div key={l.id} data-flip-key={`a-${l.id}`}>
            <Line line={l} d={delta(l, prev?.assets)} color={colorFor("asset", sheet.assets.filter((a) => a.value > 0).indexOf(l), l.id)} currency={currency} edit={edit} since={sinceText} />
          </div>
        ))}
        {edit && <AddRow onAdd={() => edit.onAdd("asset")} label={t("Add asset")} />}
        <div className="pf-bal-spacer" />
        <Total label={t("Total")} value={sheet.totalAssets} currency={currency} balanced={balanced} />
      </div>
      <div className="pf-bal-col">
        <h3 className="pf-bal-head">{t("Liabilities")} <InfoTip id="liabilities" /></h3>
        {sorted(sheet.liabilities).map((l) => (
          <div key={l.id} data-flip-key={`l-${l.id}`}>
            <Line line={l} d={delta(l, prev?.liabilities)} color={colorFor("debt", sheet.liabilities.filter((a) => a.value > 0).indexOf(l))} currency={currency} edit={edit} since={sinceText} />
          </div>
        ))}
        {edit && <AddRow onAdd={() => edit.onAdd("liability")} label={t("Add liability")} />}
        <div className="pf-bal-subtotal">
          <span>{t("Total liabilities")}</span>
          <span className="pf-rounded">{money(sheet.totalDebt, currency)}</span>
        </div>
        <div className="pf-bal-equity" data-neg={sheet.equity < 0}>
          <span>{t("Equity")} <InfoTip id="equity" /></span>
          <span className="pf-rounded" style={{ color: sheet.equity >= 0 ? EQUITY : "var(--pf-red)" }}>
            {money(sheet.equity, currency)}
            {prev && Math.abs(sheet.equity - prev.equity) >= 0.005 && (
              <small title={sinceText} style={{ color: sheet.equity >= prev.equity ? "var(--pf-green)" : "var(--pf-red)" }}>{money(sheet.equity - prev.equity, currency, { signed: true })}</small>
            )}
          </span>
        </div>
        <div className="pf-bal-spacer" />
        <Total label={t("Total")} value={sheet.totalDebt + sheet.equity} currency={currency} balanced={balanced} />
      </div>
    </div>
    </div>
  );
}

function Total({ label, value, currency, balanced }: { label: string; value: number; currency: string; balanced: boolean }) {
  return (
    <div className="pf-bal-total">
      <span>{label}</span>
      <span className="pf-rounded">
        {money(value, currency)}
        {balanced && (
          <span className="pf-bal-check" title={t("Assets = liabilities + equity")}>
            <Check size={12} strokeWidth={3} />
          </span>
        )}
      </span>
    </div>
  );
}

function Line({ line, d, color, currency, edit, since }: { line: BalanceLine; d: number | null; color: string; currency: string; edit?: Edit; since?: string }) {
  const editable = edit && line.kind === "manual";
  const [open, setOpen] = useState(false);
  const [editingAcct, setEditingAcct] = useState<string | null>(null);
  // Accounts always unfold (with "+ Add account" at the end), even with none yet.
  const addAccount = line.id === "accounts" ? edit?.onAddAccount : undefined;
  const parts = line.parts?.length ? line.parts : addAccount ? [] : null;
  const row = (
    <div
      className="pf-bal-line"
      data-auto={line.kind === "auto"}
      data-folds={!!parts}
      data-open={open}
      title={line.hint}
      role={parts ? "button" : undefined}
      tabIndex={parts ? 0 : undefined}
      aria-expanded={parts ? open : undefined}
      onClick={parts ? () => setOpen((o) => !o) : undefined}
      onKeyDown={parts ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen((o) => !o); } } : undefined}
    >
      <span className="pf-bal-dot" style={{ background: line.value > 0 ? color : "var(--pf-ink-3)" }} />
      {editable ? (
        <TextField className="pf-bal-name" value={line.name} onCommit={(v) => v.trim() && v !== line.name && edit.onRename(line.id, v.trim())} />
      ) : (
        <span className={parts ? "pf-bal-name pf-bal-name-fold" : "pf-bal-name"}>
          {parts ? <span className="pf-bal-name-text">{line.name}</span> : line.name}
          {line.kind === "auto" && <em>{t("auto")}</em>}
          {TIP[line.id] && <InfoTip id={TIP[line.id]} />}
          {parts && <ChevronRight size={14} className="pf-bal-chev" aria-hidden />}
        </span>
      )}
      {/* Always present, so the amount columns line up row to row. */}
      <small className="pf-bal-delta" title={d !== null ? since : undefined}>{d !== null ? money(d, currency, { signed: true }) : ""}</small>
      {editable ? (
        <AmountField value={line.value} currency={currency} onCommit={(v) => v !== line.value && edit.onValue(line.id, v)} />
      ) : (
        <span className="pf-rounded pf-bal-value">{money(line.value, currency)}</span>
      )}
      {editable && (
        <button type="button" className="pf-bal-del" aria-label={`Remove ${line.name}`} onClick={() => edit.onDelete(line.id)}>
          <X size={13} />
        </button>
      )}
    </div>
  );
  if (!parts) return row;
  // Unfolds with a grid-rows 0fr → 1fr transition: the height follows the
  // content, the rows slide in one after another.
  return (
    <div className="pf-bal-fold" data-open={open}>
      {row}
      <div className="pf-bal-parts" aria-hidden={!open}>
        <div>
          {parts.map((p, i) => {
            // A heading (with subtotal) where a new group starts.
            const heading =
              p.group && p.group !== parts[i - 1]?.group ? (
                <div key={`g-${p.group}`} className="pf-bal-group" style={{ ["--i" as string]: i }}>
                  <span>{p.group}</span>
                  <span className="pf-rounded">{money(parts.filter((x) => x.group === p.group).reduce((s, x) => s + x.value, 0), currency)}</span>
                </div>
              ) : null;
            const canTick = (p.advance && !!edit?.onAdvance) || (p.receive && !!edit?.onReceive);
            const acct = line.id === "accounts" && edit?.onEditAccount ? edit.accounts?.find((a) => a.id === p.id) : undefined;
            if (acct && editingAcct === p.id) {
              const form = (
                <EditAccount key={p.id} i={i} account={acct} bookings={edit?.accountBookings?.[p.id] ?? 0}
                  onSave={(a) => edit!.onEditAccount!(p.id, a)}
                  onRemove={edit?.onRemoveAccount ? () => edit.onRemoveAccount!(p.id) : undefined}
                  onClose={() => setEditingAcct(null)} />
              );
              return heading ? [heading, form] : form;
            }
            const body = (
              <>
                <span className="pf-bal-part-name">
                  {canTick && (
                    <ReceiveTick
                      advance={!!p.advance}
                      accounts={edit?.accounts ?? []}
                      tabbable={open}
                      onDone={(accountId) => (p.advance ? edit!.onAdvance!(p.id, "repaid", null) : accountId && edit!.onReceive!(p.id, accountId))}
                    >
                      {p.advance && edit?.onAdvance ? (
                        <button type="button" className="pf-bal-advance-name" tabIndex={open ? 0 : -1} onClick={(e) => edit.onAdvance!(p.id, "open", e.currentTarget)}>
                          {p.name}
                        </button>
                      ) : (
                        p.name
                      )}
                    </ReceiveTick>
                  )}
                  {!canTick && p.name}
                  {acct && (
                    <button type="button" className="pf-bal-acc-edit" tabIndex={open ? 0 : -1} aria-label={t("Edit account")} title={t("Edit account")} onClick={() => setEditingAcct(p.id)}>
                      <Pencil size={12} />
                    </button>
                  )}
                  {p.hint && <span className="pf-bal-part-hint">{p.hint}</span>}
                </span>
                {p.flow != null && edit?.onAccount ? (
                  <AmountField value={p.value} currency={currency} onCommit={(v) => Math.abs(v - p.value) >= 0.005 && edit.onAccount!(p.id, v - p.flow!)} />
                ) : (
                  <span className="pf-rounded" style={{ color: p.value < 0 ? "var(--pf-red)" : undefined }}>
                    {money(p.value, currency)}
                    {p.href && <ChevronRight size={13} className="pf-bal-part-go" aria-hidden />}
                  </span>
                )}
              </>
            );
            const row = p.href ? (
              <Link key={p.id} href={p.href} className="pf-bal-part pf-bal-part-link" style={{ ["--i" as string]: i }} tabIndex={open ? 0 : -1}>
                {body}
              </Link>
            ) : (
              <div key={p.id} className="pf-bal-part" data-edit={p.flow != null && !!edit?.onAccount} data-grouped={!!p.group} style={{ ["--i" as string]: i }}>
                {body}
              </div>
            );
            return heading ? [heading, row] : row;
          })}
          {addAccount && <AddAccount i={parts.length} open={open} currency={currency} onAdd={addAccount} />}
        </div>
      </div>
    </div>
  );
}

function AddRow({ onAdd, label }: { onAdd: () => void; label: string }) {
  return (
    <button type="button" className="pf-bal-add" onClick={onAdd}>
      <Plus size={13} /> {label}
    </button>
  );
}

function TextField({ value, onCommit, className }: { value: string; onCommit: (v: string) => void; className?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      className={`pf-bal-input ${className ?? ""}`}
      value={draft ?? value}
      autoFocus={value === t("New post")}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== null) onCommit(draft);
        setDraft(null);
      }}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
    />
  );
}

/** Shows the formatted amount; on focus the plain number to edit. Accepts
 *  Dutch and English notation (675.000 · 675000,50 · 675,000.50). */
function AmountField({ value, currency, onCommit }: { value: number; currency: string; onCommit: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      className="pf-bal-input pf-bal-value pf-rounded"
      inputMode="decimal"
      value={draft ?? money(value, currency)}
      onFocus={(e) => {
        setDraft(String(Math.round(value * 100) / 100).replace(".", ","));
        requestAnimationFrame(() => e.target.select());
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const v = draft === null ? null : parseAmount(draft);
        if (v !== null) onCommit(v);
        setDraft(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setDraft(null);
          requestAnimationFrame(() => (e.target as HTMLInputElement).blur());
        }
      }}
    />
  );
}

export function parseAmount(text: string): number | null {
  let s = text.replace(/[^\d,.\-]/g, "");
  if (!s) return null;
  if (s.includes(",") && s.includes(".")) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (s.includes(",")) s = /,\d{3}$/.test(s) && (s.match(/,/g)?.length ?? 0) > 1 ? s.replace(/,/g, "") : s.replace(/\./g, "").replace(",", ".");
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

/** A round tick before an amount still to receive: tap it and it fills with
 *  a check. Income then asks which account it came in on (the current
 *  account first, the credit card, or another one) and leaves the list; an
 *  advance is paid back onto the account it left. */
function ReceiveTick({ advance, accounts, tabbable, onDone, children }: { advance: boolean; accounts: { id: string; name: string; type: string; is_default: boolean }[]; tabbable: boolean; onDone: (accountId: string | null) => void; children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  const current = accounts.find((a) => a.is_default) ?? accounts.find((a) => a.type === "checking");
  const card = accounts.find((a) => a.type === "credit");
  const others = accounts.filter((a) => a.id !== current?.id && a.id !== card?.id);
  const finish = (id: string | null) => setTimeout(() => onDone(id), 380);
  return (
    <span className="pf-bal-tickwrap" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        className="pf-bal-tick"
        data-on={on}
        tabIndex={tabbable ? 0 : -1}
        aria-pressed={on}
        title={advance ? t("Paid back — the money is on the account again") : t("Received — choose the account")}
        onClick={() => {
          if (advance) { setOn(true); finish(null); return; }
          setOn((v) => !v);
        }}
      >
        <Check size={11} strokeWidth={3.2} />
      </button>
      <span className="pf-bal-tickname" data-on={on}>{children}</span>
      {on && !advance && (
        <span className="pf-bal-receive">
          <span>{t("Received on")}</span>
          {current && <button type="button" className="pf-chip" onClick={() => finish(current.id)}>{current.name}</button>}
          {card && <button type="button" className="pf-chip" onClick={() => finish(card.id)}>{card.name}</button>}
          {others.length > 0 && (
            <select className="pf-input pf-bal-receive-other" defaultValue="" aria-label={t("Another account")} onChange={(e) => e.target.value && finish(e.target.value)}>
              <option value="" disabled>{t("Other…")}</option>
              {others.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          )}
        </span>
      )}
    </span>
  );
}
