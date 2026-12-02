// Mirrors supabase/migrations/0001_init.sql and the iOS SwiftData models.
// Money is Postgres `numeric`. Supabase returns it as a JSON number, demo data
// uses strings; either way it's converted with Number() only at the point of
// display or summing.

export type UUID = string;
export type Money = string | number;

export type AccountType = "checking" | "savings" | "credit" | "cash" | "investment";
export type TransactionType = "expense" | "income";
export type AssetType = "crypto" | "stock" | "metal";
export type AppearanceMode = "system" | "light" | "dark";

type Synced = {
  id: UUID;
  updated_at: string;
  deleted_at: string | null;
};

/** Someone in the household: incomes are theirs, expenses can be paid by
 *  them (or shared). */
export type HouseholdMember = { id: string; name: string; color: string };

export type Profile = {
  /** Two or more people keep these books together (empty / one = just me). */
  household?: HouseholdMember[];
  currency_code: string;
  appearance_mode: AppearanceMode;
  expected_gross_monthly: Money | null;
  expected_net_monthly: Money | null;
  payday_day: number | null;
  income_reminders: boolean;
  /** How often the books check-in comes round (lib/finance/checkin). */
  checkin_interval?: "daily" | "twice-weekly" | "weekly";
  /** The weekdays a check-in period starts on (0 = Sunday); two for twice a
   *  week, one for weekly. Account copy only (no column). */
  checkin_days?: number[];
  /** Runway goal: how many months your accounts should carry fixed costs
   *  and budgets without income (default 6). Account copy only (no column). */
  runway_goal?: number;
  /** The setup (onboarding): which route was taken and which questions are
   *  answered, so the dashboard can offer to finish a quick start; `hidden`
   *  = the person put that card away. */
  onboarding?: { route: "quick" | "complete"; steps: string[]; hidden?: boolean };
  /** Closed years (lib/finance/yearCloseModel). `accounts_start`: each
   *  account's balance at the start of that year, as it was before the close
   *  moved it on to the next year — so the year can still be told later.
   *  Account copy only (no column). */
  year_closes?: YearClose[];
  /** When the person agreed to documents being read by AI (ReadWithAI).
   *  Account copy only (no column). */
  ai_consent_at?: string | null;
  /** Where the person lives (ISO 3166 code, "NL"), for rules that differ per
   *  country; null = guessed from the device (lib/finance/countries).
   *  Account copy only (no column). */
  country?: string | null;
  /** Known extras that come once a year (holiday pay in May, a 13th month,
   *  the tax refund, the yearly car insurance): the forecast and the payday
   *  outlook count them in their month (lib/finance/extras.ts). Account copy
   *  only (no column). */
  known_extras?: KnownExtra[];
};

export type KnownExtra = {
  id: string;
  name: string;
  type: "income" | "expense";
  /** 1–12. */
  month: number;
  /** Day of the month it usually comes (clamped to short months). */
  day: number;
  amount: Money;
};

export type YearClose = {
  year: number;
  closed_at: string;
  accounts_start: Record<string, number>;
  summary: { income: number; spent: number; saved: number; savingsRate: number; equity: number };
  points: number;
};

export type Account = Synced & {
  name: string;
  type: AccountType;
  balance: Money;
  institution: string | null;
  is_default: boolean;
};

export type Category = Synced & {
  name: string;
  icon: string; // SF Symbol name — mapped to a web icon in components/finance/CategoryIcon
  color_hex: string;
  is_default: boolean;
  is_income_category: boolean;
  is_fixed_expense: boolean;
  sort_order: number;
  parent_id: UUID | null;
};

export type Budget = Synced & {
  category_id: UUID | null;
  amount: Money;
  month: string; // YYYY-MM-01
};

