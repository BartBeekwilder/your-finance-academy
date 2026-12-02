"use client";

import { useRouter } from "next/navigation";
import { OPEN_SIGNUP } from "./SignIn";
import { lang, t } from "@/lib/i18n";
import { withSpread } from "@/lib/finance/spread";
import { dueFixedCosts } from "@/lib/finance/recurring";
import { foldIds, liveOnly, safeMerge, trackChanges } from "@/lib/finance/vaultMerge";
import { fromKeys, NeedsPassphrase, plain, unlock, type Sealed, type Unlocked } from "@/lib/finance/vault";
import { forgetKeys, recallKeys, rememberKeys } from "@/lib/finance/vaultKeys";
import { useMarket } from "@/lib/finance/useMarket";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { withAdvances } from "@/lib/finance/advances";
import { withRepayments } from "@/lib/finance/repayments";
import { captureSource, readSource } from "@/lib/finance/source";
import { buildDemoData, STARTER_NAMES } from "@/lib/finance/demo";
import { live, num, salaryTest } from "@/lib/finance/calc";
import type { Holding, Loan, FinanceDocument, Account, Achievement, ActivityDay, BalanceItem, BalanceValue, Budget, Category, FinanceData, Goal, InsurancePolicy, MonthClose, MortgagePartRow, Profile, Property, Transaction } from "@/lib/finance/types";
import { getSupabase } from "@/lib/supabase";
import SignIn, { RECOVERY_KEY } from "./SignIn";
import VaultUnlock from "./VaultUnlock";
import LanguageRoot from "./LanguageRoot";

// Single source of finance data for every /app screen: the signed-in user's
// copy in their account (plain, or end-to-end encrypted when they added a
// passphrase — see "Vault" below), the private file on this Mac (dev), or demo data when the visitor chooses it (or the site
// has no Supabase config). Screens read `data` and call the actions below;
// they never talk to Supabase directly.

export type NewTransaction = Omit<Transaction, "id" | "updated_at" | "deleted_at">;
export type NewCategory = Pick<Category, "name" | "icon" | "color_hex" | "is_income_category" | "is_fixed_expense"> & { parent_id?: string | null };

type FinanceState = {
  data: FinanceData;
  source: Source;
  now: Date;
  email: string | null;
  /** Vault mode: whether the last change is safely saved. */
  vaultStatus: "saved" | "saving" | "error" | null;
  /** Vault mode: the copy is end-to-end encrypted with a passphrase. */
  vaultProtected: boolean;
  /** Vault mode: lock now (the data leaves memory until the passphrase is typed again). */
  lock: () => void;
  /** Vault mode: add a passphrase (`next`), or take it off (`next` null —
   *  `current` must open the copy). Saved straight away. */
  setPassphrase: (next: string | null, current?: string) => Promise<void>;
  /** Signed in: the account's earlier copies (the last 10 that were replaced, newest first). */
  vaultHistory: () => Promise<VaultVersion[]>;
  /** Opens one earlier copy (to look at it before putting it back). */
  openVaultVersion: (id: number) => Promise<FinanceData>;
  /** Puts an earlier copy back as the account's copy (the one it replaces goes into the history too). */
  restoreVaultVersion: (id: number) => Promise<void>;
  addTransaction: (t: NewTransaction) => Promise<void>;
  /** Many at once (Read with AI): one save, one redraw. */
  addTransactions: (list: NewTransaction[]) => Promise<void>;
  /** Saves changes to an existing transaction. */
  updateTransaction: (id: string, t: NewTransaction) => Promise<void>;
  /** Saves settings (e.g. currency_code) to the user's profile. */
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  /** Balance sheet: add a post (its value becomes this month's stand too). */
  addBalanceItem: (item: { name: string; side: BalanceItem["side"]; value: number }) => Promise<void>;
  /** A post's value for a month: this month also sets the current stand;
   *  an earlier month sets that month-end stand only. */
  setBalanceValue: (itemId: string, month: Date, value: number) => Promise<void>;
  renameBalanceItem: (itemId: string, name: string) => Promise<void>;
  deleteBalanceItem: (itemId: string) => Promise<void>;
  /** Creates or updates an account (no id = new). */
  saveAccount: (a: { id?: string; name: string; type: Account["type"]; balance: number }) => Promise<string>;
  /** Removes a bank account (not the main one); its bookings stay. */
  removeAccount: (id: string) => Promise<void>;
  /** Sets a category's budget for a month (creates or updates that month's row). */
  setBudget: (categoryId: string, month: Date, amount: number) => Promise<void>;
  /** Real estate: create or update a property / mortgage part (no id = new). */
  saveProperty: (p: Omit<Property, "updated_at" | "deleted_at" | "id"> & { id?: string }) => Promise<string>;
  deleteProperty: (id: string) => Promise<void>;
  saveMortgagePart: (m: Omit<MortgagePartRow, "updated_at" | "deleted_at" | "id"> & { id?: string }) => Promise<void>;
  deleteMortgagePart: (id: string) => Promise<void>;
  /** Progress: close a month (with its snapshot) and store new badges. */
  closeMonth: (month: Date, summary: MonthClose["summary"], points: number, badges: { code: string; points: number }[]) => Promise<void>;
  /** Stores badges earned outside a month close (e.g. adding a home). */
  awardBadges: (badges: { code: string; points: number }[]) => Promise<void>;
  /** Takes a check-in back (its `checkin:` achievement), to do it again. */
  undoCheckin: (code: string) => Promise<void>;
  saveGoal: (g: Omit<Goal, "updated_at" | "deleted_at" | "id"> & { id?: string }) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  /** Insurance: create or update a policy (no id = new). */
  savePolicy: (p: Omit<InsurancePolicy, "updated_at" | "deleted_at" | "id"> & { id?: string }) => Promise<void>;
  deletePolicy: (id: string) => Promise<void>;
  /** Other loans (study, car…): create or update (no id = new); returns the id. */
  saveLoan: (l: Omit<Loan, "updated_at" | "deleted_at" | "id"> & { id?: string }) => Promise<string>;
  deleteLoan: (id: string) => Promise<void>;
  /** Adds an investment (the onboarding: a name and what it's worth). */
  addHolding: (h: Omit<Holding, "updated_at" | "deleted_at" | "id">) => Promise<void>;
  /** Changes a holding (edit, buy more, sell part of it). */
  updateHolding: (id: string, patch: Partial<Omit<Holding, "id" | "updated_at" | "deleted_at">>) => Promise<void>;
  /** Rewrites the data in one go (repair tools such as undoing the setup);
   *  removed rows are tracked as deletions like any other change. */
  rewrite: (fn: (d: FinanceData) => FinanceData) => void;
  /** Removes a holding (sold all of it, or entered by mistake). */
  deleteHolding: (id: string) => Promise<void>;
  /** Creates a category (a subcategory when parent_id is set) at the end of
   *  its list; returns it. */
  addCategory: (c: NewCategory) => Promise<Category>;
  /** Renames / recolours / re-icons a category or flips fixed ↔ variable. */
  updateCategory: (id: string, patch: Partial<Pick<Category, "name" | "icon" | "color_hex" | "is_fixed_expense">>) => Promise<void>;
  /** Soft-deletes a category and its subcategories. Their transactions move
   *  to the parent (a subcategory) or become uncategorised (a top level). */
  deleteCategory: (id: string) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  reorderCategories: (orderedIds: string[]) => Promise<void>;
  signOut: () => Promise<void>;
  /** Deletes the signed-in account and everything in it (after the server
   *  checked no paid subscription is running). Ends signed out. */
  deleteAccount: () => Promise<void>;
  /** The stored data as it is (no runtime spread parts or market values) —
   *  what an encrypted copy is made of. */
  storedData: () => FinanceData;
  /** Local mode: replace everything with a restored copy (saved to the file). */
  restoreLocal: (d: FinanceData) => void;
  /** Documents (payslips…): the file is stored first (/api/local-docs), this
   *  keeps its record with the data. Local mode only for now. */
  addDocument: (d: FinanceDocument) => Promise<void>;
  removeDocument: (id: string) => Promise<void>;
};

/** demo = built-in sample data; supabase = the signed-in account; local =
 *  the owner's private file on this Mac (dev only, see app/api/local-data). */
