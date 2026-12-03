"use client";

import { t } from "@/lib/i18n";
import { useEffect, useMemo, useRef, useState } from "react";
import { money } from "@/lib/finance/format";
import { holdingSeries, type Quotes } from "@/lib/finance/quotes";
import type { Holding } from "@/lib/finance/types";
import { RANGES, timeLabel, type Range } from "./Portfolio";
import Segmented from "./Segmented";
import { WithYAxis } from "./YAxis";
import { useTween } from "./charts";

// Investments › value per holding: every holding's real value over the
// chosen period, stacked (Amount) or as shares of the whole (Share), with
// the mix as a bar and a list on the right — at "now", or at the moment
// pointed at. Like the Expenses chart. Pointing at a band lights that
// holding up (in the chart and the list). A name in the list switches that
// holding off or on; the stack reshapes smoothly (remembered per browser).

// Neutral colours — no red or green, which would read as loss or gain.
// Bitcoin keeps its orange and gold its gold.
const PALETTE = ["#0a84ff", "#bf5af2", "#64d2ff", "#5e5ce6", "#66d4cf", "#da8fff", "#409cff", "#a2845e", "#7d7aff", "#5ac8fa"];
const MAX_POINTS = 240;

/** `range` is the period the quotes are for; `picked` the one chosen in the
 *  switch (ahead of `range` while its prices load). */
export default function PortfolioMix({ holdings, quotes, currency, range, picked = range, onRange }: { holdings: Holding[]; quotes: Quotes; currency: string; range: Range; picked?: Range; onRange: (r: Range) => void }) {

  // One shared timeline: every moment any price moved (24 h for 1D, thinned
  // out to a few hundred), each holding at its last price by then — nothing
  // before it was bought; at cost without a price.
  const model = useMemo(() => {
    const rows = holdings.map((h) => ({ h, s: holdingSeries(h, quotes, currency), from: Date.parse(h.date_added) || 0, cost: Number(h.cost_basis) || 0 }));
    let times = [...new Set(rows.flatMap((r) => r.s.map((p) => p.t)))].sort((a, b) => a - b);
    if (range === "1d" && times.length) times = times.filter((x) => x >= times[times.length - 1] - 86_400_000);
    if (times.length > MAX_POINTS) {
      const step = (times.length - 1) / (MAX_POINTS - 1);
      times = Array.from({ length: MAX_POINTS }, (_, i) => times[Math.round(i * step)]);
    }
    const lines = rows.map((r) => {
      let j = 0;
      const values = times.map((x) => {
        if (x < r.from) return 0;
        if (!r.s.length) return r.cost;
        while (j + 1 < r.s.length && r.s[j + 1].t <= x) j++;
        return r.s[j].value;
      });
      return { id: r.h.id, name: r.h.name, symbol: r.h.symbol, values };
    });
    // Biggest now at the bottom of the stack.
    lines.sort((a, b) => (b.values[b.values.length - 1] ?? 0) - (a.values[a.values.length - 1] ?? 0));
    let next = 0;
    const colored = lines.map((l) => ({ ...l, color: /^BTC/i.test(l.symbol) ? "#f7931a" : /^(XAU|GC=F)/i.test(l.symbol) ? "#d4af37" : PALETTE[next++ % PALETTE.length] }));
    return { times, lines: colored };
  }, [holdings, quotes, currency, range]);

  const { times, lines } = model;
  return (
    <MixChart
      title={t("Value per holding")}
      right={<Segmented options={RANGES.map((r) => ({ value: r.value, label: t(r.label) }))} value={picked} onChange={onRange} label={t("Period")} />}
      times={times}
      lines={lines}
      currency={currency}
      labelAt={(k) => timeLabel(times[k], range)}
      nowLabel={t("Now")}
      nowPrefix={t(RANGES.find((r) => r.value === range)?.label ?? "")}
      storageKey="pf-mix-hidden"
    />
  );
}

export type MixLine = { id: string; name: string; color: string; values: number[] };

/** The stacked "value per …" chart with the mix on the right — shared by
 *  Investments › Value per holding and Balance sheet › Balance over time:
 *  Amount (stacked) or Share %, a bar + list on the right at "now" or the
 *  moment pointed at, pointing at a band lights it up, a name in the list
 *  switches it off or on (the stack reshapes smoothly; remembered per
 *  browser under `storageKey`). `lines` bottom up. */