export type Transaction = Synced & {
  amount: Money; // always positive; sign comes from `type`
  type: TransactionType;
  date: string;
  note: string | null;
  is_auto_income: boolean;
  is_fixed_expense: boolean;
  recurrence_id: UUID | null;
  category_id: UUID | null;
  account_id: UUID | null;
  /** Income only: the amount before tax and deductions (migration 0007);
   *  null / missing = gross equals net. */
  gross_amount?: Money | null;
  /** Household member (migration 0010): who earned it (income) or who paid
   *  (expense); null = shared / not set. */
  person_id?: string | null;
  /** Filled in by an estimate for an earlier month (lib/finance/estimate.ts)
   *  and not confirmed yet: "Klopt" or editing the row clears it. Only in
   *  the account copy (vault), not in the old tables. */
  estimated?: boolean | null;
  /** Expense spread over this many months (migration 0008); null = one-off. */
  spread_months?: number | null;
  /** Expense only (migration 0011): paid on someone else's behalf, to be
   *  paid back ("voorgeschoten"). Not spending: it left the account, and the
   *  balance sheet shows it under Amounts to receive until `repaid_at`. */
  advance?: boolean | null;
  /** An advance: when it came back (on the same account); null = still open. */
  repaid_at?: string | null;
  /** An advance: when it's expected back (the dashboard reminds from three
   *  days before; Bart, 20 Nov). Null = no date. */
  expected_back?: string | null;
  /** Expense only (migration 0018): repayment of a debt — the id of a Loan
   *  or a mortgage part (Bart, 25 Nov). Not spending: it leaves the account
   *  and lowers that debt (equity stays). Null = not a repayment. */
  repays?: string | null;
  /** Runtime only (never stored): a monthly part of a spread expense — the
   *  original purchase, and which part of how many this is. */
  spread_of?: Transaction;
  spread_index?: number;
  spread_total?: number;
};

export type IncomeRecord = Synced & {
  month: string;
  gross_amount: Money;
  net_amount: Money;
  is_actual: boolean;
  confirmed_date: string | null;
  transaction_id: UUID | null;
};

export type Holding = Synced & {
  symbol: string;
  name: string;
  asset_type: AssetType;
  quantity: Money;
  cost_basis: Money | null;
  cost_basis_currency: string | null;
  date_added: string;
};

/** A balance sheet post the user keeps (home, mortgage, loan…). */
export type BalanceItem = Synced & {
  name: string;
  side: "asset" | "liability";
  current_value: Money;
  sort_order: number;
};

/** A post's value at the end of a month (month = YYYY-MM-01). */
export type BalanceValue = Synced & {
  item_id: UUID;
  month: string;
  value: Money;
};

/** Another loan (study, car, personal…; lib/finance/loans.ts): what was
 *  left on `start_date`, the annual rate in %, and the monthly payment — the
 *  debt goes down by itself from there. Kept in the account's copy (vault)
 *  and the local file; no Supabase table. */
export type LoanKind = "student" | "car" | "personal" | "credit" | "other";
export type Loan = Synced & {
  name: string;
  kind: LoanKind;
  balance: Money;
  rate: Money;
  monthly: Money;
  start_date: string;
  sort_order: number;
  /** What was borrowed at the very start (Bart, 2 Dec: "hoeveel het was");
   *  null = not known. Only for showing progress — the maths runs from the
   *  stand (`balance` on `start_date`). */
  original?: Money | null;
  /** Payments already made on `start_date` (the ones since count on top);
   *  null = not entered — estimated from `original` when it's there
   *  (loans.ts termsOf). */
  terms_paid?: number | null;
};

/** A home or other property (real-estate module). */
export type Property = Synced & {
  name: string;
  value: Money;
  value_date: string | null;
  purchase_price: Money | null;
  purchase_date: string | null;
  /** Which country's rules apply ('INTL' = none). */
  country: "INTL" | "NL";
  /** The tax refund on the mortgage interest per month, your own amount
   *  (NL: voorlopige teruggaaf); null = use the estimate. */
  tax_refund_monthly?: Money | null;
  /** What renting a similar home would cost per month (Rent or buy). */
  comparable_rent?: Money | null;
  sort_order: number;
};