export type Source = "demo" | "supabase" | "local" | "vault";

const FinanceContext = createContext<FinanceState | null>(null);
const DEMO_KEY = "pf-demo";
/** Came from "Try it free now!": after signing in, open Premium's trial. */
export const TRIAL_KEY = "pf-trial";
const LOCAL_KEY = "pf-local";
const LOCAL_API = "/api/local-data";
// The private file's version this tab last loaded or saved (see the route).
const VERSION = "x-data-version";
let localVersion: string | null = null;
const DEV = process.env.NODE_ENV === "development";

const DEFAULT_PROFILE: Profile = {
  currency_code: "EUR",
  appearance_mode: "dark",
  expected_gross_monthly: null,
  expected_net_monthly: null,
  payday_day: null,
  income_reminders: true,
};

/** Supabase caps a request at 1,000 rows, so page through larger tables. */
async function fetchAll<T>(supabase: SupabaseClient, table: string, order: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .is("deleted_at", null)
      .order(order, { ascending: false })
      .range(from, from + 999);
    if (error) throw error;
    rows.push(...(data as T[]));
    if (data.length < 1000) return rows;
  }
}

async function loadAll(supabase: SupabaseClient): Promise<FinanceData> {
  // Balance sheet tables are newer: a project without them still loads.
  const optional = <T,>(p: Promise<T[]>) => p.catch(() => [] as T[]);
  const [profile, accounts, categories, budgets, transactions, incomeRecords, holdings, balanceItems, balanceValues, properties, mortgageParts, monthCloses, goals, achievements, activityDays, insurancePolicies] = await Promise.all([
    supabase.from("profiles").select("*").maybeSingle().then(({ data, error }) => {
      if (error) throw error;
      return data as Profile | null;
    }),
    fetchAll<FinanceData["accounts"][number]>(supabase, "accounts", "created_at"),
    fetchAll<FinanceData["categories"][number]>(supabase, "categories", "sort_order"),
    fetchAll<FinanceData["budgets"][number]>(supabase, "budgets", "month"),
    fetchAll<Transaction>(supabase, "transactions", "date"),
    fetchAll<FinanceData["incomeRecords"][number]>(supabase, "income_records", "month"),
    fetchAll<FinanceData["holdings"][number]>(supabase, "holdings", "date_added"),
    optional(fetchAll<BalanceItem>(supabase, "balance_items", "sort_order")),
    optional(fetchAll<BalanceValue>(supabase, "balance_values", "month")),
    optional(fetchAll<Property>(supabase, "properties", "sort_order")),
    optional(fetchAll<MortgagePartRow>(supabase, "mortgage_parts", "sort_order")),
    optional(fetchAll<MonthClose>(supabase, "month_closes", "month")),
    optional(fetchAll<Goal>(supabase, "goals", "sort_order")),
    optional(fetchAll<Achievement>(supabase, "achievements", "earned_at")),
    optional(fetchAll<ActivityDay>(supabase, "activity_days", "day")),
    optional(fetchAll<InsurancePolicy>(supabase, "insurance_policies", "sort_order")),
  ]);
  return { profile: profile ?? DEFAULT_PROFILE, accounts, categories, budgets, transactions, incomeRecords, holdings, balanceItems, balanceValues, properties, mortgageParts, monthCloses, goals, achievements, activityDays, insurancePolicies };
}

/** `remembered`: a protected copy whose keys this device keeps (vaultKeys). */
/** `repaired`: the copy had the same row twice (ids in another case, see
 *  foldIds) — it was folded on opening and is saved back at once. */
export type VaultVersion = { id: number; saved_at: string; replaced_at: string; bytes: number };

type Opened = { data: FinanceData; vault: Unlocked; at: string; remembered?: boolean; repaired?: boolean };

/** The signed-in account's copy: opened when it has no passphrase (a first
 *  sign-in starts one from what's in the account) or this device remembers
 *  its keys, "locked" when it needs the passphrase. */
async function openAccountCopy(supabase: SupabaseClient, userId: string): Promise<Opened | "locked"> {
  const { data: row, error } = await supabase.from("encrypted_vaults").select("ciphertext, iv, salt, kdf, updated_at").maybeSingle();
  if (error) throw error;
  const vault = plain();
  if (!row) {
    const data = await loadAll(supabase);
    const { data: made, error: e } = await supabase.from("encrypted_vaults").insert(await vault.seal(data)).select("updated_at").single();
    if (e) throw e;
    return { data, vault, at: made.updated_at };
  }
  try {
    const raw = await vault.open<FinanceData>(row);
    return { data: liveOnly(raw), vault, at: row.updated_at, repaired: foldIds(raw).changed };
  } catch (e) {
    if (!(e instanceof NeedsPassphrase)) throw e;
  }
  const keys = await recallKeys(userId);
  if (!keys) return "locked";
  try {
    const kept = fromKeys(keys);
    const raw = await kept.open<FinanceData>(row);
    return { data: liveOnly(raw), vault: kept, at: row.updated_at, remembered: true, repaired: foldIds(raw).changed };
  } catch {
    // Another device changed the passphrase: these keys are no use any more.
    await forgetKeys(userId);
    return "locked";
  }
}

type Phase =
  | { kind: "starting" }
  | { kind: "signed-out" }
  | { kind: "loading"; session: Session }
  | { kind: "locked"; session: Session; hasVault: boolean }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: FinanceData; source: Source; email: string | null };

