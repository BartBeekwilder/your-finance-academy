// Where a new account came from (Bart, 1 Dec: before promoting the app,
// "which promotion works?"). The first visit with a link code — ?ref=tiktok,
// or the usual utm_source / utm_campaign — or else the site that linked here
// is remembered on this device for 90 days (first touch wins). A new account
// gets it as user metadata `source`; checkout copies its label onto the
// Stripe subscription, so paying customers show their source in Stripe too.
//
// Only the link code, the campaign and the referring site's name are kept
// (no full addresses, no tracking cookies). The homepage (public/home) has
// the same capture in plain JS under the same key.

export type Source = {
  ref: string; // the label: link code, utm_source, referring site or "direct"
  campaign?: string;
  medium?: string;
  referrer?: string; // host only
  landing?: string; // path only
  at: string; // ISO date of the first visit
};

const KEY = "pf-source";
const DAYS = 90;
const clean = (v: string | null | undefined) => (v ?? "").trim().toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 40) || undefined;

/** Remember this visit's source unless one from the last 90 days is kept. */
export function captureSource(loc: { search: string; pathname: string } = location, referrer: string = document.referrer) {
  try {
    const kept = readSource();
    const q = new URLSearchParams(loc.search);
    const ref = clean(q.get("ref")) ?? clean(q.get("utm_source"));
    // A new link code always counts (a later campaign may be the one that
    // made someone sign up); a plain visit never overwrites a kept source.
    if (kept && (!ref || kept.ref === ref)) return kept;
    let host: string | undefined;
    try {
      const h = referrer ? new URL(referrer).hostname.replace(/^www\./, "") : "";
      host = h && !h.endsWith("yourfinanceacademy.com") && h !== "localhost" ? clean(h) : undefined;
    } catch { /* no referrer */ }
    const s: Source = {
      ref: ref ?? host ?? "direct",
      campaign: clean(q.get("utm_campaign")),
      medium: clean(q.get("utm_medium")),
      referrer: host,
      landing: loc.pathname.slice(0, 60),
      at: new Date().toISOString().slice(0, 10),
    };
    localStorage.setItem(KEY, JSON.stringify(s));
    return s;
  } catch {
    return null;
  }
}

/** The kept source, or null (none, or older than 90 days). */
export function readSource(): Source | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Source | null;
    if (!s?.ref || !s.at) return null;
    if (Date.now() - new Date(s.at).getTime() > DAYS * 86_400_000) return null;
    return s;
  } catch {
    return null;
  }
}

/** One short label for Stripe / overviews: "tiktok", "tiktok/winter". */
export function sourceLabel(s: Partial<Source> | null | undefined) {
  if (!s?.ref) return "";
  return s.campaign ? `${s.ref}/${s.campaign}` : s.ref;
}