export function MixChart({
  title, right, times, lines, currency, labelAt, nowLabel, nowPrefix, xTicks, storageKey, lit: litProp, onPick, note, futureFrom, footer, sideHead, rowExtra, sideFoot, toneOf, ghost,
}: {
  title: string;
  right?: React.ReactNode;
  times: number[];
  lines: MixLine[];
  currency: string;
  labelAt: (k: number) => string;
  nowLabel: string;
  nowPrefix?: string;
  xTicks?: { t: number; label: string }[];
  storageKey: string;
  /** Lit from outside (e.g. a picked post). */
  lit?: string | null;
  /** A band was clicked. */
  onPick?: (id: string) => void;
  note?: string;
  /** From this moment on the bands are a forecast: drawn fainter, behind a
   *  dashed "today" line. */
  futureFrom?: number;
  /** Below the chart, inside the card. */
  footer?: React.ReactNode;
  /** In place of the label and total above the list. */
  sideHead?: React.ReactNode;
  /** Under a line's row in the list (e.g. its budget slider). */
  rowExtra?: (id: string) => React.ReactNode;
  /** Below the list. */
  sideFoot?: React.ReactNode;
  /** Colours a line's amount in the list: green (less), red (more). */
  toneOf?: (id: string) => "good" | "bad" | undefined;
  /** The same lines as they were (e.g. before budgets were slid): their
   *  total as a dashed line, the gap to today's total shaded green (less)
   *  or red (more). Amount view only. */
  ghost?: MixLine[];
}) {
  const [mode, setMode] = useState<"amount" | "share">("amount");
  const [hover, setHover] = useState<number | null>(null);
  const [litOwn, setLit] = useState<string | null>(null);
  const lit = litOwn ?? litProp ?? null;
  const t0 = times[0] ?? 0, t1 = times[times.length - 1] ?? 1;

  // Holdings switched off (by id), remembered in this browser. Each line's
  // weight glides between 1 and 0, so the stack reshapes instead of jumping.
  const [hidden, setHidden] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem(storageKey) ?? "[]") as string[]);
    } catch {
      return new Set();
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify([...hidden]));
    } catch {}
  }, [hidden, storageKey]);
  const toggle = (id: string) => setHidden((h) => {
    const next = new Set(h);
    if (next.has(id)) next.delete(id);
    else if (lines.some((l) => l.id !== id && !next.has(l.id))) next.add(id); // keep one on
    return next;
  });
  const targetW = lines.map((l) => (hidden.has(l.id) ? 0 : 1));
  const weights = useTween(targetW, 480);
  const wOf = (i: number) => weights[i] ?? targetW[i];
  const totals = times.map((_, k) => lines.reduce((s, l, i) => s + l.values[k] * wOf(i), 0));
  const targetTotals = times.map((_, k) => lines.reduce((s, l, i) => s + l.values[k] * targetW[i], 0));

  // The chart is as tall as the list beside it (wide screens).
  const side = useRef<HTMLDivElement>(null);
  const [sideH, setSideH] = useState(0);
  useEffect(() => {
    const el = side.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSideH(window.matchMedia("(max-width: 860px)").matches ? 0 : el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ghostPeak = ghost ? Math.max(...times.map((_, k) => lines.reduce((t, l, i) => t + (ghost.find((g) => g.id === l.id)?.values[k] ?? l.values[k]) * targetW[i], 0))) : 0;
  const peak = Math.max(1, ...targetTotals, mode === "amount" ? ghostPeak : 0);
  const [max] = useTween([mode === "share" ? 1 : niceMax(peak)], 480);
  if (times.length < 2) return null;

  const v0 = t0, v1 = t1;
  const W = 600, H = Math.max(220, sideH - 22);
  const x = (tt: number) => ((tt - v0) / Math.max(v1 - v0, 1)) * W;
  const y = (v: number) => H - (v / max) * H;
  const value = (l: (typeof lines)[number], k: number) => {
    const v = l.values[k] * wOf(lines.indexOf(l));
    return mode === "share" ? (totals[k] ? v / totals[k] : 0) : v;
  };

  // Stacked bands, bottom up.
  const k0 = Math.max(0, times.findIndex((tt) => tt >= v0) - 1);
  const k1n = times.findIndex((tt) => tt > v1);
  const ks = Array.from({ length: (k1n < 0 ? times.length : k1n + 1) - k0 }, (_, i) => k0 + i);
  const below = ks.map(() => 0);
  const bands = lines.map((l) => {
    const lower = [...below];
    const upper = ks.map((k, i) => (below[i] += value(l, k)));
    const top = ks.map((k, i) => `${i ? "L" : "M"}${x(times[k]).toFixed(1)},${y(upper[i]).toFixed(1)}`).join(" ");
    const bottom = ks.map((k, i) => `L${x(times[k]).toFixed(1)},${y(lower[i]).toFixed(1)}`).reverse().join(" ");
    return { l, area: `${top} ${bottom} Z`, top };
  });

  // The forecast as it was: a dashed total, and the gap shaded.
  const ghostById = new Map((ghost ?? []).map((g) => [g.id, g]));
  const ghostTotals = ghost && mode === "amount" ? ks.map((k) => lines.reduce((s, l, i) => s + (ghostById.get(l.id)?.values[k] ?? l.values[k]) * wOf(i), 0)) : null;
  const ghostPath = ghostTotals ? ks.map((k, i) => `${i ? "L" : "M"}${x(times[k]).toFixed(1)},${y(ghostTotals[i]).toFixed(1)}`).join(" ") : "";
  const ghostGap = ghostTotals
    ? `${ks.map((k, i) => `${i ? "L" : "M"}${x(times[k]).toFixed(1)},${y(totals[k]).toFixed(1)}`).join(" ")} ${ks.map((k, i) => `L${x(times[k]).toFixed(1)},${y(ghostTotals[i]).toFixed(1)}`).reverse().join(" ")} Z`
    : "";
  const ghostLess = ghostTotals ? ghostTotals[ghostTotals.length - 1] >= totals[ks[ks.length - 1]] : true;

  const at = hover ?? times.length - 1;
  const total = totals[at];
  const label = hover != null ? labelAt(hover) : nowLabel;
  const ticks = [0, 0.5, 1].map((f) => ({ value: max * f, at: f }));
  const xLabels = xTicks ?? Array.from({ length: 5 }, (_, i) => { const tt = v0 + ((i + 0.5) / 5) * (v1 - v0); return { t: tt, label: labelAt(times.reduce((b, x0, k) => (Math.abs(x0 - tt) < Math.abs(times[b] - tt) ? k : b), 0)) }; });

  const chart = (
    <div style={{ position: "relative", overflow: "hidden" }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="pf-pf-svg"
        style={{ height: H }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const tt = v0 + ((e.clientX - r.left) / Math.max(r.width, 1)) * (v1 - v0);
          let best = 0;
          for (let k = 1; k < times.length; k++) if (Math.abs(times[k] - tt) < Math.abs(times[best] - tt)) best = k;
          setHover(best);
        }}
        onPointerLeave={() => {
          setHover(null);
          setLit(null);
        }}
        onClick={() => lit && onPick?.(lit)}
      >
        {ticks.map((tk, i) => <line key={i} x1={0} x2={W} y1={y(tk.value)} y2={y(tk.value)} className="pf-mix-grid" vectorEffect="non-scaling-stroke" />)}
        {bands.map(({ l, area, top }) => (
          <g key={l.id} className="pf-mix-band" data-dim={lit != null && lit !== l.id} data-lit={lit === l.id || undefined} onPointerEnter={() => !hidden.has(l.id) && setLit(l.id)}>
            <path d={area} fill={l.color} className="pf-mix-fill" />
            <path d={top} fill="none" stroke={l.color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        {futureFrom != null && futureFrom < v1 && (
          <g pointerEvents="none">
            <rect x={x(futureFrom)} y={0} width={Math.max(W - x(futureFrom), 0)} height={H} fill="var(--pf-bg, #000)" fillOpacity={0.38} style={{ opacity: 1 }} className="pf-mix-future" />
            <line x1={x(futureFrom)} x2={x(futureFrom)} y1={0} y2={H} className="pf-mix-today" vectorEffect="non-scaling-stroke" />
          </g>
        )}
        {ghostTotals && (
          <g pointerEvents="none" className="pf-mix-ghost" data-tone={ghostLess ? "good" : "bad"}>
            <path d={ghostGap} className="pf-mix-ghost-gap" />
            <path d={ghostPath} fill="none" className="pf-mix-ghost-line" vectorEffect="non-scaling-stroke" />
          </g>
        )}
        {hover != null && <line x1={x(times[hover])} x2={x(times[hover])} y1={0} y2={H} stroke="var(--pf-ink-2)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
      </svg>
      <div className="pf-mix-x" aria-hidden>
        {xLabels.map((xl, i) => (
          <span key={i} style={{ left: `${(x(xl.t) / W) * 100}%`, ...(x(xl.t) < W * 0.03 ? { translate: "0 0" } : x(xl.t) > W * 0.97 ? { translate: "-100% 0" } : {}) }}>
            {xl.label}
          </span>
        ))}
      </div>
    </div>
  );

  return (
    <section className="pf-card pf-mix" data-controls={rowExtra ? true : undefined} style={{ padding: 18, display: "grid", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <span style={{ fontSize: "0.9rem", color: "var(--pf-ink-2)" }}>{title}</span>
          <Segmented options={[{ value: "amount", label: t("Amount") }, { value: "share", label: t("Share %") }]} value={mode} onChange={setMode} label={t("Show")} />
        </div>
        {right}
      </div>
      <div className="pf-mix-layout">
        {mode === "amount" ? (
          <WithYAxis height={H} currency={currency} ticks={ticks}>
            {chart}
          </WithYAxis>
        ) : (
          chart
        )}
        <div className="pf-mix-side" ref={side}>
          {sideHead ?? (
            <>
              <div key={label} className="pf-readout" style={{ fontSize: "0.75rem", color: "var(--pf-ink-2)" }}>
                {hover == null && nowPrefix ? `${nowPrefix} · ${label}` : label}
              </div>
              <b className="pf-rounded" style={{ fontSize: "1.5rem" }}>{money(total, currency)}</b>
            </>
          )}
          <div className="pf-mix-body">
            <div className="pf-mix-bar" aria-hidden>
              {[...lines].reverse().map((l) => (
                <span key={l.id} style={{ flexGrow: total ? (l.values[at] * wOf(lines.indexOf(l))) / total : 0, background: l.color }} data-dim={lit != null && lit !== l.id} />
              ))}
            </div>
            <div className="pf-mix-list">
              {lines.map((l) => {
                const off = hidden.has(l.id);
                const extra = rowExtra?.(l.id);
                const row = (
                  <button
                    key={l.id}
                    type="button"
                    className="pf-mix-row"
                    aria-pressed={!off}
                    title={off ? t("Show {name}", { name: l.name }) : t("Hide {name}", { name: l.name })}
                    data-off={off || undefined}
                    data-dim={lit != null && lit !== l.id}
                    data-lit={lit === l.id || undefined}
                    onClick={() => toggle(l.id)}
                    onMouseEnter={() => setLit(off ? null : l.id)}
                    onMouseLeave={() => setLit(null)}
                  >
                    <i style={{ background: off ? "transparent" : l.color, borderColor: l.color }} />
                    <span className="pf-mix-name">{l.name}</span>
                    <b className="pf-rounded pf-mix-amount" data-tone={toneOf?.(l.id)}>{money(l.values[at], currency)}</b>
                    <span className="pf-rounded pf-mix-pct">{off ? "—" : `${total ? Math.round((l.values[at] / total) * 100) : 0}%`}</span>
                  </button>
                );
                return extra ? (
                  <div key={l.id} className="pf-mix-rowwrap" data-dim={lit != null && lit !== l.id} data-lit={lit === l.id || undefined} onMouseEnter={() => setLit(off ? null : l.id)} onMouseLeave={() => setLit(null)}>
                    {row}
                    {extra}
                  </div>
                ) : row;
              })}
              {hidden.size > 0 && (
                <button type="button" className="pf-zoom-out pf-mix-all" onClick={() => setHidden(new Set())}>
                  {t("Show all")}
                </button>
              )}
            </div>
            {sideFoot}
          </div>
        </div>
      </div>
      {note && <div style={{ fontSize: "0.7rem", color: "var(--pf-ink-3)" }}>{note}</div>}
      {footer}
    </section>
  );
}

/** A round axis top: 1 / 1.2 / 1.5 / 2 / 3 / 4 / 5 / 6 / 8 × 10ⁿ. */
function niceMax(v: number) {
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return ([1, 1.2, 1.5, 2, 3, 4, 5, 6, 8, 10].find((m) => m * p >= v) ?? 10) * p;
}