export function FinanceProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<Phase>({ kind: "starting" });
  // The account's copy (see "Vault" below): what's open in this tab.
  const vaultRef = useRef<{ vault: Unlocked; at: string; saved: string } | null>(null);
  const [vaultStatus, setVaultStatus] = useState<"saved" | "saving" | "error" | null>(null);
  const [vaultProtected, setVaultProtected] = useState(false);
  const [vaultRemembered, setVaultRemembered] = useState(false);
  /** An opened copy becomes this tab's data. */
  const opened = useCallback((o: Opened, session: Session) => {
    // A repaired copy is saved back straight away (saved ≠ the data).
    vaultRef.current = { vault: o.vault, at: o.at, saved: o.repaired ? "" : JSON.stringify(o.data) };
    setVaultProtected(o.vault.protected);
    setVaultRemembered(!!o.remembered && o.vault.protected);
    setVaultStatus("saved");
    setPhase({ kind: "ready", data: o.data, source: "vault", email: session.user.email ?? null });
  }, []);
  const [now] = useState(() => new Date());
  const supabase = getSupabase();

  // Inside the homepage's device frames: no scrollbars (a phone has none;
  // the homepage shows its own scroll hint). See html[data-framed] in finance.css.
  useEffect(() => {
    if (window.self !== window.top) document.documentElement.dataset.framed = "1";
  }, []);

  const startDemo = useCallback(() => {
    try {
      // Not from inside the homepage's device frames (they share the tab's storage).
      if (window.self === window.top) sessionStorage.setItem(DEMO_KEY, "1");
    } catch {}
    const demo = buildDemoData(new Date());
    // The demo in another currency, for this tab only (promo videos in dollars):
    // sessionStorage pf-demo-currency = "USD".
    try {
      const cur = sessionStorage.getItem("pf-demo-currency");
      if (cur && /^[A-Z]{3}$/.test(cur)) demo.profile = { ...demo.profile, currency_code: cur };
    } catch {}
    setPhase({ kind: "ready", data: demo, source: "demo", email: null });
  }, []);

  // Dev only: is there a private data file on this computer? ("missing" =
  // the dev site runs but has none yet — e.g. a second computer, which can
  // start empty and restore an encrypted copy.)
  const [localFile, setLocalFile] = useState<"unknown" | "has" | "missing">("unknown");
  useEffect(() => {
    if (!DEV) return;
    fetch(LOCAL_API, { method: "GET", cache: "no-store" })
      .then((r) => setLocalFile(r.ok ? "has" : r.status === 404 ? "missing" : "unknown"))
      .catch(() => {});
  }, []);

  const startLocal = useCallback(async (fresh = false) => {
    const empty: FinanceData = { profile: DEFAULT_PROFILE, accounts: [], categories: [], budgets: [], transactions: [], incomeRecords: [], holdings: [], balanceItems: [], balanceValues: [], properties: [], mortgageParts: [], monthCloses: [], goals: [], achievements: [], activityDays: [], insurancePolicies: [] };
    const r = await fetch(LOCAL_API, { cache: "no-store" });
    if (!r.ok && fresh) {
      // A new, empty private file on this computer — then Settings, where an
      // encrypted copy can be restored into it.
      await fetch(LOCAL_API, { method: "PUT", body: JSON.stringify(empty) });
      try {
        sessionStorage.setItem(LOCAL_KEY, "1");
      } catch {}
      location.assign("/app/settings#vault");
      return;
    }
    if (!r.ok) return setPhase({ kind: "error", message: "No local data file (.private/finance.json)." });
    localVersion = r.headers.get(VERSION);
    const data = { ...empty, ...((await r.json()) as Partial<FinanceData>) };
    try {
      sessionStorage.setItem(LOCAL_KEY, "1");
    } catch {}
    setPhase({ kind: "ready", data, source: "local", email: null });
  }, []);

  // Follow the auth session: signed in → load that user's data.
  useEffect(() => {
    let demo = false, local = false;
    try {
      // Dev only: /app?local=1 opens the private data straight away.
      if (DEV && new URLSearchParams(location.search).get("local") === "1") {
        sessionStorage.removeItem(DEMO_KEY);
        sessionStorage.setItem(LOCAL_KEY, "1");
      }
      // /app?demo=1 opens the demo (the product site shows the app live on
      // its devices this way); nothing is saved in the demo.
      // Inside the homepage's device frames it isn't remembered: the frames
      // share the tab's sessionStorage, so "Inloggen" would open the demo too.
      // /app?trial=1 ("Try it free now!" on the homepage): create an account,
      // then straight to Premium's free trial (TrialRedirect) — not the demo.
      if (new URLSearchParams(location.search).get("trial") === "1" && window.self === window.top) {
        sessionStorage.setItem(TRIAL_KEY, "1");
        sessionStorage.setItem(OPEN_SIGNUP, "1");
        sessionStorage.removeItem(DEMO_KEY);
      }
      const demoParam = new URLSearchParams(location.search).get("demo") === "1";
      const framed = window.self !== window.top;
      // The demo runs only inside the homepage's own device frames (Bart,
      // 24 Nov: open to all it was a free copy of the app). Opened on its
      // own, /app?demo=1 is the sign-in. Locally (dev) it stays, for testing.
      let ours = false;
      try { ours = framed && window.top!.location.origin === location.origin; } catch {}
      if (DEV && demoParam && !framed) sessionStorage.setItem(DEMO_KEY, "1");
      if (!DEV) sessionStorage.removeItem(DEMO_KEY);
      demo = (demoParam && ours) || (DEV && sessionStorage.getItem(DEMO_KEY) === "1");
      local = DEV && sessionStorage.getItem(LOCAL_KEY) === "1";
    } catch {}
    if (local) {
      queueMicrotask(() => void startLocal());
      return;
    }
    if (!supabase || demo) {
      queueMicrotask(startDemo);
      return;
    }

    // getSession() and the initial SIGNED_IN event both report the same
    // session on load; remember whose data is loaded so it's fetched once.
    let loadedFor: string | null = null;
    const apply = (session: Session | null) => {
      if (!session) {
        loadedFor = null;
        return setPhase({ kind: "signed-out" });
      }
      // Mid password-reset: stay on the sign-in screen until a new password
      // is saved (SignIn clears the flag and refreshes the session).
      if (sessionStorage.getItem(RECOVERY_KEY) === "1") return setPhase({ kind: "signed-out" });
      if (loadedFor === session.user.id) return;
      loadedFor = session.user.id;
      // A new account (made in the last day) without a source gets the one
      // kept on this device — Sign in with Apple can't carry it at sign-up.
      const src = readSource();
      if (src && !session.user.user_metadata?.source && Date.now() - new Date(session.user.created_at).getTime() < 86_400_000) {
        void supabase.auth.updateUser({ data: { source: src } });
      }
      setPhase({ kind: "loading", session });
      // The data lives in the account's copy: without a passphrase it opens
      // straight away (a first sign-in starts one); with one, ask for it.
      openAccountCopy(supabase, session.user.id)
        .then((r) => (r === "locked" ? setPhase({ kind: "locked", session, hasVault: true }) : opened(r, session)))
        .catch((e: Error) => setPhase({ kind: "error", message: e.message }));
    };

    captureSource();
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      // Token refreshes re-apply too (that's how a finished password reset
      // gets loaded); apply() skips the reload if this user is already loaded.
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "TOKEN_REFRESHED") apply(session);
    });
    return () => sub.subscription.unsubscribe();
  }, [supabase, startDemo, startLocal, opened]);

  // Local data also remembers what was deleted and when the profile changed,
  // so syncing the encrypted copy with other devices can merge (vaultMerge).
  const update = useCallback((fn: (d: FinanceData) => FinanceData) => {
    setPhase((p) => (p.kind === "ready" ? { ...p, data: p.source === "local" || p.source === "vault" ? trackChanges(p.data, fn(p.data)) : fn(p.data) } : p));
  }, []);

  const source = phase.kind === "ready" ? phase.source : "demo";

  // gross_amount is only sent when set, so saving keeps working on a database
  // without migration 0007 as long as no gross is entered.
  // …same for spread_months (0008), person_id (0010), advances (0011) and
  // repayments of a debt (0018).
  // Runtime-only spread fields never go out.
  const withoutEmptyGross = (t: NewTransaction) => {
    const { gross_amount, spread_months, person_id, advance, repaid_at, repays, estimated: _e, spread_of: _o, spread_index: _i, spread_total: _n, ...rest } = t;
    void _e; void _o; void _i; void _n;
    return {
      ...rest,
      ...(gross_amount != null ? { gross_amount } : {}),
      ...(spread_months != null ? { spread_months } : {}),
      ...(person_id != null ? { person_id } : {}),
      ...(advance ? { advance } : {}),
      ...(repaid_at != null ? { repaid_at } : {}),
      ...(repays ? { repays } : {}),
    };
  };

  const addTransaction = useCallback(
    async (t: NewTransaction) => {
      const row: Transaction = { ...t, id: crypto.randomUUID(), updated_at: new Date().toISOString(), deleted_at: null };
      if (source === "supabase" && supabase) {
        const { data, error } = await supabase.from("transactions").insert({ ...withoutEmptyGross(t), id: row.id }).select().single();
        if (error) throw error;
        Object.assign(row, data);
      }
      update((d) => ({ ...d, transactions: [row, ...d.transactions].sort((a, b) => b.date.localeCompare(a.date)) }));
    },
    [source, supabase, update],
  );

  // The homepage's iPad runs the demo: "book" an income or expense next to it
  // and it lands here, so the visitor sees every tile move (Bart, 21 Nov).
  const demoData = phase.kind === "ready" && phase.source === "demo" ? phase.data : null;
  useEffect(() => {
    if (!demoData || window.self === window.top) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "pf-demo-add") return;
      const amount = Number(e.data.amount);
      if (!(amount > 0) || amount > 1_000_000) return;
      const income = e.data.kind === "income";
      const cats = demoData.categories.filter((c) => !c.deleted_at && c.parent_id === null && c.is_income_category === income && (income || !c.is_fixed_expense));
      const account = demoData.accounts.find((a) => !a.deleted_at && a.is_default) ?? demoData.accounts.find((a) => !a.deleted_at) ?? null;
      void addTransaction({
        amount: amount.toFixed(2),
        type: income ? "income" : "expense",
        date: new Date().toISOString(),
        note: null,
        is_auto_income: false,
        is_fixed_expense: false,
        recurrence_id: null,
        category_id: cats[0]?.id ?? null,
        account_id: account?.id ?? null,
      } as NewTransaction);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [demoData, addTransaction]);

  const addTransactions = useCallback(
    async (list: NewTransaction[]) => {
      const rows: Transaction[] = list.map((x) => ({ ...x, id: crypto.randomUUID(), updated_at: new Date().toISOString(), deleted_at: null }));
      if (source === "supabase" && supabase && rows.length) {
        const { data, error } = await supabase.from("transactions").insert(list.map((x, i) => ({ ...withoutEmptyGross(x), id: rows[i].id }))).select();
        if (error) throw error;
        for (const r of (data ?? []) as Transaction[]) Object.assign(rows.find((x) => x.id === r.id) ?? {}, r);
      }
      update((d) => ({ ...d, transactions: [...rows, ...d.transactions].sort((a, b) => b.date.localeCompare(a.date)) }));
    },
    [source, supabase, update],
  );

  const updateTransaction = useCallback(
    async (id: string, t: NewTransaction) => {
      // Editing an estimated row confirms it.
      const patch = { ...t, estimated: null, updated_at: new Date().toISOString() };
      if (source === "supabase" && supabase) {
        const had = (phase.kind === "ready" ? phase.data.transactions : []).find((x) => x.id === id)?.gross_amount != null;
        const before = (phase.kind === "ready" ? phase.data.transactions : []).find((x) => x.id === id);
        const out = withoutEmptyGross(t) as Record<string, unknown>;
        if (had) out.gross_amount = t.gross_amount ?? null;
        if (before?.spread_months != null) out.spread_months = t.spread_months ?? null;
        if (before?.person_id != null) out.person_id = t.person_id ?? null;
        if (before?.repays) out.repays = t.repays ?? null;
        if (before?.advance) {
          out.advance = !!t.advance;
          out.repaid_at = t.repaid_at ?? null;
        }
        const { error } = await supabase.from("transactions").update(out).eq("id", id);
        if (error) throw error;
      }
      update((d) => ({ ...d, transactions: d.transactions.map((x) => (x.id === id ? { ...x, ...patch } : x)).sort((a, b) => b.date.localeCompare(a.date)) }));
    },
    [source, supabase, update, phase],
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      // Soft delete, so the user's other devices learn about it on next sync.
      if (source === "supabase" && supabase) {
        const { error } = await supabase.from("transactions").update({ deleted_at: new Date().toISOString() }).eq("id", id);
        if (error) throw error;
      }
      update((d) => ({ ...d, transactions: d.transactions.filter((t) => t.id !== id) }));
    },
    [source, supabase, update],
  );

  const current = phase.kind === "ready" ? phase.data : null;

  // Fixed costs book themselves on their day (lib/finance/recurring.ts):
  // checked on every change and once an hour, for a tab left open overnight.
  const [hour, setHour] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setHour((h) => h + 1), 3_600_000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!current) return;
    const due = dueFixedCosts(current, new Date());
    if (!due.length) return;
    void (async () => {
      const booked: Transaction[] = [];
      for (const row of due) {
        if (source === "supabase" && supabase) {
          const { id, updated_at: _u, deleted_at: _d, ...fields } = row;
          void _u; void _d;
          const { error } = await supabase.from("transactions").insert({ ...withoutEmptyGross(fields), id });
          // 23505: this copy exists already (deleted by hand) — leave it.
          if (error) {
            if (error.code !== "23505") console.error("Booking a fixed cost failed", error);
            continue;
          }
        }
        booked.push(row);
      }
      if (booked.length) update((d) => ({ ...d, transactions: [...booked.filter((b) => !d.transactions.some((t) => t.id === b.id)), ...d.transactions].sort((a, b) => b.date.localeCompare(a.date)) }));
    })();
  }, [current, source, supabase, update, hour]);

  // Local mode: every change is written back to the private file (debounced;
  // the stored data never contains the runtime spread parts).
  // Saves go one after another, each with the version the previous one
  // returned; if the file changed elsewhere the save is refused and the tab
  // asks to reload rather than overwrite it.
  const localData = phase.kind === "ready" && phase.source === "local" ? phase.data : null;
  const saving = useRef<Promise<void>>(Promise.resolve());
  const [stale, setStale] = useState(false);
  useEffect(() => {
    if (!localData || stale) return;
    const id = setTimeout(() => {
      saving.current = saving.current.then(async () => {
        const r = await fetch(LOCAL_API, { method: "PUT", headers: localVersion ? { [VERSION]: localVersion } : {}, body: JSON.stringify(localData, null, 1) }).catch(() => null);
        if (r?.status === 409) setStale(true);
        else if (r?.ok) localVersion = r.headers.get(VERSION) ?? localVersion;
      });
    }, 600);
    return () => clearTimeout(id);
  }, [localData, stale]);
  // ---- Vault ------------------------------------------------------------------
  // Signed in, the data lives in the account's copy (encrypted_vaults): plain
  // JSON by default, end-to-end encrypted once a passphrase is added
  // (Settings › Security). Open, it's in this tab's memory; every change is
  // sealed (vault.ts) and put back,
  // debounced. The put only lands if the vault is still the copy this tab
  // last saw (updated_at); otherwise another device saved meanwhile, so its
  // copy is opened and merged (vaultMerge — the same rule as the apps) and
  // the merge is saved. A tab also picks up other devices' saves when it
  // comes back into view. With a passphrase, after 15 minutes without use it
  // locks itself.
  const sessionRef = useRef<Session | null>(null);
  const rememberedRef = useRef(false);
  useLayoutEffect(() => {
    rememberedRef.current = vaultRemembered;
  }, [vaultRemembered]);
  const phaseSession = phase.kind === "locked" || phase.kind === "loading" ? phase.session : null;
  useLayoutEffect(() => {
    if (phaseSession) sessionRef.current = phaseSession;
  }, [phaseSession]);
  const vaultData = phase.kind === "ready" && phase.source === "vault" ? phase.data : null;
  const latest = useRef<FinanceData | null>(null);
  useLayoutEffect(() => {
    latest.current = vaultData;
  }, [vaultData]);
  const vaultBusy = useRef<Promise<void>>(Promise.resolve());

  /** Fetches the vault and merges it into this tab's data; returns the merged copy. */
  const pullVault = useCallback(async (): Promise<FinanceData | null> => {
    const v = vaultRef.current;
    if (!supabase || !v) return null;
    const { data: row, error } = await supabase.from("encrypted_vaults").select("ciphertext, iv, salt, kdf, updated_at").single();
    if (error) throw error;
    if (row.updated_at === v.at) return null;
    let remote: FinanceData;
    try {
      remote = await v.vault.open<FinanceData>(row);
    } catch (e) {
      // Another device added a passphrase: this tab asks for it too.
      if (e instanceof NeedsPassphrase) {
        const session = sessionRef.current;
        vaultRef.current = null;
        latest.current = null;
        setVaultStatus(null);
        if (session) {
          void forgetKeys(session.user.id);
          setPhase({ kind: "locked", session, hasVault: true });
        }
        return null;
      }
      throw e;
    }
    // A copy under a salt this device didn't know yet: remember its key too.
    const user = sessionRef.current?.user.id;
    if (rememberedRef.current && user) void v.vault.keys().then((k) => rememberKeys(user, k));
    const local = latest.current;
    // safeMerge: a side carrying a wipe (old deletion marks) never empties the other.
    const { data: merged, guarded } = local ? safeMerge(local, remote) : { data: liveOnly(remote), guarded: false };
    if (guarded) console.warn("Vault merge would have wiped many rows; kept both sides' rows instead");
    v.at = row.updated_at;
    // Nothing changed here since: the vault's copy is what's saved.
    // (Unless the vault's copy had rows twice: then the folded merge is saved.)
    if (!foldIds(remote).changed && JSON.stringify(merged) === JSON.stringify(liveOnly(remote))) v.saved = JSON.stringify(merged);
    setPhase((p) => (p.kind === "ready" && p.source === "vault" ? { ...p, data: merged } : p));
    return merged;
  }, [supabase]);

  const pushVault = useCallback(async () => {
    const v = vaultRef.current, data = latest.current;
    if (!supabase || !v || !data) return;
    const json = JSON.stringify(data);
    if (json === v.saved) return setVaultStatus("saved");
    setVaultStatus("saving");
    const sealed = await v.vault.seal(data);
    const { data: rows, error } = await supabase.from("encrypted_vaults").update(sealed).eq("updated_at", v.at).select("updated_at");
    if (error) throw error;
    if (rows.length) {
      v.at = rows[0].updated_at;
      v.saved = json;
      setVaultStatus(JSON.stringify(latest.current) === json ? "saved" : "saving");
    } else {
      // Another device saved first: merge with its copy; the merge saves next.
      await pullVault();
    }
  }, [supabase, pullVault]);

  useEffect(() => {
    if (!vaultData) return;
    const id = setTimeout(() => {
      vaultBusy.current = vaultBusy.current.then(pushVault).catch((e: Error) => {
        console.error("Saving the encrypted vault failed", e);
        setVaultStatus("error");
      });
    }, 1200);
    return () => clearTimeout(id);
  }, [vaultData, pushVault]);

  const lock = useCallback(() => {
    // Without a passphrase there's nothing to lock with.
    if (!vaultRef.current?.vault.protected) return;
    // The last change goes out first, then the data leaves memory — and this
    // device forgets the keys, so the passphrase is asked for again.
    const session = sessionRef.current;
    if (session) void forgetKeys(session.user.id);
    setVaultRemembered(false);
    void vaultBusy.current.then(pushVault).catch(() => {}).finally(() => {
      vaultRef.current = null;
      latest.current = null;
      setVaultStatus(null);
      if (session) setPhase({ kind: "locked", session, hasVault: true });
    });
  }, [pushVault]);

  // Other devices' saves when the tab comes back; locking when left alone.
  useEffect(() => {
    if (!vaultData) return;
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      vaultBusy.current = vaultBusy.current.then(() => pullVault()).then(() => undefined).catch(() => {});
    };
    // Only a passphrase-protected copy locks itself when left alone — and
    // not when this device remembers it (it would open again straight away).
    const after = vaultProtected && !vaultRemembered ? 15 * 60_000 : null;
    let idle = after ? setTimeout(lock, after) : undefined;
    const poke = () => { clearTimeout(idle); if (after) idle = setTimeout(lock, after); };
    const unsaved = (e: BeforeUnloadEvent) => {
      if (vaultRef.current && JSON.stringify(latest.current) !== vaultRef.current.saved) e.preventDefault();
    };
    document.addEventListener("visibilitychange", onVisible);
    for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"]) window.addEventListener(ev, poke, { passive: true });
    window.addEventListener("beforeunload", unsaved);
    return () => {
      clearTimeout(idle);
      document.removeEventListener("visibilitychange", onVisible);
      for (const ev of ["pointerdown", "keydown", "wheel", "touchstart"]) window.removeEventListener(ev, poke);
      window.removeEventListener("beforeunload", unsaved);
    };
  }, [!!vaultData, vaultProtected, vaultRemembered, pullVault, lock]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Adds a passphrase (end-to-end from then on) or takes it off — `current`
   *  must open the copy. The copy is saved again straight away. */
  const setPassphrase = useCallback(async (next: string | null, current?: string) => {
    const v = vaultRef.current;
    if (!supabase || !v) throw new Error("Not signed in.");
    let vault: Unlocked;
    if (next !== null) vault = await unlock(next);
    else {
      const { data: row, error } = await supabase.from("encrypted_vaults").select("ciphertext, iv, salt, kdf").single();
      if (error) throw error;
      try {
        await (await unlock(current ?? "")).open(row as Sealed);
      } catch {
        throw new Error(t("That passphrase doesn't open your vault."));
      }
      vault = plain();
    }
    // Wait for any save in flight, then save the copy the new way.
    await vaultBusy.current.catch(() => {});
    v.vault = vault;
    v.saved = "";
    setVaultProtected(vault.protected);
    const run = vaultBusy.current.then(pushVault);
    vaultBusy.current = run.catch(() => {});
    await run;
    // Typed here, so this device remembers the new passphrase's key; taken
    // off, there's nothing left to remember.
    const user = sessionRef.current?.user.id;
    if (user) {
      if (vault.protected) await rememberKeys(user, await vault.keys());
      else await forgetKeys(user);
    }
    setVaultRemembered(vault.protected);
  }, [supabase, pushVault]);

  // Earlier copies (migration 0016: the last 10 replaced copies per account).
  const vaultHistory = useCallback(async (): Promise<VaultVersion[]> => {
    if (!supabase) return [];
    const { data, error } = await supabase.from("encrypted_vault_history").select("id, saved_at, replaced_at, bytes").order("replaced_at", { ascending: false }).limit(10);
    if (error) throw error;
    return (data ?? []) as VaultVersion[];
  }, [supabase]);
  const openVaultVersion = useCallback(async (id: number): Promise<FinanceData> => {
    const v = vaultRef.current;
    if (!supabase || !v) throw new Error("Not signed in.");
    const { data: row, error } = await supabase.from("encrypted_vault_history").select("ciphertext, iv, salt, kdf").eq("id", id).single();
    if (error) throw error;
    try {
      return liveOnly(await v.vault.open<FinanceData>(row as Sealed));
    } catch {
      // Saved under another passphrase (or without one) than this tab uses now.
      throw new Error(t("This version was saved with another passphrase and can't be opened here."));
    }
  }, [supabase]);
  const restoreVaultVersion = useCallback(async (id: number) => {
    const data = await openVaultVersion(id);
    const v = vaultRef.current;
    if (!v) throw new Error("Not signed in.");
    // Wait for any save in flight; then this copy becomes the tab's data and is
    // saved as the account's copy (nothing merged into it, so it's exactly the old one).
    await vaultBusy.current.catch(() => {});
    v.saved = "";
    latest.current = data;
    setPhase((p) => (p.kind === "ready" && p.source === "vault" ? { ...p, data } : p));
    const run = vaultBusy.current.then(pushVault);
    vaultBusy.current = run.catch(() => {});
    await run;
  }, [openVaultVersion, pushVault]);

  // What every screen sees: spread expenses as their monthly parts, advances
  // apart from the spending (data.advances), and investments with their live
  // market value (for the balance sheet).
  const { market, settled: marketSettled } = useMarket(current);
  const shown = useMemo(() => (current ? { ...withSpread(withRepayments(withAdvances(current))), market } : null), [current, market]);

  // The homepage's chips (your pay, investments, home) reshape the demo on
  // its iPad, so a visitor sees the whole app with their own numbers (Bart,
  // 23 Nov). Pay: the expected net pay, this month's income record and salary;
  // home: the first property's value; investments: every holding scaled so
  // the total at today's prices is the visitor's amount.
  const isDemo = phase.kind === "ready" && phase.source === "demo";
  // The homepage's first iPad runs itself: it walks through the tabs (Bart,
  // 24 Nov — instead of an open demo). Only app pages, only from our page.
  const router = useRouter();
  useEffect(() => {
    if (!isDemo || window.self === window.top) return;
    const onNav = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "pf-demo-nav") return;
      const path = String(e.data.path ?? "");
      if (/^\/app(\/[a-z-]+)?$/.test(path) && path !== window.location.pathname) router.push(path);
    };
    window.addEventListener("message", onNav);
    return () => window.removeEventListener("message", onNav);
  }, [isDemo, router]);
  useEffect(() => {
    if (!isDemo || window.self === window.top) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== "pf-demo-set") return;
      const v = Number(e.data.value), kind = e.data.kind;
      if (!(v >= 0) || v > 1e9) return;
      update((d) => {
        if (kind === "pay") {
          const now = new Date(), key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
          const salary = salaryTest(d);
          return {
            ...d,
            profile: { ...d.profile, expected_net_monthly: v.toFixed(2) },
            incomeRecords: d.incomeRecords.map((r) => (r.month.slice(0, 7) === key ? { ...r, net_amount: v.toFixed(2) } : r)),
            transactions: d.transactions.map((t) => (t.type === "income" && !t.deleted_at && t.date.slice(0, 7) === key && salary(t) ? { ...t, amount: v.toFixed(2) } : t)),
          };
        }
        if (kind === "home") {
          const first = live(d.properties).sort((a, b) => a.sort_order - b.sort_order)[0];
          return first ? { ...d, properties: d.properties.map((x) => (x.id === first.id ? { ...x, value: v.toFixed(2) } : x)) } : d;
        }
        if (kind === "inv") {
          const total = live(d.holdings).reduce((t, h) => t + (market?.[h.id]?.at(-1)?.[1] ?? num(h.cost_basis)), 0);
          if (!(total > 0)) return d;
          const f = v / total;
          return { ...d, holdings: d.holdings.map((h) => (h.deleted_at ? h : { ...h, quantity: String(num(h.quantity) * f), cost_basis: h.cost_basis == null ? null : String(num(h.cost_basis) * f) })) };
        }
        return d;
      });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isDemo, update, market]);

  const addCategory = useCallback(
    async (c: NewCategory) => {
      const sort_order = Math.max(-1, ...(current?.categories ?? []).map((x) => x.sort_order)) + 1;
      const fields = { ...c, is_default: false, sort_order, parent_id: c.parent_id ?? null };
      const row = { ...fields, id: crypto.randomUUID(), updated_at: new Date().toISOString(), deleted_at: null } as Category;
      if (source === "supabase" && supabase) {
        const { data, error } = await supabase.from("categories").insert({ ...fields, id: row.id }).select().single();
        if (error) throw error;
        Object.assign(row, data);
      }
      update((d) => ({ ...d, categories: [...d.categories, row] }));
      return row;
    },
    [current, source, supabase, update],
  );

  const updateCategory = useCallback(
    async (id: string, patch: Partial<Pick<Category, "name" | "icon" | "color_hex" | "is_fixed_expense">>) => {
      if (source === "supabase" && supabase) {
        const { error } = await supabase.from("categories").update(patch).eq("id", id);
        if (error) throw error;
      }
      update((d) => ({ ...d, categories: d.categories.map((c) => (c.id === id ? { ...c, ...patch, updated_at: new Date().toISOString() } : c)) }));
    },
    [source, supabase, update],
  );

  // Starter categories arrive in English (signup seed); a user in another
  // language would see "Groceries", "Rent"… and, on her setup, Bart's mother
  // deleted the wrong ones (28 Nov). Rename the untouched starters into the
  // app's language, once per load. A starter the user renamed is left alone.
  const localized = useRef(false);
  useEffect(() => {
    if (localized.current || !current || (source !== "vault" && source !== "supabase") || lang() === "en") return;
    localized.current = true;
    const renames = current.categories
      .filter((c) => !c.deleted_at && c.is_default && STARTER_NAMES.includes(c.name) && t(c.name) && t(c.name) !== c.name)
      .map((c) => ({ id: c.id, name: t(c.name) }));
    // After this render, not inside it (each rename updates the data).
    if (renames.length) void Promise.resolve().then(async () => { for (const r of renames) await updateCategory(r.id, { name: r.name }).catch(() => {}); });
  }, [current, source, updateCategory]);

  const deleteCategory = useCallback(
    async (id: string) => {
      if (!current) return;
      const cat = current.categories.find((c) => c.id === id);
      if (!cat) return;
      const gone = new Set([id, ...current.categories.filter((c) => c.parent_id === id).map((c) => c.id)]);
      const moveTo = cat.parent_id; // a sub's transactions go to its parent
      const stamp = new Date().toISOString();
      if (source === "supabase" && supabase) {
        const ids = [...gone];
        const r1 = await supabase.from("transactions").update({ category_id: moveTo }).in("category_id", ids);
        if (r1.error) throw r1.error;
        const r2 = await supabase.from("budgets").update({ deleted_at: stamp }).in("category_id", ids);
        if (r2.error) throw r2.error;
        const r3 = await supabase.from("categories").update({ deleted_at: stamp }).in("id", ids);
        if (r3.error) throw r3.error;
      }
      update((d) => ({
        ...d,
        categories: d.categories.filter((c) => !gone.has(c.id)),
        transactions: d.transactions.map((t) => (t.category_id && gone.has(t.category_id) ? { ...t, category_id: moveTo } : t)),
        budgets: d.budgets.filter((b) => !(b.category_id && gone.has(b.category_id))),
      }));
    },
    [current, source, supabase, update],
  );

  const reorderCategories = useCallback(
    async (orderedIds: string[]) => {
      // sort_order is shared with iOS (Category.sortOrder), so a new order
      // follows the user to every device. Only rows whose position changed
      // are written; local state updates first so the drop feels instant.
      if (!current) return;
      const pos = new Map(orderedIds.map((id, i) => [id, i]));
      const changed = current.categories
        .filter((c) => pos.has(c.id) && pos.get(c.id) !== c.sort_order)
        .map((c) => ({ id: c.id, sort_order: pos.get(c.id)! }));
      if (changed.length === 0) return;
      const next = new Map(changed.map((c) => [c.id, c.sort_order]));
      update((d) => ({ ...d, categories: d.categories.map((c) => (next.has(c.id) ? { ...c, sort_order: next.get(c.id)! } : c)) }));
      if (source === "supabase" && supabase) {
        const results = await Promise.all(
          changed.map((c) => supabase.from("categories").update({ sort_order: c.sort_order }).eq("id", c.id)),
        );
        const failed = results.find((r) => r.error);
        if (failed?.error) throw failed.error;
      }
    },
    [current, source, supabase, update],
  );

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      // The profile row may not exist yet (new account): upsert it. Shared
      // with iOS, so a new currency follows the user to every device.
      if (source === "supabase" && supabase) {
        const { data: auth } = await supabase.auth.getSession();
        const userId = auth.session?.user.id;
        if (!userId) throw new Error("You're signed out. Sign in again to save settings.");
        // The setup status and check-in days live only in the account's copy (no column).
        const { onboarding: _o, checkin_days: _d, runway_goal: _r, year_closes: _y, ai_consent_at: _a, country: _c, known_extras: _k, ...columns } = patch;
        void _o; void _d; void _r; void _y; void _a; void _c; void _k;
        const { error } = await supabase.from("profiles").upsert({ user_id: userId, ...columns, updated_at: new Date().toISOString() });
        if (error) throw error;
      }
      update((d) => ({ ...d, profile: { ...d.profile, ...patch } }));
    },
    [source, supabase, update],
  );

  const saveAccount = useCallback(
    async (a: { id?: string; name: string; type: Account["type"]; balance: number }) => {
      const existing = a.id ? current?.accounts.find((x) => x.id === a.id) : undefined;
      const row: Account = existing
        ? { ...existing, name: a.name, type: a.type, balance: a.balance.toFixed(2), updated_at: new Date().toISOString() }
        : { id: crypto.randomUUID(), name: a.name, type: a.type, balance: a.balance.toFixed(2), institution: null, is_default: false, updated_at: new Date().toISOString(), deleted_at: null };
      if (source === "supabase" && supabase) {
        const { error } = existing
          ? await supabase.from("accounts").update({ name: row.name, type: row.type, balance: row.balance }).eq("id", row.id)
          : await supabase.from("accounts").insert({ id: row.id, name: row.name, type: row.type, balance: row.balance, is_default: false });
        if (error) throw error;
      }
      update((d) => ({ ...d, accounts: [...d.accounts.filter((x) => x.id !== row.id), row] }));
      return row.id;
    },
    [current, source, supabase, update],
  );

  const setBudget = useCallback(
    async (categoryId: string, month: Date, amount: number) => {
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-01`;
      const existing = current?.budgets.find((b) => b.category_id === categoryId && b.month.slice(0, 10) === key && !b.deleted_at);
      const row: Budget = existing
        ? { ...existing, amount: amount.toFixed(2), updated_at: new Date().toISOString() }
        : { id: crypto.randomUUID(), category_id: categoryId, amount: amount.toFixed(2), month: key, updated_at: new Date().toISOString(), deleted_at: null };
      if (source === "supabase" && supabase) {
        const { error } = existing
          ? await supabase.from("budgets").update({ amount: row.amount }).eq("id", row.id)
          : await supabase.from("budgets").insert({ id: row.id, category_id: categoryId, amount: row.amount, month: key });
        if (error) throw error;
      }
      update((d) => ({ ...d, budgets: [...d.budgets.filter((b) => b.id !== row.id), row] }));
    },
    [current, source, supabase, update],
  );

  // ---- Progress ---------------------------------------------------------------
  const insertRows = useCallback(
    async <K extends "monthCloses" | "achievements" | "activityDays">(key: K, table: string, rows: Omit<FinanceData[K][number], "updated_at" | "deleted_at">[]) => {
      if (!rows.length) return;
      if (source === "supabase" && supabase) {
        const { error } = await supabase.from(table).insert(rows as never);
        if (error && !/duplicate/.test(error.message)) throw error;
      }
      const stamped = rows.map((r) => ({ ...r, updated_at: new Date().toISOString(), deleted_at: null })) as FinanceData[K];
      update((d) => ({ ...d, [key]: [...(d[key] as FinanceData[K]), ...stamped] }));
    },
    [source, supabase, update],
  );

  const awardBadges = useCallback(
    async (badges: { code: string; points: number }[]) => {
      const have = new Set((current?.achievements ?? []).filter((a) => !a.deleted_at).map((a) => a.code));
      const fresh = badges.filter((b) => !have.has(b.code));
      await insertRows("achievements", "achievements", fresh.map((b) => ({ id: crypto.randomUUID(), code: b.code, points: b.points, earned_at: new Date().toISOString() })));
    },
    [current, insertRows],
  );

  const closeMonth = useCallback(
    async (month: Date, summary: MonthClose["summary"], points: number, badges: { code: string; points: number }[]) => {
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-01`;
      await insertRows("monthCloses", "month_closes", [{ id: crypto.randomUUID(), month: key, closed_at: new Date().toISOString(), summary, points }]);
      await awardBadges(badges);
    },
    [insertRows, awardBadges],
  );

  // One activity row per day the app is used (streaks).
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const hasToday = !!current?.activityDays?.some((a) => a.day.slice(0, 10) === today && !a.deleted_at);
  useEffect(() => {
    if (current && !hasToday) queueMicrotask(() => void insertRows("activityDays", "activity_days", [{ id: crypto.randomUUID(), day: today }]).catch(() => {}));
  }, [current, hasToday, today, insertRows]);


  // ---- Real estate ------------------------------------------------------------
  // Generic upsert/soft-delete for the two real-estate tables.
  const upsertRow = useCallback(
    async <K extends "properties" | "mortgageParts" | "goals" | "insurancePolicies">(key: K, table: string, row: Omit<FinanceData[K][number], "updated_at" | "deleted_at" | "id"> & { id?: string }) => {
      const list = (current?.[key] ?? []) as FinanceData[K];
      const existing = row.id ? list.find((x) => x.id === row.id) : undefined;
      const id = row.id ?? crypto.randomUUID();
      const { id: _drop, ...fields } = row;
      void _drop;
      if (source === "supabase" && supabase) {
        const { error } = existing ? await supabase.from(table).update(fields).eq("id", id) : await supabase.from(table).insert({ ...fields, id });
        if (error) throw error;
      }
      const full = { ...(existing ?? {}), ...fields, id, updated_at: new Date().toISOString(), deleted_at: null } as FinanceData[K][number];
      update((d) => ({ ...d, [key]: [...(d[key] as FinanceData[K]).filter((x) => x.id !== id), full] }));
      return id;
    },
    [current, source, supabase, update],
  );
  const softDelete = useCallback(
    async (key: "properties" | "mortgageParts" | "goals" | "insurancePolicies" | "achievements" | "holdings" | "accounts", table: string, id: string) => {
      if (source === "supabase" && supabase) {
        const { error } = await supabase.from(table).update({ deleted_at: new Date().toISOString() }).eq("id", id);
        if (error) throw error;
      }
      update((d) => ({
        ...d,
        [key]: (d[key] as { id: string }[]).filter((x) => x.id !== id),
        ...(key === "properties" ? { mortgageParts: d.mortgageParts.filter((m) => m.property_id !== id) } : {}),
      }));
    },
    [source, supabase, update],
  );
  const saveProperty = useCallback((p: Parameters<FinanceState["saveProperty"]>[0]) => upsertRow("properties", "properties", p), [upsertRow]);
  const deleteProperty = useCallback((id: string) => softDelete("properties", "properties", id), [softDelete]);
  const saveMortgagePart = useCallback(async (m: Parameters<FinanceState["saveMortgagePart"]>[0]) => { await upsertRow("mortgageParts", "mortgage_parts", m); }, [upsertRow]);
  const deleteMortgagePart = useCallback((id: string) => softDelete("mortgageParts", "mortgage_parts", id), [softDelete]);
  const saveGoal = useCallback(async (g: Parameters<FinanceState["saveGoal"]>[0]) => { await upsertRow("goals", "goals", g); }, [upsertRow]);
  const deleteGoal = useCallback((id: string) => softDelete("goals", "goals", id), [softDelete]);
  const undoCheckin = useCallback(async (code: string) => {
    if (!code.startsWith("checkin:")) return; // badges stay earned
    const row = (current?.achievements ?? []).find((a) => a.code === code && !a.deleted_at);
    if (row) await softDelete("achievements", "achievements", row.id);
  }, [current, softDelete]);
  const savePolicy = useCallback(async (x: Parameters<FinanceState["savePolicy"]>[0]) => { await upsertRow("insurancePolicies", "insurance_policies", x); }, [upsertRow]);
  const deletePolicy = useCallback((id: string) => softDelete("insurancePolicies", "insurance_policies", id), [softDelete]);
  const deleteHolding = useCallback((id: string) => softDelete("holdings", "holdings", id), [softDelete]);
  // A closed bank account (Bart, 2 Dec: "geen gezamenlijke rekening meer").
  // Its bookings stay (still spending/income); only its balance leaves.
  const removeAccount = useCallback(async (id: string) => {
    if (current?.accounts.find((a) => a.id === id)?.is_default) throw new Error(t("Your main account can't be removed"));
    await softDelete("accounts", "accounts", id);
  }, [current, softDelete]);
  const updateHolding = useCallback(async (id: string, patch: Parameters<FinanceState["updateHolding"]>[1]) => {
    if (source === "supabase" && supabase) {
      const { error } = await supabase.from("holdings").update(patch).eq("id", id);
      if (error) throw error;
    }
    update((d) => ({ ...d, holdings: d.holdings.map((h) => (h.id === id ? { ...h, ...patch, updated_at: new Date().toISOString() } : h)) }));
  }, [source, supabase, update]);

  // Loans live only in the account's copy / the local file (no table).
  const saveLoan = useCallback(async (l: Parameters<FinanceState["saveLoan"]>[0]) => {
    const id = l.id ?? crypto.randomUUID();
    update((d) => {
      const list = d.loans ?? [];
      const existing = list.find((x) => x.id === id);
      const full = { ...(existing ?? {}), ...l, id, updated_at: new Date().toISOString(), deleted_at: null } as Loan;
      return { ...d, loans: [...list.filter((x) => x.id !== id), full] };
    });
    return id;
  }, [update]);
  const deleteLoan = useCallback(async (id: string) => {
    update((d) => ({ ...d, loans: (d.loans ?? []).filter((x) => x.id !== id) }));
  }, [update]);
  const addHolding = useCallback(async (h: Parameters<FinanceState["addHolding"]>[0]) => {
    const row = { ...h, id: crypto.randomUUID(), updated_at: new Date().toISOString(), deleted_at: null } as Holding;
    if (source === "supabase" && supabase) {
      const { id, updated_at: _u, deleted_at: _d, ...fields } = row;
      void _u; void _d;
      const { error } = await supabase.from("holdings").insert({ ...fields, id });
      if (error) throw error;
    }
    update((d) => ({ ...d, holdings: [...d.holdings, row] }));
  }, [source, supabase, update]);

  // ---- Balance sheet ----------------------------------------------------------
  const monthIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;

  const upsertValue = useCallback(
    async (itemId: string, month: Date, value: number) => {
      const key = monthIso(month);
      const existing = current?.balanceValues.find((v) => v.item_id === itemId && v.month.slice(0, 10) === key && !v.deleted_at);
      const row: BalanceValue = existing
        ? { ...existing, value: value.toFixed(2), updated_at: new Date().toISOString() }
        : { id: crypto.randomUUID(), item_id: itemId, month: key, value: value.toFixed(2), updated_at: new Date().toISOString(), deleted_at: null };
      if (source === "supabase" && supabase) {
        const { error } = existing
          ? await supabase.from("balance_values").update({ value: row.value }).eq("id", row.id)
          : await supabase.from("balance_values").insert({ id: row.id, item_id: itemId, month: key, value: row.value });
        if (error) throw error;
      }
      update((d) => ({ ...d, balanceValues: [...d.balanceValues.filter((v) => v.id !== row.id), row] }));
    },
    [current, source, supabase, update],
  );

  const setBalanceValue = useCallback(
    async (itemId: string, month: Date, value: number) => {
      const isCurrent = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
      if (isCurrent) {
        if (source === "supabase" && supabase) {
          const { error } = await supabase.from("balance_items").update({ current_value: value.toFixed(2) }).eq("id", itemId);
          if (error) throw error;
        }
        update((d) => ({ ...d, balanceItems: d.balanceItems.map((i) => (i.id === itemId ? { ...i, current_value: value.toFixed(2) } : i)) }));
      }
      await upsertValue(itemId, month, value);
    },
    [now, source, supabase, update, upsertValue],
  );

  const addBalanceItem = useCallback(
    async (item: { name: string; side: BalanceItem["side"]; value: number }) => {
      const sort_order = Math.max(-1, ...(current?.balanceItems ?? []).map((i) => i.sort_order)) + 1;
      const row: BalanceItem = {
        id: crypto.randomUUID(),
        name: item.name,
        side: item.side,
        current_value: item.value.toFixed(2),
        sort_order,
        updated_at: new Date().toISOString(),
        deleted_at: null,
      };
      if (source === "supabase" && supabase) {
        const { error } = await supabase.from("balance_items").insert({ id: row.id, name: row.name, side: row.side, current_value: row.current_value, sort_order });
        if (error) throw error;
      }
      update((d) => ({ ...d, balanceItems: [...d.balanceItems, row] }));
      await upsertValue(row.id, new Date(now.getFullYear(), now.getMonth(), 1), item.value);
    },
    [current, now, source, supabase, update, upsertValue],
  );

  const renameBalanceItem = useCallback(
    async (itemId: string, name: string) => {
      if (source === "supabase" && supabase) {
        const { error } = await supabase.from("balance_items").update({ name }).eq("id", itemId);
        if (error) throw error;
      }
      update((d) => ({ ...d, balanceItems: d.balanceItems.map((i) => (i.id === itemId ? { ...i, name } : i)) }));
    },
    [source, supabase, update],
  );

  const deleteBalanceItem = useCallback(
    async (itemId: string) => {
      // Soft delete, like every table, so other devices hear about it.
      if (source === "supabase" && supabase) {
        const { error } = await supabase.from("balance_items").update({ deleted_at: new Date().toISOString() }).eq("id", itemId);
        if (error) throw error;
      }
      update((d) => ({ ...d, balanceItems: d.balanceItems.filter((i) => i.id !== itemId), balanceValues: d.balanceValues.filter((v) => v.item_id !== itemId) }));
    },
    [source, supabase, update],
  );

  const signOut = useCallback(async () => {
    try {
      sessionStorage.removeItem(DEMO_KEY);
      sessionStorage.removeItem(LOCAL_KEY);
    } catch {}
    if (phase.kind === "ready" && phase.source === "local") return setPhase(supabase ? { kind: "signed-out" } : { kind: "starting" });
    if (!supabase) return startDemo(); // demo is the only mode without Supabase config
    if (vaultRef.current) await vaultBusy.current.then(pushVault).catch(() => {});
    vaultRef.current = null;
    latest.current = null;
    setVaultStatus(null);
    setVaultRemembered(false);
    await forgetKeys();
    await supabase.auth.signOut();
    setPhase({ kind: "signed-out" });
  }, [supabase, startDemo, phase, pushVault]);

  const deleteAccount = useCallback(async () => {
    if (!supabase || phase.kind !== "ready" || (phase.source !== "vault" && phase.source !== "supabase")) throw new Error(t("Sign in first."));
    const { data: auth } = await supabase.auth.getSession();
    const token = auth.session?.access_token;
    if (!token) throw new Error(t("Sign in first."));
    const res = await fetch("/api/account/delete", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(t(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Something went wrong."));
    const { error } = await supabase.rpc("delete_my_account");
    if (error) throw new Error(error.message);
    // Nothing is saved any more: the vault went with the account.
    vaultRef.current = null;
    latest.current = null;
    setVaultStatus(null);
    setVaultRemembered(false);
    await forgetKeys();
    try {
      localStorage.removeItem("pf-onboarding-draft");
    } catch {}
    await supabase.auth.signOut().catch(() => {});
    setPhase({ kind: "signed-out" });
  }, [supabase, phase]);

  const storedData = useCallback(() => (phase.kind === "ready" ? phase.data : (null as unknown as FinanceData)), [phase]);
  const restoreLocal = useCallback((d: FinanceData) => {
    setPhase((p) => (p.kind === "ready" && p.source === "local" ? { ...p, data: d } : p));
  }, []);

  const addDocument = useCallback(async (d: FinanceDocument) => {
    if (source !== "local") throw new Error("Documents can be kept with local data for now.");
    update((x) => ({ ...x, documents: [...(x.documents ?? []), d] }));
  }, [source, update]);
  const removeDocument = useCallback(async (id: string) => {
    if (source === "local") await fetch(`${LOCAL_API.replace("local-data", "local-docs")}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    update((x) => ({ ...x, documents: (x.documents ?? []).filter((d) => d.id !== id) }));
  }, [source, update]);

  // The screens before the app have their own LanguageRoot (the app's sits
  // inside this provider), so the language picker there switches them too.
  if (phase.kind === "signed-out")
    return (
      <LanguageRoot>
        <div className="pf-solo">
          <SignIn onDemo={DEV ? startDemo : undefined} onLocal={localFile === "has" ? () => void startLocal() : undefined} onLocalNew={localFile === "missing" ? () => void startLocal(true) : undefined} />
        </div>
      </LanguageRoot>
    );
  if (phase.kind === "locked" && supabase)
    return (
      <LanguageRoot>
      <div className="pf-solo">
        <VaultUnlock
          supabase={supabase}
          email={phase.session.user.email ?? null}
          hasVault={phase.hasVault}
          start={() => loadAll(supabase)}
          onUnlocked={async (data, vault, at, remember, repaired) => {
            if (remember) await rememberKeys(phase.session.user.id, await vault.keys());
            opened({ data, vault, at, remembered: remember, repaired }, phase.session);
          }}
          onSignOut={() => void signOut()}
        />
      </div>
      </LanguageRoot>
    );
  if (phase.kind === "error")
    return (
      <div className="pf-solo">
        <div className="pf-card" style={{ padding: 20, maxWidth: 480 }}>
          <strong>{t("Couldn't load your data")}</strong>
          <p style={{ color: "var(--pf-ink-2)", margin: "6px 0 14px" }}>{phase.message}</p>
          <button className="pf-button" onClick={() => location.reload()}>{t("Try again")}</button>
        </div>
      </div>
    );
  // Also wait (briefly) for the first market prices, so nothing jumps after it shows.
  if (phase.kind !== "ready" || !marketSettled) return <div className="pf-solo pf-loading" aria-busy="true" />;

  return (
    <FinanceContext.Provider
      value={{ data: shown ?? phase.data, source: phase.source, now, email: phase.email, vaultStatus, vaultProtected, lock, setPassphrase, vaultHistory, openVaultVersion, restoreVaultVersion, addTransaction, addTransactions, updateTransaction, addCategory, updateCategory, deleteCategory, updateProfile, addBalanceItem, setBalanceValue, saveAccount, removeAccount, setBudget, saveProperty, deleteProperty, saveMortgagePart, deleteMortgagePart, closeMonth, awardBadges, undoCheckin, saveGoal, deleteGoal, savePolicy, deletePolicy, saveLoan, deleteLoan, addHolding, updateHolding, deleteHolding, rewrite: update, renameBalanceItem, deleteBalanceItem, deleteTransaction, reorderCategories, signOut, deleteAccount, storedData, restoreLocal, addDocument, removeDocument }}
    >
      {children}
      {stale && (
        <div className="pf-stale" role="alert">
          <span>{t("Your data was changed elsewhere (another tab or window). This tab's last change wasn't saved.")}</span>
          <button className="pf-button" onClick={() => location.reload()}>{t("Reload")}</button>
        </div>
      )}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used inside <FinanceProvider>");
  return ctx;
}