/** One loan part ("leningdeel") of a mortgage on a property. */
export type MortgagePartRow = Synced & {
  property_id: UUID;
  name: string;
  kind: "annuity" | "linear" | "interest_only";
  principal: Money;
  /** Annual rate in %. */
  rate: Money;
  fixed_until: string | null;
  start_date: string;
  term_months: number;
  nhg: boolean;
  extra_monthly: Money;
  sort_order: number;
};

/** A closed month with a snapshot of how it went. */
export type MonthClose = Synced & {
  month: string; // YYYY-MM-01
  closed_at: string;
  summary: { income: number; spent: number; saved: number; savingsRate: number; equity: number; allBudgetsKept: boolean; rings: number };
  points: number;
};

export type Goal = Synced & {
  kind: "save" | "debt" | "equity" | "category_limit";
  name: string;
  target: Money;
  /** Where it stood when the goal was made. */
  start_value: Money;
  target_date: string | null;
  category_id: UUID | null;
  achieved_at: string | null;
  sort_order: number;
  created_at?: string;
};

export type Achievement = Synced & { code: string; earned_at: string; points: number };

export type ActivityDay = Synced & { day: string };

/** An insurance policy (insurance module). */
export type InsurancePolicy = Synced & {
  kind: "health" | "home" | "contents" | "liability" | "car" | "travel" | "life" | "disability" | "legal" | "pet" | "other";
  name: string;
  insurer: string;
  premium: Money;
  period: "month" | "quarter" | "year";
  deductible: Money;
  coverage: Money | null;
  start_date: string | null;
  renewal_date: string | null;
  notice_months: number;
  notes: string;
  sort_order: number;
};

export type FinanceData = {
  profile: Profile;
  accounts: Account[];
  categories: Category[];
  budgets: Budget[];
  transactions: Transaction[];
  incomeRecords: IncomeRecord[];
  holdings: Holding[];
  balanceItems: BalanceItem[];
  balanceValues: BalanceValue[];
  properties: Property[];
  mortgageParts: MortgagePartRow[];
  /** Other loans (lib/finance/loans.ts); missing in older copies. */
  loans?: Loan[];
  monthCloses: MonthClose[];
  goals: Goal[];
  achievements: Achievement[];
  activityDays: ActivityDay[];
  insurancePolicies: InsurancePolicy[];
  /** Runtime only (never stored): the advances, taken out of `transactions`
   *  so no screen counts them as spending (lib/finance/advances.ts). */
  advances?: Transaction[];
  /** Runtime only: repayments of a debt, out of `transactions` (repayments.ts). */
  repayments?: Transaction[];
  /** Year-end stands from before the app (imported history): assets and
   *  liabilities per year — the dashboard draws equity over the years from
   *  them. Local data only for now (no Supabase table yet). */
  yearSnapshots?: { year: number; assets: Money; liabilities: Money }[];
  /** Imported spending history: a year's total per category (from before
   *  transactions were kept). Charts spread it evenly over the months that
   *  have no transactions. Local data only for now. */
  yearCategoryTotals?: { year: number; category_id: string | null; amount: Money }[];
  /** Imported income history: a year's total income received (net, all
   *  sources) and gross salary if known. Spread like yearCategoryTotals. */
  yearIncomeTotals?: { year: number; amount: Money; gross?: Money | null; grossEstimated?: boolean }[];
  /** Documents kept with the data (payslips…): the file itself lives in
   *  private storage (local: .private/docs via /api/local-docs). */
  documents?: FinanceDocument[];
  /** Runtime only (never stored): each holding's market value over time in
   *  the profile currency, [unix ms, value] by holding id, from live quotes
   *  (FinanceProvider). Missing = value holdings at cost. */
  market?: Record<string, [number, number][]>;
};

/** A stored document, e.g. a payslip for a month. */
export type FinanceDocument = {
  id: string;
  kind: "payslip" | "other";
  /** The month it belongs to (YYYY-MM-01). */
  month: string | null;
  /** Household member it belongs to (null = shared / not set). */
  person_id?: string | null;
  name: string;
  mime: string;
  size: number;
  added_at: string;
  /** Figures read from it (payslips). */
  extracted?: { gross: number | null; net: number | null; tax: number | null } | null;
};
