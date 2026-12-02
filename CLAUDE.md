# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

**Personal Finance**: the website (product homepage, /updates, /academy, legal pages) and the web app at `/app`. It is one of three clients on one backend. The iOS/iPadOS/Mac app is in the sibling repo `../Personal Finance` (SwiftUI), and Android is in `personal-finance-android`.

The project log is `docs/PROJECT_STATUS.md`:
- Read its **START HERE** block at the start of a session. When Bart says "zeg waar we gebleven waren", summarise that block first.
- Add to the log at the end of a session and commit it. Bart works on two computers (Mac + a Windows work laptop) and they sync through GitHub.
- The file is long. Read the START HERE block and the reference sections ("The product", "Bart's private data", "Running it", "Languages", "Design rules"). Skip the dated logs unless you need history.

## Commands

Node may not be on PATH. If not, use `export PATH=~/.local/node/bin:$PATH`.

```bash
npx next dev -p 3000 -H localhost      # dev server → http://localhost:3000/app
npm run build                           # production build (do this before going live)
npm run lint
npx tsc --noEmit
npm run test:calc                       # unit tests: lib/finance/tests + lib/billing/tests (node --test)
node --test lib/finance/tests/spread.test.mjs     # a single test file
npm run test:logic                      # cross-screen consistency on fictional data, 3 time zones
node scripts/app-logic.mjs --file .private/finance.json   # the same checks on Bart's real data (local only)
npm run test:db                         # Supabase schema tests (PGlite)
```

- Unit tests are plain Node `.mjs` files. They import the `.ts` sources directly. `lib/finance/tests/tsAlias.mjs` resolves the `@/` alias, extensionless imports and JSON for them.
- Browser tests need the dev server running and `npm i --no-save puppeteer-core jiti`:
  - `node scripts/app-test.mjs [nl en ar ja]`: every page, laptop and phone. Writes `out/app-test/`.
  - `node scripts/app-e2e.mjs`: adds an entry, checks it appears everywhere, removes it.
- The browser tests set the cookie `pf-local-file=test`, so the dev server only touches `.private/test/finance.json`.
- Run `npm run test:logic` before anything goes live.

## Deploying (ask Bart first)

- `main` is the live site. Pushing to `main` deploys through Vercel to yourfinanceacademy.com.
- Work happens on `web-app` or a feature branch, then goes live with `git push origin <branch>:main`.
- Never push to `main` without Bart's explicit OK.
- Check the deploy with `gh api repos/BartBeekwilder/your-finance-academy/commits/<sha>/status --jq .state`.
- Every live push of a real feature gets a dated entry on `/updates` (`public/updates/index.html`). The same strings go into `public/home/i18n.js`, see Languages.
- Secrets (Stripe, RevenueCat, Anthropic, Supabase service keys) live only in Vercel. Bart enters them himself.

## Architecture

### Routing
- `/` and `/updates` are static pages in `public/home/` and `public/updates/`, rewritten in `next.config.ts`. They are not React.
- The app is under `app/app/*`, one folder per screen.
- Server routes are under `app/api/*`:
  - billing: Stripe → RevenueCat;
  - `ai/read`: Claude reads documents;
  - `quotes` and `search`: market data;
  - `account/delete`;
  - `local-data` and `local-docs`: dev only, localhost only.
- In dev the build output goes to `.next.nosync`, so iCloud doesn't sync the build cache.

### Data model and where data lives
- `lib/finance/types.ts` holds `FinanceData`. Its shape mirrors the Supabase migrations and the iOS SwiftData models.
- Money is `string | number`. Convert it with `num()`/`Number()` only when summing or displaying.
- `components/finance/FinanceProvider.tsx` loads one of four sources:
  - **demo**: `lib/finance/demo.ts`;
  - **local**: `.private/finance.json` through `/api/local-data`, opened with `/app?local=1`;
  - **vault**: the signed-in account's single JSON copy in Supabase `encrypted_vaults`. It is plain by default, or AES-GCM with the optional passphrase (`lib/finance/vault.ts`);
  - **supabase**: the legacy tables.
- Vault saves merge per row id with newest-`updated_at`-wins, plus deletion records (`lib/finance/vaultMerge.ts`). This exact rule is ported 1:1 to Swift and Kotlin.
- Changing merge behaviour breaks cross-device sync. Several past incidents (wiped and doubled data) are in the status log.
- Profile fields stored only in the vault copy have no Supabase column. Examples: `onboarding`, `year_closes`, `known_extras`, `country`. Exclude them from the profile upsert in FinanceProvider.

### The pipeline every screen sees
- FinanceProvider turns stored data into view data like this: `withSpread(withRepayments(withAdvances(data)))`, plus `market` quotes.
- Advances and debt repayments are taken out of `transactions` into their own arrays, so no screen counts them as spending.
- A spread purchase becomes monthly runtime parts (`spread_of`, `spread_index`).
- New calculations must run on this view, not on the raw data.

### Calculations
- They live in `lib/finance/*.ts`. Components stay thin. `calc.ts` is the core: `summarize`, `netWorthFigures`, `balanceSheet`, `yearForecast`, `salaryTest`, `accountFlows` and others.
- Many tiles show the same figure from different angles. `scripts/app-logic.mjs` encodes these relations, so extend it when you add a tile or change a rule.

### Languages (17)
- App text goes through `t("English text", { vars })` from `lib/i18n`. English is the key.
- Run `node scripts/i18n.mjs extract`, fill all 16 files in `lib/i18n/messages/<lang>.json`, then run `node scripts/i18n.mjs report`.
- The homepage and /updates use `public/home/i18n.js` instead:
  - array `K` holds the Dutch originals;
  - array `L[lang]` holds each translation in the same order;
  - all arrays must stay the same length.
- Month names are always capitalised, through the helpers in `lib/finance/format.ts`.

### Shared with iOS
- `public/moneymodel.js` (2D/3D money model, three.js) has a copy at `../Personal Finance/Personal Finance/MoneyModel/moneymodel.js`. Keep the two byte-identical (`cmp`).
- Calculation rules have Swift twins in `../Personal Finance/Personal Finance/Services/`. Examples:
  - `calc.ts` ↔ `FinanceFigures.swift`/`BalanceSheet.swift`;
  - `vaultMerge.ts` ↔ `VaultSync.swift`;
  - `spread.ts` ↔ `Spread.swift`.
- Bart's standing rule is that web and iOS show the same figures. Port every change in the same step, unless Bart said a feature is web-first.

## Rules specific to this repo

- **Bart's real finances.** They live only in `.private/` (git-ignored). This repo is public:
  - never put his amounts or documents in code, tests, docs or commit messages;
  - copy `.private/finance.json` before editing it by hand;
  - Claude never types his passphrase or passwords.
- **iCloud duplicates.** Files named `<name> 2.tsx`, `<name> 3.ts` and so on are iCloud conflict duplicates. They are untracked, so don't edit, import or commit them.
- **Design.** Bart wants a premium, dark neon look. Everything animates physically (springs, morphs, never a pop), live numbers tick, and controls are brand controls (`Segmented`/`BrandToggle`, brand slider), never browser defaults.
- **Billing.** It runs on Stripe Checkout/portal, then a webhook, then RevenueCat, keyed by the Supabase user id, so one Premium works on every device. Stripe is called through plain REST (`lib/billing/server.ts`), with no SDK.
