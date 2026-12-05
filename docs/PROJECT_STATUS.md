# Personal Finance — project status and hand-over

Read this first on any computer. It says where the project stands, how to
run it, and what's next. Keep it up to date at the end of every session
(Claude: update this file and commit it before finishing).

Last updated: 2026-12-03 (Windows).

## >>> START HERE (Bart: "zeg waar we gebleven waren") <<<
When Bart says he wants to start, first tell him in a few lines where we
left off (this block), then begin with the first open step.

5 Dec 18:30 — APP STORE 1.1 PREPARED (not submitted): version 1.1 in ASC with build 14,
What's New in all 17 locales, new screenshots (9 iPhone 6.3" + 9 iPad 13") for en, nl, de,
fr, es, it, pt-BR, ja, zh-Hans (others fall back to English). Screenshot run found a CRASH:
translations that reorder "%@ … %lld" without position numbers (ja, zh, ko, hi, tr) and a
stray "% d" in de/fr/es crashed the money model. Fixed in iOS commit b477094 +
LocalizationFormatTests guards it. Build 15 (with that fix) is archived but the upload
failed with "Failed to Use Accounts": sign in again in Xcode › Settings › Accounts, then
re-run the export and swap build 15 into version 1.1 before submitting.

5 Dec 16:04 — BUILD 14 (version 1.1) UPLOADED to App Store Connect from
ios-parity-dec02 (everything below + the 4 Dec work-laptop branch merged in).
Next: TestFlight check on the iPhone, then version 1.1 in ASC → attach build 14
→ submit (with Bart).

5 Dec — Mac, iOS catch-up of 25–28 Nov (branch `ios-parity-dec02`, pushed, 124 tests green):
- Bart: "het belangrijkste is dat de app exact hetzelfde is op de website als op
  de iOS en dat de twee elkaar niet beschadigen". Sync audit: iOS lays its rows
  over the vault's last full row, so web-only fields survive — but optional
  transaction fields left out kept the web's old value (an advance/repayment
  taken off on the iPhone came back). Fixed: every field written, also empty
  (test clearedFieldsReachTheVaultEmpty). `repays` ids written lower case.
- Ported (each with the web's tests where the web has them): repayment of a
  debt (Transaction.repays: not spending, leaves the account, loans/mortgage
  parts go down, money model purple stream); balance-sheet debts → "Make it a
  loan", ≈ interest · ≈ repayment hints, demo loans; income rules (Other
  income never salary, booked salary replaces expected, usual net from the
  latest record) + Salary|Other choice, gross only for pay, "Already in the
  balance", payday tick, payslip only updates the real salary; Ready cash +
  clearer liquidity day; Fixed costs per month, "€ X fixed", income rings
  (incl. the 4 Nov rings iOS never had), Cash flow | Net of tax refund,
  Spending per category added up; mortgage as the bank shows it
  (MortgageInput), Real estate Easy | Detailed, AI bank pages; onboarding
  gross/net, NL refund, more homes; year clock (Key figures); spend cube
  (SceneKit).
- NEXT: merge ios-parity-dec02 into the TestFlight line + build, Bart tests on
  his iPhone. MoneyModelView.swift still has Bart's uncommitted `-go` debug hold.

4 Dec — Windows, iOS parity of the 3 Dec web work: branch `ios-parity-dec04`
(from ios-parity-dec02, PUSHED, commit 382a795) — WRITTEN ON WINDOWS, NOT BUILT.
On the Mac: merge it into the revamp branch, build, run the tests
(BudgetForecastTests, SubscriptionsTests) and check the new Expenses card.
- BudgetForecast.swift = web budgetForecast.ts; BudgetForecastCard on Expenses
  (added up from January to the year end, a slider per variable category,
  'All variable budgets', Forecast -> With your budgets, dashed old forecast,
  Save as my budgets).
- Tiles: spread-purchase part of this month runs over the month.
- Subscription radar: renamed fixed costs join; rows and stopped names open
  the booking. 11 texts in 16 languages.
- Known gap: the dashboard donut on iOS still counts a spread purchase in full
  in its own month (web spreads it).

3 Dec (late) — APPLE APPROVED THE iOS APP: it is live in the App Store.
- Next, on the Mac: carry on with the revamped App Store version and fix
  its bugs first (Bart's call).
- 3 Dec: Vercel Pro and Supabase Pro (daily backups) are on. Apple Ads
  campaign "Personal Finance Live" was created like GoldBug Live: Search
  Results, 90 countries, EUR 5/day, max CPT EUR 0.50 (Apple suggests ~7.76),
  14 broad keywords plus Search Match.
- App Store page TO DO (Bart): check that the screenshots show the latest
  version; the last Dutch screenshots show only a spinning wheel, so they
  must be retaken.
- Web, done and live: App Store badges + Smart App Banner on the homepage
  (PF_APP_STORE.live = true, id 6832963643), FAQ says the iPhone/iPad app is
  in the App Store, launch entry on /updates (all 17 languages). Apple's
  badge image comes from tools.applemarketingtools.com; when it doesn't load
  our own black button with an Apple logo shows.
- The Expenses work below is now LIVE on main (e6cce22), with every new
  text translated into all 16 languages. Rule from now on: translate before
  every push to main.
- Local-only branch backup/before-rewrite-dec03 (Windows) holds real
  amounts: delete it once Bart is happy.

3 Dec — Windows, Expenses (Bart: no /updates entry):
- Category tiles + income rings: a container query; narrower than 1040px
  the rings are one equal-height row above the tiles (they slid over the
  tiles and squeezed them into one column).
- "Spending per category, added up" now counts this month's fixed costs
  (booked + still to come) spread over the month, like the live tiles.
- New "To 31 Dec <year>" view in that card: history from 1 January (or the
  first month with spending this year), then a forecast per category to the
  end of the year — or of next year from October (lib/finance/budgetForecast,
  4 tests). The list beside the chart holds a slim budget slider per
  variable category (fixed costs: a tag), one "All variable budgets" slider
  (0 to −50%, withGoal rounding), the totals Forecast → With your budgets
  and the saving; the old forecast stays as a dashed line with the gap
  shaded green/red; "Save as my budgets" stores them from this month on.
- OPEN: port to iOS (Bart's same-figures rule); Bart still to choose the horizon (as is /
  always 12 months / a choice in the card) and maybe buttons This month ·
  This year · Forecast.
- Fixed after: the category tiles now spread a spread purchase's monthly
  part over the month like every other screen (a tile and the added-up
  chart disagreed). Subscription radar: a fixed cost renamed by the bank
  import carries on instead of showing as "Stopped" (chains in the same
  category that follow on are merged; tests); every row and every stopped
  name opens its latest booking in the editor.

2 Dec (evening) — Mac, iOS parity:
- iOS branch `ios-parity-dec02` (from fixes-nov28, PUSHED, 100 tests green,
  backup branch backup/before-ios-parity-dec02). Ported from the web:
  earned-today tile removed; check-in rows open the editor; Accounts sheet
  (edit name/kind; remove only without bookings, not the default — iOS
  nullify would move bookings); net mortgage tiles + "This is my net amount"
  (and VaultSync now keeps tax_refund_monthly / comparable_rent); live fixed
  costs in the expense tiles + upcoming fixed in the donut; dashed forecast
  line to month end; known extras (Income/Expenses, in the forecast);
  payday tile on Liquidity; subscription radar + price-change notice; tax
  return page (new section after Insurance). All 16 languages.
- Also fixed: a remembered `-skipPaywall` (dev) skipped RevenueCat configure
  and identify() crashed on demo — sdkReady now checks Purchases.isConfigured.
- OPEN iOS gap: `Transaction.repays` (web migration 0018) doesn't exist on
  iOS — extra loan repayments count as spending there and an edit on iOS
  drops the link. Next to port. Then merge into the TestFlight line.
- MoneyModelView.swift has an uncommitted `-go <file>` debug hold (screen
  recordings) — not mine to commit; check with Bart.

2 Dec — Mac:
- LIVE (main = a239ec6, cherry-picked from web-app WITHOUT the 1 Dec sources /
  App Store-badge work, which is still only on web-app): Loans: original
  amount + payments made (`Loan.original`, `Loan.terms_paid`; empty =
  estimated from the original by annuity maths, loans.ts termsBefore/termsOf),
  cards show "€ X of € Y paid off" and "Payment n of N (estimated)", bar from
  the original amount. Check-in ("Boeken bijwerken"): tap a booking → the
  shared transaction editor (edit / delete). /updates 2 Dec (17 languages).
- iOS (fixes-nov28 cdcd924, pushed, tests green, NOT yet looked at in the
  simulator): the same loan fields + Loans.maxMonths 1200 (was 600 — a long
  DUO loan showed "never paid off") and the debt chart up to 100 years.
  Check-in edit is web-only for now (on the port list, Notes p5570).
- New CLAUDE.md in both repos (commands + architecture); it no longer loads
  this whole file — read START HERE.
- Mac: podcast summaries skill (~/.claude/skills/podcast-samenvatting) →
  iCloud Drive/Podcasts/Bibliotheek.html; pinned "Podcasts" session.

1 Dec — Windows (Bart waits for App Store approval, then wants to promote):
- LIVE (main = 478baee): payday tile moved to Liquidity (Month, all open;
  PaydayTile.tsx); dashboard has NO "Vandaag verdiend" tile any more and the
  liquidity tile opens with Totaal · Arbeid · Beleggingen; Spending by
  category (cards + donut) counts fixed costs like the mortgage LIVE —
  spread over the month, used up so far (Bart: "dat is het hele idee";
  NOT in full); Income vs spent (Year): dotted lines to the expected month
  end, dots = live now. /updates entry 1 Dec (17 languages).
- On web-app, NOT live (8796499) — Bart asked for 1 + 2 of the promo list:
  1. Source per account (lib/finance/source.ts + homepage head script):
     ?ref= / utm_source / referring site, kept 90 days (key pf-source),
     saved as user metadata "source" at sign-up (also after Sign in with
     Apple), copied onto the Stripe subscription metadata. How-to + SQL:
     docs/sources.md. Use ?ref=tiktok etc. in every promotion.
  2. App Store badges (hero, phone section, closing CTA) + Smart App Banner
     behind a switch, OFF: homepage PF_APP_STORE.live in
     public/home/index.html; /app via Vercel env NEXT_PUBLIC_PF_APP_STORE=on.
     App id 6832963643. Badge = Apple's own image (tools.applemarketingtools
     .com, blocked on the work laptop → our own fallback button shows there).
  ON THE MAC FIRST (Bart, 1 Dec: "doe dat maar op de Mac" — he OKs the
  download): get Apple's OFFICIAL "Download on the App Store" badge (black
  SVG, one per language) from https://tools.applemarketingtools.com into
  public/home/img/badges/<lang>.svg, and point the badge script in
  public/home/index.html at those files instead of the hotlink (keep the
  fallback button). What Bart saw on Windows was only our fallback button.
  To do: ask Bart's OK to push to main; flip both switches on approval day.
  Privacy page: Bart (2 Dec) — no need to mention "how you found us".
- Rest of the promo list (not started): 3. translate the 1 Dec texts (only
  nl now; 15 languages show English), 4. Month Wrapped share card,
  5. homepage section "Nieuw: de app" with iPhone screenshots.
- Bart himself: ANTHROPIC_API_KEY (Read with AI) expires 10 Dec — new key
  in Vercel; Supabase Pro at the first paying customer; try delete-account.
- iOS still needs today's web changes (payday on Liquidity, fixed costs
  live per category, forecast lines, no earned-today tile, split open).

28 Nov — fixes after testing at Bart's mother's (web branch `fixes-nov28`,
iOS branch `fixes-nov28`; NOT pushed, NOT live — Bart decides):
- Balance tile: below zero says "124% of income spent — more than came in"
  (was "−24% retained"); category tiles red over 100% of income (web + iOS).
- Starter categories (signup seed, English) renamed once into the app's
  language (web FinanceProvider; iOS StarterNames on seed + vault apply).
- Mortgage easy mode: a small debt one payment clears is no longer "doesn't
  cover the interest" (months ≥ 1, test added); the warning shows the numbers.
- Onboarding (web): more homes, each with its own mortgage (owed + payment,
  gross/net) → property + part + fixed cost; Skip keeps what was typed
  (loans, home, accounts, investments) — web + iOS.
- Fixed costs booked today count as paid in the morning too (web).
- Income per day: finished months include other income; hint says salary +
  other (web + iOS hint).
- Money model: labels no longer overlap (moneymodel.js, both copies equal).
- Expenses: "Cash flow | Net of tax refund" instead of Gross/Net.
- Dashboard: "Earned with your work today" tile, live (web + iOS).
- Translations: 16 languages, web + iOS catalog.
- Still open: the exact screen of the "24%" (Bart to confirm it was the
  balance tile); iOS onboarding has no "more homes" yet (iOS still lacks
  the 26 Nov easy/gross-net mortgage — port both together).

Where it stands (20 Nov, night):
- Website `main` = live, all of 19 Nov is on it: liquidity tile (month
  path, where the money sits, hover read-outs, fold-out split), liquidity
  model A (start of month at that day's prices, change = work + market,
  everywhere the same), phone layout (nothing pans sideways), annual PDF
  fits, expenses chart bar aligned, Money model (Dashboard tab + homepage
  sun section #zon), report "No category" row, data tests.
- Bart's data: clean again (online and on the Mac) after the 19 Nov
  incidents; wipe guard (safeMerge) live on web and in the iOS code.
- 23 Nov late — iOS (ios-port-nov18, NOT built/uploaded yet; tests with UI
  tests were still running, unconfirmed): calc rules = web everywhere
  (advances out, spread parts, paid-off loan not 'still to come', Expenses
  '% of income' against expected income — the iPad's 133%); time machine
  shows past years (YearHistory.swift keeps yearSnapshots/yearCategoryTotals/
  yearIncomeTotals from each sync; MoneyModelData.past = web timeline());
  'expected' only on the year in view + overlapping year labels hide
  (moneymodel.js, web too); growth % on liquidity rows and equity chips
  (web + iOS). Web on web-app, NOT live. 24 Nov: sign-in line 'one account
  for app and website' (17 languages, web + iOS); liquidity path touch
  read-out on iOS; 85/85 unit tests (UI tests hang — run with
  -only-testing:"Personal FinanceTests"). Touch done everywhere: every iOS
  chart reacts to touch (Year Wrapped equity line added; mix bars light up the
  part tapped; liquidity bar shows amounts and now adds up to the live number).
  BUILD 6 UPLOADED 24 Nov 08:41 (all of the above). Next: Bart checks build 6
  on his iPad via TestFlight; attach build 6 to version 1.0 in ASC (now 5);
  then submit (only on Bart's OK). Web changes still on web-app, not live.
- 23 Nov evening — App Store Connect (version 1.0) filled: texts in 17
  languages (AppStore/metadata.json), subscription group + yearly/monthly in
  17 languages, screenshots (6 iPhone 6.3" 1206x2622 + 6 iPad 13") for en,
  nl, de, fr, es, it, pt-BR, ja, zh-Hans; the other 8 languages say "fully
  available in <language>" in their description. Build 5 uploaded (iPad
  money-model fix) and attached to version 1.0 (saved).
  Privacy label PUBLISHED 23 Nov (6 types, app functionality, linked, no
  tracking; privacy URL in all 17 languages). Category Finance +
  Productivity; age rating 16+ (terms say 16+); content rights: third-party
  content with rights. Subscriptions: €99/$99/£89 yearly, €14.99/$14.99/£12.99
  monthly, first week free, review screenshot = paywall (debug `-paywall`).
  Review account bakery-dazzle2p@icloud.com (Hide My Email, lifetime Premium
  in RevenueCat) + contact filled by Bart. China mainland OFF (app + both
  subscriptions: 174 of 175) — needs ICP filing, security assessment and
  AIGC declaration before it can go back on. App price: Free (base US $0).
  NOT submitted: Bart saw irregularities in the iOS app → fix, build 6 first. Screenshots are gitignored; remake with AppStore/shoot.sh.
- 23 Nov — iOS `ios-port-nov18` at 5bff665 = web parity through 21 Nov:
  fixed costs count as booked (Expected.fixedMonth), work hours while typing
  an expense, advances with an expected-back date + dashboard card + a
  notification on the day (Transaction.expectedBack, vault field
  expected_back), the liquidity tile on Year (1 Jan → month ends → now →
  year end), one Month/Year for the whole dashboard, check-in list 5–40
  scrolling, Quick Add translated; 85/85 tests; checked in the simulator.
  BUILD 4 UPLOADED to App Store Connect / TestFlight 23 Nov 12:22 (after
  Bart signed in to Xcode again). Apple's warning: from April 2027 uploads
  need the iOS 27 SDK (Xcode 27) — not possible on this 2018 MacBook.
- iOS `ios-port-nov18`: TestFlight build 3 uploaded 19 Nov 22:56 (projected
  income fix, sign-in choice cards, layout fixes; 78/78 tests). Once Apple
  has processed it: install from TestFlight on iPhone/iPad, sign in, choose
  "Start from my account". Not yet checked by eye: donut/balance layout and
  the choice cards (the simulator hung).
- 20 Nov: website `main` = `web-app` code at f2c0470 (money model with
  repayment, look-back, debt types, animations, Time machine opening on
  "Owned and owed"); web-app has only status notes on top. iOS
  `ios-port-nov18` at 0573ec4 holds FOUR unbuilt commits from Windows:
  ab599c2 lighter animations, 80101f8 money clock + work hours, 686e593
  liquidity tile model A, 0573ec4 money model + time machine (web view).

ON THE MAC, FIRST (in this order):
  a. `cd personal-finance-ios && git fetch && git checkout ios-port-nov18
     && git pull`; `cd ../your-finance-academy && git checkout web-app-demo
     && git pull origin web-app` (or work on web-app).
  b. Build iPhone (iPhone 17 Pro, iOS 26.2 simulator) + Mac Catalyst; fix
     compile errors (new files: Services/MoneyClock.swift,
     Services/MoneyModelData.swift, Views/KeyFigures/MoneyClockCard.swift,
     Views/Dashboard/MoneyModelView.swift, NetWorthTicker rewrite; the
     MoneyModel/ folder must be in the bundle as a folder so
     moneymodel.html finds three.min.js + moneymodel.js).
  c. Run the tests (MoneyClockTests new; 78 before).
  d. Look in the simulator: dashboard liquidity tile, Key figures clock,
     "x of work" under expenses, Money model screen (3D loads, levers,
     timeline), animations lighter on the phone.
  e. Bump CURRENT_PROJECT_VERSION to 4, archive + upload → TestFlight build 4.

Next, in order:
1. Bart tests build 3 on iPhone/iPad (sync: nothing doubled or missing).
2. iOS port WRITTEN on Windows 20 Nov (ios-port-nov18, pushed, NOT BUILT):
   - 80101f8 money clock (Services/MoneyClock.swift = moneyClock.ts +
     WorkHours = workHours.ts, MoneyClockTests; Key figures MoneyClockCard on
     top) and "x of work" under each expense (TransactionListView).
   - 686e593 liquidity tile on model A (NetWorthTicker rewritten: month path
     solid → dashed expected end, where the money sits, day/month/year; base
     = start of month at that day's prices + work + market).
   - 0573ec4 money model + time machine: the website's moneymodel.js +
     three.min.js bundled in MoneyModel/ with moneymodel.html (bridge
     window.pf ↔ WKScriptMessageHandler), Views/Dashboard/MoneyModelView.swift
     (switches, levers, timeline, side card), Services/MoneyModelData.swift
     (= MoneyModel.tsx base / this year / 5 forecast years / home events);
     link under the liquidity tile. When public/moneymodel.js changes, copy
     it to the iOS repo again.
   On the Mac: build iPhone + Catalyst, fix compile errors, run tests, check
   the dashboard tile, Key figures clock and the money model web view (does
   three.js load from the bundle; touch on the timeline). Still to port: the
   wealth PDF pages (wealthReport.ts) and the earlier years' look-back.
2b. iOS ab599c2 (20 Nov, Windows, NOT BUILT): lighter animations — Bart
   saw small hitches on his iPhone Pro. MotionSettings.chartInterval (Full
   4 s, Light 10 s): tile sparklines, Income vs Spent, savings bars and
   donut slices redraw every 4 s instead of every second (live amounts
   still tick as before); background on a phone with two strokes (no wide
   glow) at 16 fps; dashboard title once a minute (clock keeps its own
   tick). Build on the Mac, check on the iPhone, then TestFlight build 4.
2c. LIVE 20 Nov (main f1cdf99, /updates entry): Money model — repayment dots
   dissolve into the debt ("−€…"), no dots on standing balances; the month
   from the one expected rule (expectedByCategory); every debt its own bar;
   "Looking back" (components/finance/MoneyModel.tsx lookBackPeriods /
   lookBackBase): this year so far (balance sheet 31 Dec → today, booked
   flows), each earlier year (balanceYears stands + compareYears totals) and
   "All since {first}"; residual = "Other changes". Not yet looked at with
   Bart's own data. iOS: port later with the rest of the money model.
2d. LIVE 20 Nov (main 1ba9f90, /updates lines): Money model animates every
   change (engine tween with a soft spring; side chips/levers fold), and the
   wealth building is replaced by the TIME MACHINE (public/moneymodel.js
   buildTime/updateTime/timeLabels; components/finance/MoneyModel.tsx
   timeline / forecastYears / Timeline): a tower per year; "Where it came
   from" = equity built by source (start, work, repayment, market, housing,
   other; a source below zero cuts a red slice named after it), "Owned and
   owed" = assets stacked, debt-financed part framed red, yours framed green;
   5 forecast years as glass (usual month × 12, mortgage on schedule, market
   % sliders); a little 3D house in the year a home was bought (tip: name,
   price, date); timeline under the stage (drag, ticks, play, "now" marker).
   Bart likes it; check his own years, the house marker not seen yet.
   LIVE later 20 Nov (main e970909): "Owned and owed" = assets tower, debt
   as a red bar BELOW the ground, a slim solid green equity tower beside it
   (frames removed — Bart found them unclear); "Other changes" renamed "Not
   explained by your bookings" + explanation; tips only from blocks
   (intersectObjects non-recursive — edges gave "undefined").
3. Open question for Bart: Quick Add dates an income in the main income
   category on the payday, and "Received this month" counts it already.
4. Later: per-language URLs (/en, /de) — Bart said not now.

Tests (web): `npm i --no-save puppeteer-core jiti` (any npm install drops
them), dev server on :3000, then `node scripts/app-test.mjs nl`,
`node scripts/app-e2e.mjs`, `node scripts/app-consistency.mjs [file]`.
On Windows the web repo works as usual; the iOS repo can be read and edited
there but only built on the Mac.

## The product

"Personal Finance" — run your money like a business. Three clients on one
backend:

| Part | Where | Branch |
|---|---|---|
| Website + web app (`/app`) | this repo (`your-finance-academy`), Next.js 16 | `web-app` (`main` = live site; last pushed to `main` 2026-11-05 at 2782f36) |
| iOS / iPadOS / Mac app | repo `Personal Finance` (SwiftUI) | `ios-port-nov04` (latest; from `ios-port-nov03`) |
| Android app | repo `personal-finance-android` (Kotlin + Compose), plan in `docs/android-blueprint.md` | `main` |
| Backend | Supabase project `cjdmrrwsyzpoiemiyyyu` (eu-west-1); schema in `supabase/migrations` 0001–0006 all applied (0005 + 0006 on 2026-10-23) | — |

Decisions:
- Supabase is the ONLY sync (iOS moves off CloudKit, keeps SwiftData as an
  offline cache). RevenueCat for one subscription across App Store, Play
  Store and Stripe.
- Sign-in: Sign in with Apple + email & password + email 8-digit code
  (Supabase sends 8). NO magic links. Demo mode to look around.
- Never push, deploy, or change accounts without asking Bart. Pushing to
  `main` deploys the live site (Vercel). Bart signs in to services himself.

## Code on GitHub (works from any computer)

- Website: github.com/BartBeekwilder/your-finance-academy (public) — work
  on branch `web-app`; `main` is the live site (push to `main` = deploy).
- iOS: github.com/BartBeekwilder/personal-finance-ios (private) — branch
  `ios-port-nov03` (latest).
- Android: github.com/BartBeekwilder/personal-finance-android (private) —
  branch `main`. Open in Android Studio; `./gradlew testDebugUnitTest
  assembleDebug`. Translations come from this repo's `lib/i18n/messages`
  (`tools/sync-i18n.sh ../your-finance-academy`).
- Clone both side by side in one folder (the iOS CLAUDE.md refers to
  `../your-finance-academy`).
- Start of a session: `git pull`. End of a session: commit, update this
  file, `git push` (the `web-app` branch and iOS branches may be pushed;
  `main` only with Bart's OK).

### Setting up the Windows work computer (once)

1. Install Git for Windows, Node.js LTS (20+), and Claude Code.
2. Sign in to GitHub (`gh auth login`, or Git Credential Manager on first push).
3. `git clone https://github.com/BartBeekwilder/your-finance-academy.git`
   then `cd your-finance-academy && git checkout web-app && npm install`.
4. `git clone https://github.com/BartBeekwilder/personal-finance-ios.git`
   (can be read and edited on Windows, but only built/run on a Mac).
   `git clone https://github.com/BartBeekwilder/personal-finance-android.git`
   and install Android Studio (builds and runs fine on Windows).
5. Create `.env.local` with the two Supabase values (from the Supabase
   dashboard → Project Settings → API) — or skip it to use demo data.
   Needed for step 7 (signing in to fetch the encrypted copy).
6. `npx next dev -p 3000 -H localhost` → http://localhost:3000/app
7. Bart's real data (see "Bart's private data" below): on the sign-in page
   click "Start local data on this computer" (appears only in dev when
   `.private/finance.json` doesn't exist yet) → it creates an empty private
   file and opens Settings › Encrypted copy → sign in → Restore → Bart types
   his passphrase. Claude never types the passphrase or the password.

## Bart's private data (CONFIDENTIAL — read before touching it)

- Bart's real finances live ONLY in `.private/finance.json` (git-ignored,
  owner-only) on each computer, plus payslip files in `.private/docs`.
  This repo is PUBLIC: never commit, paste into docs, demo data, tests or
  commit messages any of his amounts, account numbers or documents.
- Open: dev server, then http://localhost:3000/app?local=1 (or the
  "Open my local data" link on sign-in). Routes `/api/local-data` and
  `/api/local-docs` only answer in dev on localhost.
- Saving writes the whole file and keeps `finance.prev.json` as backup.
  Before editing the file directly: make a copy
  (`finance.before-<what>.json`) and close other app tabs (a stale tab
  overwrites on its next save).
- Between computers: Settings › Encrypted copy — upload on one, restore on
  the other (Supabase table `encrypted_vaults`, ciphertext only, one copy
  per account, a new upload replaces it). There is no automatic sync, so
  restoring replaces that computer's local data with the uploaded copy.
- VAULT MODE (since 2026-11-04): signed in (no `?local=1`), the data lives
  in the account's copy (encrypted_vaults) — every change saved, other
  devices' saves merged. So signed in, the same data on every computer and
  on the live site; the local file above stays for dev on one computer.
  Since 2026-11-05 (Bart's decision): NO passphrase by default — sign in and
  the app opens; the passphrase (end-to-end encryption) is an optional extra
  under Settings › Extra protection (see "Done 2026-11-05").
- Supabase sync of real data waits for tables for the history fields
  (yearSnapshots, yearCategoryTotals, yearIncomeTotals), documents and
  property.comparable_rent.

## Running it

Website:
```
npm install
npx next dev -p 3000        # http://localhost:3000/app
npm run test:db             # schema tests (PGlite)
```
`.env.local` (not in git) needs `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Bart copies them from the Supabase
dashboard. Without them the app runs on demo data. Demo in one tab:
`sessionStorage.setItem('pf-demo','1')`.

iOS (Mac with Xcode only): open `Personal Finance.xcodeproj`. Command-line
build: `xcodebuild -project "Personal Finance.xcodeproj" -scheme "Personal
Finance" -destination generic/platform=iOS -configuration Debug
SWIFT_OPTIMIZATION_LEVEL=-O build`. DEBUG builds seed demo data
(`-seedDemo` / `-removeDemo` launch arguments, ids start with DDDDDDDD).

## Languages (both platforms, 17 languages)

en + nl, de, fr, es, it, pt-BR, pl, tr, ru, ar (RTL), hi, id, ja, ko, vi,
zh-Hans. Every new UI text must be translatable and translated:
- Web: `t("English text", { vars })` from `lib/i18n` (English is the key;
  `tr` alias where `t` is a local variable). Then `node scripts/i18n.mjs
  extract`, add translations to `lib/i18n/messages/<lang>.json`, check with
  `node scripts/i18n.mjs report`.
- iOS: `String(localized:)` / SwiftUI literals → `Localizable.xcstrings`.
  Refresh keys with `xcodebuild -exportLocalizations -project … -localizationPath
  /tmp/pf-loc -exportLanguage nl`, then fill all 16 languages.

## Design rules (Bart's taste)
- Month names ALWAYS start with a capital, in every language and also mid-sentence (Bart, 2026-10-23): web `monthName/monthYear/shortMonth` in lib/finance/format.ts, iOS `Date.monthName/monthShort/monthYearDisplay`, Android `monthName()`.

- Premium, alive UI: everything animates fluidly and physically (springs,
  morphs, zooms), never pops. Live numbers tick for real.
- Brand toggle (`Segmented` / `BrandToggle`) and brand slider for all
  controls; never browser defaults. Dark neon look.
- Loved so far: range zoom on Income vs Spent; budget bars where overspend
  spills out of the bar; the balance sheet ("completely in awe").
- Web and iOS stay at parity: what's built on the web gets ported to iOS.

## Done 2026-10-28 — smoother motion (web + iOS)

- Web: no backdrop blur on cards, neon canvas drawn at low resolution
  instead of a full-screen CSS blur, every looping animation (dot pulses,
  stripes, heat sheen, equity glow) now transform/opacity only.
- iOS (branch `motion-perf-oct28`, from `ios-port-oct26`): looping
  animations played by Core Animation (Extensions/LoopLayer.swift), neon
  background as keyframed CAShapeLayers instead of a 24 fps Canvas per
  screen. Android not done yet.
- Advances ("Voorgeschoten — krijg ik terug"): Quick Add expense toggle
  with a required label; not spending (lib/finance/advances.ts takes them
  out of data.transactions into data.advances); the balance sheet moves
  open ones from Accounts to Amounts to receive (group "Voorgeschoten") with
  a "Paid back" button; paid with the current account or a credit card
  (current account preselected). Migration `0011_advances.sql` applied on
  Supabase (1 Nov, by Bart). iOS + Android: on the port list.

## Done 2026-11-01

- Category chart (Uitgaven/Inkomen per dag/maand): pointing at a category
  moves it to the bottom of the summary bar with a dashed budget tick (month:
  that month's budget; year: January up to now) and "x of y budget" above.
  A lift-to-zero + dotted line in the main chart was tried and removed
  (Bart didn't like it). Readout '% of the day/month' now translated.
- Uitgaven and Inkomen: month picker (components/finance/MonthPicker.tsx)
  in Month view; tiles, figures, live tile (LiveTiles/TileSparkline `at`),
  per-day chart (CategoryBars `past`) and transactions follow the picked
  month; a finished month shows no forecast or payday countdown.

## Done 2026-11-03

- Windows work computer set up (repos side by side in
  `C:\Users\nlbbeek\PycharmProjects`, signed in to GitHub via Git Credential
  Manager in the browser — no admin rights there, so no `gh`). PowerShell
  blocks `npx.ps1`: start the dev server with `npx.cmd next dev -p 3000 -H localhost`.
- Category chart summary bar: pointing at a segment in the bar itself only
  lights it (no move to the bottom) — moving it put another segment under
  the pointer and the bar flickered. Pointing at the legend or the day/month
  bars still moves the category to the bottom with its budget tick. The
  budget tick is measured from the lit segment's base, wherever it sits.
- FIXED COSTS BOOK THEMSELVES (Bart: wants the mortgage in Spent from the
  1st, ticking): lib/finance/recurring.ts `dueFixedCosts` (+tests) — last
  month's fixed cost is copied into this month on the same day once that
  day has come, if it's monthly (has a recurrence_id, or the same category
  + description was there the month before too) and not already there (same
  recurrence_id, or same category + description entered by hand). Copy id =
  stableId(recurrence, month), so a deleted copy never comes back (local
  deletions / Supabase duplicate key). Only the current month — earlier
  months are history. FinanceProvider runs it on every change and hourly.
  No new column (uses recurrence_id). Live tiles already count fixed costs ×
  fraction of the month, so they tick from the 1st. To port: iOS + Android.
- Quick Add starts in the month being viewed: with an earlier month picked
  on Expenses / Income (lib/finance/viewedMonth.ts, set by those pages),
  a new transaction's date starts on the same day in that month (last day
  if shorter), so the date picker opens there; salary's payday too.
  The category sheet (CategoryDetail) opened there shows that month too
  (seen from its last moment: total, budget, per day, transactions).
- Income › Gross and net per month: the current month, until its income is
  in, is drawn at the expected net (projectedNetIncome, gross at this year's
  ratio) as a dotted forecast instead of dipping to €0 (grossNetByMonth
  `expectCurrent`, chart only; the stats still use what came in). A finished
  month picked keeps its real figures.
- Live tile alone on a page (Expenses' Spent, Income's Income — LiveTiles
  `only`): wide layout (Tile `wide`, .pf-tile-wide) — figures left, chart
  right at 118 px tall (TileSparkline `height`, default 54); stacks below
  760 px. Liquidity page's tile (NetWorthTile) too. Dashboard's three
  stacked tiles unchanged: they set that row's height (the card beside
  stretches to them), so a taller chart grows the dashboard — Bart: leave
  the dashboard as it is.
  Scan of all pages at 1400 px: every other chart is already 180–220 px.
- Tile charts (Income / Spent / Balance / Liquidity, dashboard and pages):
  in Month view every day still to come can be pointed at — a point on the
  dotted forecast line from now to the month's forecast end, labelled
  "<date> · forecast" (TileSparkline `ahead`). The bar view's forecast
  labels now use the translated "· forecast" too.
- Income per day, Spread: only the main income (largest this year) is
  spread over the days; other income (e.g. a side income) stays on its own
  day. A finished month spreads what came in, not the expected net
  (CategoryBars dayBuckets `past`).
- Income tile, Per day bars: same rule — the salary accrues evenly, other
  income (not salary-like) shows on its own day (TileSparkline `salaryTest`).
- Live income counts other income too: salary × fraction of the month plus
  other income entered so far (calc `otherIncome` / `salaryTest`) — in the
  Income tile, Balance/Liquidity, monthToDate, netWorthFigures.liveChange
  and this month's yearForecast. To port to iOS/Android.
- Liquidity card This Month / This Year: on the live model (netWorthFigures
  liveChange), not the raw entries — fixed costs booked on the 1st made
  Work read a large minus before payday. Close-month nudge: only the last finished
  month (progressModel `closable`), older open months don't nag. To port.
- Liquidity › Years and Balance sheet › Years (YearsCompare): bars per
  year with the headline as a line (Saved / Equity), two years compared
  metric by metric (€ and %), table with change vs the year before.
  Liquidity: income, spent, saved, savings rate (yearTotals, this year as
  expected). Balance: yearSnapshots (last year from the books if missing)
  + today. Dashboard Progress tile: a bar per ring + way to next level,
  and "<month> closed" once last month is closed. To port.
- Check-in ("Bring your books up to date"): checklist — all expenses, all
  income, account balances match the bank — each with Add / Check. Once
  per period (Settings › Check-in: daily / twice a week Mon–Wed + Thu–Sun /
  weekly; profile.checkin_interval, migration 0012 — run it on Supabase).
  Confirming stores an achievement `checkin:YYYY-MM-DD` worth 15 points (on
  top of the 5 for opening the app). Logic: lib/finance/checkin.ts (+tests).
  Progress page card on top; dashboard Progress tile nudge opens it in a
  sheet. A check-in also counts the days it covers as kept up (back to the
  previous check-in, the first time to the 1st; max 31 days): Tracking ring,
  streaks, calendar and day points (checkin.ts coveredDays / progressModel
  activeDays). Saving ring now the month-end forecast (yearForecast); Budget
  ring too: per budget spent + usual rest of month (avg of 3 months before,
  else the budget pace) ≤ budget. Calendar day rings keep the pace view;
  saving there spreads salary + fixed costs (dayRings `accrue`). Glossary:
  rings, ring-tracking/budget/saving, checkin (ⓘ on Progress). To port.
- Budgets total (Month and Year): compares like with like — categories
  with a budget, plus fixed costs without one (Bart's Hypotheek) at their
  own amount as budget (months ahead at the latest month's amount); in the
  running month fixed costs count as used up to today (live), as in their
  bars. Before, all spending was added against only the set budgets, so
  the mortgage made the total look over budget on the 1st. In the Monthly
  limits list such a fixed cost now gets a bar too ("Fixed · €…", its own
  amount as budget, the BudgetBar fixed mode: used up to today live + paid,
  not yet used); Compare / Largest first count that amount. Still English-
  only on that page: "Budget up to today", "over", "under" (to translate).

## iOS port 2026-11-03 (branch `ios-port-nov03`, pushed; builds, rule tests pass; not yet seen on a device)
Ported: side income in live income; ring forecasts (budget + saving), check-in
(card, sheet, Settings, pill, covered days, synced `checkin_interval`),
calendar saving spread, last-month-only close; Progress block bars, forecast
legend, ring colours on closed months, glossary terms; Liquidity card on the
live model with Work · Investments; tile bars fixed/variable + side income;
Years view on Liquidity and Balance; advances (model + sync + Quick Add +
balance sheet; kept out of spending); Income per day keeps side income on its
day; "Share %"; translations (16 languages).
Still open on iOS: month picker on Expenses/Income (+ Quick Add / category
sheet in the viewed month), category-chart budget tick on the summary bar,
budgets: fixed costs without a budget get a live bar + total like with like,
gross/net chart this month at expected, Quick Add new-subcategory label,
wide Liquidity tile / tile-alone layout, pointing at forecast days, donut
growing into its tile. Android: everything since 27 Oct.
Also on web 4 Nov, to port: Budget ring = ONE month goal for all budgets together
(progressModel `budgetTotals`, progress `budgetTotalRing`: full while the month-end
forecast fits the total budget, else budget ÷ forecast — × the month's fraction so it
fills day by day (closes on the last day); calendar day ring = that
day's forecast vs the total, dayRings `budgetPlan`); Progress tile bar shows
'€ forecast / € budget' with a tick at the budget, red when over; Progress page:
level + rings on top, check-in card below.
ONE 'expected' rule (calc `expectedByCategory`): this month = variable spent so far +
usual variable × rest of month + fixed costs for the whole month (≥ usual); usual =
average of this year's finished months (January: the 3 months before). Used by
yearForecast (this month), the Budgets page and the budget ring; Expenses' hint
shows the budgeted part.
Balance: income without an account dated later THIS month counts under Amounts to
receive now (pendingIncome laterThisMonth; Liquidity's 'Where it sits' keeps only
up to now); Receivable = salary earned − salary entered (other income excluded).
Amounts to receive: every line has a round tick — income: tap → check + 'Received on'
Lopende rekening / Creditcard / Other… sets account_id (date → today if later);
advance: tap → paid back (repaid_at, same account).
Balance over time = the Investments layout (PortfolioMix `MixChart`, shared): chart +
total/bar/list on the right, names switch posts on/off (per side, remembered).
Saving ring fills with the month too: (forecast ÷ 20% goal) × month fraction —
on course it closes on the last day, saving more = faster, up to a 2nd lap
(progress savedIsForecast); tile bar shows the ring, tooltip the expected rate.
Fixed costs still to come this month (recurring copies not yet due, recurring
`upcomingFixedCosts`) count in the live figures from the 1st (calc `liveFixed`:
tiles, monthToDate, liveChange, tile charts); 'Entered' stays booked only.
Tile readouts show fixed / variable with %.
Tracking ring: only days a check-in covers count (visits only before the first
check-in, for history); kept-up days ÷ days in the month, so it fills with the
month. Opening the app still earns 5 points a day.
Balance over time › Years (calc `balanceYears`): year-ends from yearSnapshots + today;
homes interpolated purchase→today's value (estimate), mortgage parts on schedule,
investments at market (within price history) or cost of what was held; the rest
of each imported total = Other assets / Other debts; equity = assets − debts.

## Done 2026-11-04 (evening, on the Mac; written up 5 Nov from the commits)

- VAULT MODE (FinanceProvider "Vault", components/finance/VaultUnlock.tsx,
  vault.ts): signed in, the data lives ONLY in the encrypted vault. Phase
  `locked` asks for the passphrase (or to choose one the first time); it's
  kept in the tab's memory only, the key derived once per salt. Every change
  is sealed and put back (debounced) only if the vault is still the copy the
  tab last saw (updated_at); otherwise the other device's copy is opened and
  merged (vaultMerge, same rule as the apps) and the merge is saved. A tab
  coming back into view pulls other devices' saves. Auto-lock after 15
  minutes without use; sidebar shows the status (saved / saving / error) and
  "Lock now". Sign-ups (NEXT_PUBLIC_PF_SIGNUPS=open, always open in dev) and
  Sign in with Apple (NEXT_PUBLIC_PF_APPLE=on) hidden unless enabled by env.
  Unlock card centred like the sign-in card.
- Sign-in code: 8 digits (Supabase sends 8), cursor starts at the left; all
  texts "an 8-digit code" in 17 languages.
- CHECK-IN as story cards in the Month Wrapped style (CheckinCard.tsx): one
  question per card (expenses, income, account balances) with Yes / fix, a
  summary card; the current account balance is its own question and can be
  corrected on the spot. A strip of the month's days shows which are kept
  up; pick through which day the check-in covers (open days earn their day
  points; checkin.ts + tests). The check-in tick can be taken back; the
  check-in bonus counts once per day.
- Account balances net of open advances everywhere (check-in, Liquidity =
  balance sheet; calc.ts).
- Liquidity card (NetWorthCard): pace caption dropped; day / month / year as
  an aligned table (total · work · investments).
- Progress tile (ProgressStrip): total points pill under the streak. Streak
  flame (ProgressParts) alive from day one: orange, uneven flicker, hotter
  from a week.
- Expenses tiles (CategoryTiles): two income rings side by side, ring above
  its text — share of the month's expected income spent, and share of the
  income earned so far that's spent (both spread over the month).
- Migration `0012_checkin_interval.sql` (profiles.checkin_interval): the
  3 Nov notes say "run it on Supabase" — not confirmed done; check.
- Pushed to `main` (live site) on 4 Nov: `main` = `web-app` at 5587095.
- iOS branch `ios-port-nov04`: port of 4 Nov (safe vault sync, fixed-cost
  rule, one expected rule, month-goal rings, check-in cards, Progress order,
  16 languages) + performance (expected rule 76 → 9 ms, figures cached per
  data/day, Progress 73 → 12 ms); dev builds remember -skipPaywall.

## Done 2026-11-05 — passphrase optional (Bart: "email log-in only, a passphrase as an option")

- Backup branch before the change: `backup/before-optional-passphrase-nov05`.
- vault.ts: a copy WITHOUT a passphrase = the same encrypted_vaults row with
  `kdf.name = "none"`, ciphertext = the plain JSON, iv/salt empty (no
  migration). `plain()` is the Unlocked for it (`protected: false`; opening a
  protected copy throws `NeedsPassphrase`); `unlock(passphrase)` and `open()`
  also read plain copies, so either kind of device reads either kind of copy.
  Tests in vault.test.mjs.
- FinanceProvider: after sign-in `openAccountCopy` — no row → starts a plain
  copy from the account (loadAll); plain row → the app opens straight away;
  protected row → the unlock card (VaultUnlock) as before. Only a protected
  copy auto-locks (15 min) or offers "Lock now"; if another device adds a
  passphrase, a tab without it goes to the unlock card on its next pull.
  `setPassphrase(next | null, current?)` re-saves the copy the new way
  (taking it off checks `current` against the copy first).
- Settings › Extra protection (components/finance/PassphraseSection.tsx,
  signed in only): Add a passphrase (twice, ≥ 12 chars, meter, "nobody can
  recover it") / Remove passphrase (current passphrase). Sidebar chip:
  "Saved to your account" without, "Encrypted and saved" + lock with.
  Account line in Settings says end-to-end only when protected. 11 new texts
  (+ the untranslated "{n} days") in 17 languages.
- Trade-off told to Bart: without a passphrase the data is readable by the
  account (row-level security) and by whoever has full access to the
  Supabase project (incl. the secret key that was pasted in chat on 3 Nov —
  he was asked to delete/roll it).
- To do on iOS + Android before Bart removes his passphrase there: their
  vault sync must read/write `kdf.name = "none"` copies (Vault.kt /
  VaultCrypto) — today they expect an encrypted copy.
- NOT YET TESTED signed in: needs Bart's login + passphrase (Claude never
  types either). Demo + sign-in page checked in the browser; 99 tests pass.

## Done 2026-11-05 — onboarding journey bar

- components/finance/OnboardingProgress.tsx (+ .pf-jb* in finance.css),
  replacing the 3 px line on top of the onboarding card: a node per question
  (Currency, Household, Income, Accounts, Fixed costs, Budgets, Balance
  sheet, Start date) with its icon, on a glass track. The brand-gradient
  fill springs (slight overshoot) to the step you're on, a glowing comet at
  its tip and a sheen running through it; the current node breathes, done
  nodes become a check (pop), ahead nodes wait dimmed. Done nodes can be
  tapped to go back (also from the last screen, which has no Back button).
  Caption "Step n of 8 · <name>" + %, "Start" on Welcome, "All set" at the
  end when the whole track lights up node by node. Transform/opacity only;
  off with Motion off / reduced motion. The old "3 of 8" in the footer is
  gone; "Back" is now translated. 3 new texts in 17 languages.
- Onboarding on a phone: steps no longer run off the right edge (the
  screen grid is one minmax(0, 1fr) column; account names width 0 + flex).
- Bart liked it straight away ("exactly what I had in mind").
- Logo coin (BrandMark): the currency symbol is centred on its INK, not
  its font box — measured once per symbol with a canvas
  (measureText actualBoundingBox) and placed by start point + alphabetic
  baseline; re-measured when web fonts load. Before, Windows' font put € 0.8
  units (of 64) too low; now every symbol (€ $ £ ¥ kr CHF) is within 0.1.
  Port note for iOS/Android: centre the coin's symbol on its glyph bounds.
- Language before the app (Bart): components/finance/LanguagePicker.tsx —
  a pill (globe + the language's own name) on the sign-in card (top right,
  next to the logo) and on the onboarding's Welcome screen; it opens a
  two-column panel with all 17 languages in their own script (spring-in,
  current one checked, Arabic right-to-left), closes on outside click /
  Escape (without closing the onboarding). The sign-in and unlock screens
  now sit in their own LanguageRoot (FinanceProvider), so they switch at
  once — the app's LanguageRoot is inside the provider. Journey bar runs
  right-to-left for Arabic (fill origin + comet on inset-inline-start).
  No new texts (uses "Language").

## Done 2026-11-05 — Loans (Bart: "other loans need a label, and later what we pay off a month at which rate")

- Backup branch: `backup/before-loans-nov05`.
- Model: `Loan` (types.ts; FinanceData.loans, optional) — name, kind
  (student / car / personal / credit / other), balance on `start_date`,
  annual rate %, monthly payment. Lives in the account's copy (vault) and
  the local file only — NO Supabase table (legacy "supabase" source keeps
  it in memory only).
- Maths lib/finance/loans.ts (+ loans.test.mjs): on the 1st after the
  stand and every 1st after that, interest (balance × rate / 12) is added
  and the payment comes off (the last one only what's left). loanAt,
  loanSchedule (≤ 50 yrs), payoff (null = never: no payment, or it doesn't
  cover the interest). Bart chose: the debt goes down by itself.
- Balance sheet (calc balanceSheet + balanceYears): each loan as a debt
  "From Loans" at its month-end balance; years before the stand → Other.
- Page /app/loans (menu "Loans", after Real estate; components/finance/
  loanKinds.ts has kinds/icons/colours): hero (still owed, per month,
  debt-free month, interest still to pay, bar per loan), "Debt over time"
  stacked chart (now → last payoff, hover), a card per loan (left now, %
  paid off, per month, rate, payoff/interest or a warning). Editor: kind
  chips, name, left now, rate, monthly, live preview ("Paid off in … · …
  interest to go"); saving re-stands at today. New loan: "Book the monthly
  payment as a fixed cost" (on) → a fixed expense on the 1st in category
  "Loans" (made once) with recurrence_id = loan id; recurring.ts copies it
  monthly and STOPS once the loan is paid off (test). Changing the payment
  updates this month's booking.
- Onboarding balance step: "Other loans" is a list — per loan a kind icon
  (tap to cycle), a name and the amount; saved as loans (rate/payment 0,
  to fill in under Loans). 27 new texts in 17 languages (loan kinds in
  scripts/i18n.mjs EXTRA).
- To port: iOS + Android (model, maths, page, onboarding).

## Done 2026-11-05 — premium onboarding: quick start or complete setup (Bart approved the design)

- Backup branch: `backup/before-premium-onboarding-nov05`. Still the
  PREVIEW at /app/welcome (saves nothing) until Bart approves; then open it
  for new accounts.
- Routes (components/finance/onboardingRoutes.ts): after Welcome a "How do
  you want to start?" screen with two cards — Quick start (~2 min: currency,
  household, income, accounts, fixed costs; budgets suggested from income)
  and Complete setup (~10 min, 8 chapters: Basics, Income, Money now
  [accounts + investments], Fixed costs and insurance, Home and debts [loans
  WITH rate + monthly], Budgets and goals [savings goal: target + 6/12/24/36
  months → "€ a month · % of income"], History, Security [check-in rhythm +
  optional passphrase via setPassphrase, vault only]).
- Journey bar (OnboardingProgress) takes `nodes`: a node per step (quick)
  or per chapter (complete) with "Chapter n of 8", dots for the questions
  inside a chapter, and a partial fill within a chapter.
- Finale (OnboardingReveal): story cards in the Month Wrapped style —
  left to save each month (count-up), in your accounts, equity (when it
  differs), debt-free month (loans with a payment), "Your books are open"
  + open the dashboard. When continuing, figures set up earlier come from
  the books (fixed costs this month, carried budgets, account balances).
- Remembered: the whole draft per device in localStorage
  (pf-onboarding-draft / pf-onboarding-preview-draft; never the
  passphrase); cleared on finish. Only answered steps are written.
  profile.onboarding = { route, steps, hidden? } (vault/local; stripped for
  the legacy Supabase profile table).
- Dashboard: FinishSetupCard after a quick start — ring "2/8", "n of 8
  chapters done", chips of the open chapters, Continue →
  /app/welcome?continue=1 (complete route at the first open question,
  answered ones skipped, no Back before it), X hides it. Preview: works per
  tab via sessionStorage (pf-onboarding-preview).
- New: provider addHolding (onboarding investments: name, kind, value as
  cost basis, no symbol → at cost until a ticker is added). Onboarding
  overlay no longer scrolls sideways (glow); route cards keep their content
  at the top. 46 new texts in 17 languages (chapter names in i18n EXTRA).
- Checked in the browser (demo, nl): quick route → finale → dashboard card
  → continue → all chapters → finale with equity + debt-free month.
- Open questions for Bart: are the 5 quick questions right, the chapter
  order right, and should "Finish your setup" be dismissable (now: yes, X)?
  Then: make /app/welcome real and open it for new accounts. To port.

## Done recently (2026-10-22/23)

- Balance sheet (web + iOS): own posts with month-end values, calculated
  accounts/prepaid/receivable, equity hero, waterfall, draggable tiles,
  dashboard card Compact/Full. Migration 0003 is applied on Supabase.
- Budgets: spill-out bars, Compare/Own budget, Largest first, heat total
  bar, month slider with forecast months, budget pie.
- Edit/delete any transaction; Month/Year switch in page headers; ∑/▮ chart
  switch; stacked-areas option for category charts; savings This year.
- All web changes of 22–23 Oct ported to iOS (builds; not yet run on the
  iPad — it was unavailable).
- Onboarding draft at `/app/welcome` (preview, saves nothing) — waiting for
  Bart's review.
- Website and iOS fully translated into 17 languages.
- Real-estate module (web, 2026-10-23): `/app/real-estate`. Migration
  `0004_real_estate.sql` (properties, mortgage_parts; applied on Supabase
  2026-10-23). Pure maths in `lib/finance/mortgage.ts` (annuity /
  linear / interest-only, schedule, totals, extra repayments from a month,
  rate change, ownership, LTV, NL tax: renteaftrek − eigenwoningforfait at
  2025 rates) with tests `npm run test:calc`. Page: house filling with the
  ownership share + look-ahead slider, payment split, totals over the term,
  interest/repayment per year chart with remaining-debt line, loan parts
  with editors, extra-repayment simulator (to the highest-rate part),
  fixed-rate period (+1% impact), Dutch tax card, penalty-free 10% room.
  Properties and parts feed the balance sheet automatically (demo: manual
  Home/Mortgage posts removed). Translated in 17 languages. Still to port to
  iOS and Android.
- Android blueprint: `docs/android-blueprint.md`. Android app started
  (2026-10-23): theme, liquid BrandToggle, live amounts, spill-out budget
  bars, FinanceFigures + demo data identical to web/iOS, dashboard (net
  worth, Income/Spent/Balance tiles, budgets), phone bottom bar / tablet
  rail, 17 languages from the web's files, unit tests. Not yet run on a
  device/emulator. Next: charts (sparklines, donut, Income vs Spent),
  Income/Expenses/Net worth/Balance/Budgets screens, Supabase sign-in + sync.

## Done 2026-10-24 (running log — test list artifact has a matching section)
- Dashboard order (updated): [net worth (2/3) | progress block (1/3)] → live tiles + income-vs-spent/donut → balance card → categories → savings → budgets. Balance card compact = two UPRIGHT stacks (Assets | Debt + equity) with the 4 largest posts per side + "+N more". Progress block smaller (rings, level, streak, small "Close <month>" button).
- Animations: Settings › Animations — Motion Full / Light / Off and Moving background On / Off (per browser, lib/motion.ts). Light = tickers 1×/s, background 12 fps / 1× pixels / fewer strokes, looping glows play once, no backdrop blur. Sidebar (now always, not only in development): "Pause animations" + "Background still". Full mode also optimised: background capped at 30 fps.
- Dashboard: the Expenses page chart (per day/month by category, Month | Year switch, title links to /app/expenses) sits above "Spending by category". Balance card says "No debts entered" + link when there are none.
- Bart's own account: example home "Huis (voorbeeld)" (€450k, bought €385k 2021-03, NL) with one annuity part €340k at 3.9%, 30 yrs, fixed until 2031-03 — dummy data at his request, delete when real data goes in.
- Translations: all new texts in 17 languages (764 keys).
- Balance card compact: right side is now a T-account — Assets | Liabilities + Equity side by side, matching totals at the bottom (stacks below ~460px card width).
- Charts: y-axis top rounds to 1/1.2/1.5/2/3/4/5/6/8 × 10^n (was 1/2/5) in CategoryBars/CategoryAreas and YearLines, so a €270 peak gets a €300 axis instead of €500.
- Balance tile sparkline: area AND line split at zero — tile blue above, red gradient below (stronger deeper down); now-dot red when below zero.
- Tile sparklines (Income/Spent/Balance/Net worth): x-axis dates — Month: 1·8·15·22·29 + today lit in the tile colour; Year: short month names, current lit; cross-fade with the zoom, tiny tick marks. Balance's Month-view zero = start of the month (red area below it).
- Settings › Animations › Live decimals 2 / 3 / 4 / 5 (per browser, lib/motion.ts useLiveDecimals/useTickerNow/tickerMs): 2 = cents at 1 s, 3 = cents + 1 small digit at 500 ms (DEFAULT), 4 = + 2 digits at 200 ms, 5 = + 3 digits at 80 ms. Measured on the demo dashboard: 191 → 3 DOM changes per 3 s.
- Live amounts roll like an odometer (LiveAmount + .pf-roll in finance.css): each changed digit slides in over one tick (--roll = tick ms, max 400), up when rising / down when falling; off in Light/Off motion. Same tick rate, so no extra CPU.
- Net worth page: "Asset mix over time" (components/finance/AssetMixChart.tsx) — stacked areas of each month-end's assets this year (from balanceSheet per month; accounts incl. prepaid/receivable, investments split crypto/stocks/precious metals at cost, homes, own asset posts), Share (100%) | Amount toggle that morphs, hover tooltip with % and €, legend hover dims the others. Only this year until multiple years exists.
- Progress rings past 100%: second lap in a lighter tint (LAP_COLORS), its head a dot with a dark shadow lying on the first lap (fitness-watch overlap), legend chip "2nd lap".
- SUBCATEGORIES (categories.parent_id, no migration): Categories page opens each category (accordion) to add/edit/delete subs (suggestions per parent icon, e.g. Utilities → Water/Electricity/Gas/Internet/Phone/TV), edit/delete the category itself, add new categories (shared components/finance/CategoryEditor.tsx). Store: addCategory(parent_id), updateCategory, deleteCategory (subs' transactions move to parent, their budgets soft-deleted). Quick Add: sub chips under a picked category (optional). Category sheet: "Per day" bars stacked by sub, "Per subcategory" list (drills into the sub's own sheet), inline "Monthly budget" editor (from this month on) — works for subs too. Budgets page: subs indented under their category (shown with a budget or spend). Fixed/Variable: sub inherits parent's at creation, editable. Demo: Utilities → Electricity/Gas/Water, Groceries → Supermarket/Market, Transport → Public transport/Fuel/Parking (totals unchanged; tests 30/30).
- Balance page: equity line has a dotted forecast to December (month-end sheet + forecast cash from netWorthFigures; forecast dots hover-only), balance bars keep their segments across months so widths glide (removed the per-month key).
- Balance page 2D view: tile "Balance over time" (StackedMix from AssetMixChart.tsx, now shared): each post per month this year, side switch Assets | Debt + equity, Share | Amount; BalanceBars segments are clickable (picked/onPick) → switches side and lights that post in the chart with a read-out (value, % today, change this year; debts going down = green). Colours shared via balanceColors(sheet).
- Equity ticks live on the Balance hero and the dashboard balance card (liveDelta = nw.liveChange since load; LiveAmount with roll, roll off while tweening). Month labels: full names in the equity waterfall; slider/line labels use shortMonth() (Mrt) instead of name.slice(0,3) (Maa). "Balance over time" moved to the bottom of the Balance page (Bart not fully happy with it yet — revisit).
- Dashboard 'Last updated' pill (components/finance/LastUpdated.tsx): newest updated_at over the user's rows (demo: latest transaction date), green 'Updated today at 21:14' or amber 'Last updated Za 24 Okt · catch up Zo 25 Okt – Ma 27 Okt'; click opens Quick Add (window event 'pf-quick-add').
- Expenses page: category tiles (components/finance/CategoryTiles.tsx) — All + one per category (amount this month/year, share bar, sub count); picking one scopes the page via lib/finance/scope.ts scopeToCategory (subs become groups with shades, '<name> (general)' for direct spend), so the live tile, stats, CategoryBars (title '<name> per day by subcategory') and transactions follow; .pf-scope-in glide.
- INCOME GROSS / NET: migration 0007_income_gross.sql (transactions.gross_amount, nullable; applied on Supabase 2026-10-25). Quick Add income: net received + optional gross (placeholder = net × profile gross/net, Tab takes it) + live deductions; Income page GrossNetChart (gross + net lines per month this year, deductions band; hint card when no gross entered) + 'Gross this month/year' stats. Provider only sends gross_amount when set, so saving works before the migration as long as no gross is entered. Demo salaries carry gross (5200/3850), holiday allowance/bonus at 45%.
- SPREAD EXPENSES: migration 0008_spread_expenses.sql (transactions.spread_months 2–120, nullable; applied on Supabase 2026-10-25). lib/finance/spread.ts: spreadParts (N monthly parts, ids `${id}~k`, last part takes rounding remainder, counted as fixed), withSpread (FinanceProvider shows parts instead of the purchase everywhere), spreadBookValue (paid, not yet used up). Quick Add expense: 'Spread out' toggle, chips 6 mo/1/2/3/4/5 yrs + own months, readout '€41,67 per month, Okt 2026 – Sep 2030'. Month/category lists show '· 6/48'; editing a part opens the purchase; Transactions ledger shows the purchase once ('spread over 48 mo'). Balance: Accounts minus book value, asset 'Spread purchases'. Demo: €2,000 laptop over 48 months. Tests: test:calc spread.test.mjs, test:db.
- INVESTMENTS LIVE (2026-10-25): /api/quotes (Yahoo Finance chart API, server side, symbols only, cached 30 s–1 h; ranges 1d/5d/1mo/1y/5y). lib/finance/quotes.ts (quoteSymbol: crypto → BTC-EUR, metals → GC=F/SI=F, FX EURUSD=X; holdingValue real vs nominal, day change; portfolioSeries; tests). Investments page: live hero (real value ticking, Live badge pulsing while a market is open, today + total chips, Nominal vs Real, chart per period with nominal dashed from 1M, period change = growth excl. money put in, 1D = last 24 h), rows clickable (sparkline, real value, result € and % green/red, nominal), detail sheet (chart, quantity, price, real, nominal, result, today, 52-week range, since). Balance sheet counts investments at market value (Bart: 'balans moet reëel'): lib/finance/useMarket.ts in FinanceProvider puts data.market (runtime only: per holding a year of daily values + today's live value) and quotes.investmentsValue values each month-end at its price (at cost while quotes load or without a quote). netWorthFigures (live net worth tile, cash model) still uses cost. Net worth 'Where it sits': investments grouped per kind (Stocks / Crypto / Metals) at market value. Stock logos: Financial Modeling Prep public logo images by ticker (fallback: type icon) — iOS port: same URL. Dev server now `-H localhost` (IPv6 ::1 only; 127.0.0.1 broke HMR → reload loop).
- TRANSLATIONS (web): all 16 languages complete as of 2026-10-25 (924/924, `node scripts/i18n.mjs report`). iOS String catalog still needs today's texts when features are ported.
- To port: iOS (dashboard order + expenses chart on dashboard + upright balance stacks + motion settings: iOS has NeonLinesBackground 24 fps → add Light/Off + background switch), Android (motion setting when more screens exist).

## Next / open

To do (Bart's list):
1. Review the onboarding draft (`/app/welcome`), then auto-open it for new
   accounts and port it to iOS.
2. Real-estate module: BUILT on web (see above). Migration 0004 applied. Next:
   port to iOS and Android; later per-country rules (DE, BE, UK, US…),
   home value history, rental properties.
3. Multiple years: add/view earlier years (monthly or year totals), year
   switcher; net worth starting before 1 January.
4+6. Month close + achievements: BUILT on web (commit aab3244). Migration
   0005_progress.sql (month_closes, goals, achievements, activity_days)
   written + tested, applied on Supabase 2026-10-23.
   Rules in lib/finance/progress.ts (pure, tested), model in
   progressModel.ts; pages /app/progress and /app/close; dashboard close
   banner + rings/streak strip. Open question: auto-prompt on the 1st or
   only the banner (now: banner). PORTED to iOS (Progress tab, close
   wizard, dashboard strip; SwiftData models; 14 unit tests). Android: rules
   ported + tested; screens wait for Android data/sync (phase 3). Sharing
   achievements later.
5. Android: continue phase 1–3 (screens, Supabase sync); see blueprint §9.
7. Real-estate module (expanded 2026-10-23): home + mortgage parts
   (annuity / linear / interest-only, rate, fixed-rate period, term, start),
   full amortisation schedule (interest vs repayment per month, total
   interest over the term, total paid), % ownership shown as a house that
   fills up, extra repayment scenarios ("pay €X extra → save €Y interest,
   N months sooner"), rate-period end reminder, LTV, home value over time,
   NL specifics (hypotheekrenteaftrek, eigenwoningforfait, NHG,
   aflossingsvrij deel). Feeds the balance sheet automatically.

Decisions (Bart, 2026-10-23): build order = real-estate module → month
close + achievements → onboarding. Achievements: personal first, sharing
later. Real estate: international by default + Netherlands rules now;
other countries' rules later (to do: DE, BE, UK, US, …).

9. Insurance: STARTED on web (/app/insurance, lib/finance/insurance.ts +
   tests, migration 0006_insurance.sql applied 2026-10-23). Premiums per month/year split by kind, deductibles,
   coverage check for your situation (home, mortgage, car, NL), renewals
   timeline with cancel-by dates, policy cards + editor; demo has 7 policies.
   Next: premiums → fixed costs link, policy documents (upload), renewal
   reminders, port to iOS/Android.
8. Rent vs buy: BUILT on web (/app/rent-vs-buy, lib/finance/rentVsBuy.ts +
   tests). Both sides spend the same per month, the cheaper side invests
   the difference; renter starts with own money + buying costs invested.
   Hero verdict at a year slider (1–40), break-even year, Difference/Both
   chart, first-month cost split (interest, repayment, upkeep, owner costs,
   NL tax back), totals, all assumptions as sliders (saved per device,
   prefilled from your home value and rent). PORTED to iOS (tab) and
   Android (screen), same numbers on all three (tests);
   later: investment tax per country (box 3), rent-to-buy later scenario.

9. Insurance module (Bart, 2026-10-23): overview of all policies (health,
   home/contents, liability, car, travel, life, disability, legal aid…):
   insurer, premium per month/year, deductible (eigen risico), coverage,
   renewal/cancel date, policy documents; premiums feed fixed costs; a
   coverage check ("what's missing for your situation"), yearly premium
   total and a renewal reminder.
8. Rent vs buy module (Bart, 2026-10-23): visualise the difference between
   renting and buying over the long term — rent (with yearly increases) +
   investing the difference vs. mortgage costs, maintenance, taxes, value
   growth and equity built; break-even year and wealth after N years.

10. FINANCE WRAPPED (Bart, 2026-10-24): a "Spotify Wrapped" for money, per month, shown after a month close. Several highlight cards to swipe through: biggest income, biggest expenses / top categories, savings rate, net worth change, balance-sheet summary (financial position), streaks/badges earned, comparisons with last month. Fluid, premium, shareable later.

11. MAC APP (Bart, 2026-10-24): native, from the iOS app — Mac Catalyst "optimised for Mac", branch `mac-app` in the iOS repo. Done: Catalyst enabled (same bundle id; Catalyst minimum macOS 15 via IPHONEOS_DEPLOYMENT_TARGET[sdk=macosx*]=18.0 because Bart's 2018 MacBook Pro can't run macOS 26; iOS stays 26.2), receipt scanner gated to iOS/macOS 26 (ReceiptScanning), sidebar navigation via Tab API + .sidebarAdaptable (also iPad), Go menu ⌘1…⌘9, window min size 980×680, hidden title. Builds for Mac + iOS; runs locally ad-hoc signed (no iCloud) with `open -n …/Debug-maccatalyst/Personal Finance.app --args -skipPaywall`. Next: signing with iCloud (Xcode must register the Mac + make a Mac Catalyst profile — Bart's OK needed), Mac polish (hover, menus: New transaction ⌘N, Settings ⌘,).
   PARITY PORT (Bart 2026-10-24: Mac/iOS must copy ALL website functionality incl. today's; features first, then Supabase). DONE in code on `mac-app` (all builds Mac + iOS, 21 unit tests pass): Real estate (Property/MortgagePartRecord, Mortgage.swift = website numbers, screen, feeds balance, demo), Insurance (InsurancePolicy, InsuranceRules, screen, demo), Subcategories (accordion page + suggestions, sheet per day / per sub / budget editor, budgets sub rows, demo subs), Dashboard order + compact progress + Expenses chart + T-account balance card, Animations (Motion Full/Light/Off, Live decimals 2–5 default 3, background on/off, odometer), charts (tight y-axis, red saldo below zero, sparkline dates, rings 2nd lap), Net worth asset mix, Balance forecast + live equity + gliding bars + Balance over time + full month names. NOT YET: visual check of Insurance/Categories/sheet/Budgets/Dashboard/Balance on the Mac (screen was asleep), iOS translations of the new strings (String catalog, at session end), then Supabase sync (sign-in, replace CloudKit). Tests on the Mac: `xcodebuild test … -destination 'platform=macOS,variant=Mac Catalyst' MACOSX_DEPLOYMENT_TARGET=15.0 IPHONEOS_DEPLOYMENT_TARGET=18.0` + ad-hoc signing flags. Open a section directly: `--args -skipPaywall -section realEstate`.

12. DOCUMENT VAULT (Bart, 2026-10-25): a repository in the app to keep financial documents — payslips, bills/invoices, bank statements, mortgage and insurance papers, tax returns, receipts. Ideas: upload/scan (iPhone camera), folders per kind + year, search, link a document to a transaction / income month / insurance policy / property, reminders for expiry/renewal, payslip read-out to fill gross/net. Must be private: end-to-end encrypted (same passphrase approach as the encrypted upload), local-only option like the private data mode. Web first, then iOS/Mac/Android.

13. ENCRYPTED UPLOAD (Bart, 2026-10-25): private data stays local for now (.private/finance.json, dev-only /api/local-data). Option to upload encrypted: browser encrypts with a passphrase only Bart knows (WebCrypto AES-GCM, PBKDF2/Argon2 key), Supabase stores ciphertext only. BUILT 2026-10-25: migration 0009_encrypted_vault.sql (one row per user: ciphertext, iv, salt, kdf; RLS own row; DB tests) — applied on Supabase 2026-10-26. lib/finance/vault.ts (PBKDF2-SHA256 600k → AES-256-GCM, Web Crypto; tests). Settings › 'Encrypted copy in your account' (local mode): sign in (SignIn in a sheet, no demo link), upload (passphrase twice, ≥12 chars, meter) / restore (decrypt, confirm, replaces local data). Passphrase never stored or sent. Next: restore on iPhone/Mac app; document vault reuses this.

14. COMPARE (Bart, 2026-10-25): Expenses › Vergelijken. lib/finance/compare.ts (+tests): spend per top-level category per month per year; earlier years without data get a SAMPLE (this year × 0.8 / 1.2 / 0.9 with wobble, flagged 'voorbeeld', never stored; a month with real spending uses real numbers). YearCompare: one smooth line per year (this year bold red, rest dashed at the earlier years' average), min–max band + average, year chips, category select, Per month / Added up, YTD vs last year. MonthCompare: a month vs last year / average per category, bars + € / % difference. Next: import real history (Bart's Numbers sheets 2019–2025 as CSV), category vs category chart, compare in the category sheet.

15. DASHBOARD YEARS VIEW (Bart, 2026-10-26): top-right Month · Year · Years switch on the dashboard. Month / Year drive the live tiles (controlled) and the expenses chart; Years swaps the tiles for YearsOverview (income / spent / balance per year 2022–2026: this year solid + dashed forecast cap, expected this year, % vs last year, average per year, total; samples for years without data) and the expenses chart for YearCompare. compare.yearTotals (+test).

16. HISTORY IMPORT (Bart, 2026-10-26): FinanceData.yearSnapshots (assets/liabilities per year → equity backdrop on the dashboard net worth card), yearCategoryTotals (spending per category per year 2017–2025) and yearIncomeTotals (income per year + gross; 2018 gross estimated from 2019's ratio). Local data only — needs Supabase tables before sync. compare.ts: real transactions first, then the year total's remainder spread evenly over months without transactions ('jaartotaal'), samples only for years with nothing imported, income never invented for imported years. historyBack() → Years view and Compare show all years (older ones hidden behind chips in Compare).

17. PAYSLIPS (Bart, 2026-10-26): Income › paperclip per month (Year view) uploads a PDF/image to .private/docs via /api/local-docs (dev-only, localhost, owner-only files); PDFs are read server-side with pdfjs-dist 6.4.299 (serverExternalPackages) and lib/finance/payslip.ts (gross / net / wage tax / period, Dutch + English; tests); sheet shows read vs entered and 'Use these figures' updates (or adds) the month's salary; archive 'Payslips' by year. FinanceData.documents. Local mode only — encrypted account storage still to do (document vault).
18. HOUSEHOLD (Bart, 2026-10-26: 'inkomen + wie betaalde', stacked per person): Profile.household (members id/name/colour; 2+ = together), Transaction.person_id (income: whose; expense: who paid, null = shared). Migration 0010_household.sql (profiles.household jsonb, transactions.person_id) + DB tests — applied on Supabase 2026-10-26. lib/finance/household.ts (+tests). Settings › Household, onboarding step 'Who are these books for?', Quick Add 'From' / 'Paid by', Income 'Together / Per person' and Expenses 'Together / Who paid' (PeopleSplit: stacked bars per month + totals/shares), person tags on transaction rows.

19. ACCOUNTS LIKE THE BANK (Bart, 2026-10-26): spending without an account counts on the default account (calc.accountFlows); income without an account is 'Amounts to receive' (calc.pendingIncome) — its own balance line, unfoldable per transaction; Quick Add income has 'Still to receive'. Accounts fold grouped by kind (current / savings / credit / cash) in the order added, empty accounts hidden; leftover shows as 'Correction'. Bart's local data: savings accounts as in his bank (Spaarrekening I, II, De 10 van Gent, Autoverzekering, Gemeentelijke Belasting — the last two moved from balance posts), 2026 history booked on Lopende rekening, the old correction account removed. Balance equity waterfall: Per year.

20. LIQUIDITY + GLOSSARY (Bart, 2026-10-26): 'Net worth' renamed 'Liquidity' (nav, page, dashboard card, tile; route stays /app/net-worth) — accounts + investments at market value (netWorthFigures uses investmentsValue when quotes are in); asset mix per kind at market value. Glossary: lib/finance/glossary.ts (18 terms, keys extracted by scripts/i18n.mjs), page /app/glossary (nav foot, above Settings), InfoTip ⓘ on Liquidity, balance Assets / Liabilities / Equity and auto lines, investments Nominal / Real. Bart wants to see the ⓘ first before adding more.

21. NEW COMPUTER (2026-10-26): sign-in shows "Start local data on this computer" in dev when there's no private file; it PUTs an empty file and opens /app/settings#vault to restore the encrypted copy.

22. QUICK ADD (2026-10-26): the subcategory row always opens under a picked category, with an inline "+ Subcategory" chip (takes the parent's icon/colour, Enter saves and selects). It also remembers descriptions: typing a note used before (datalist suggestions) fills in that transaction's category/subcategory and account, never overriding what was picked by hand in the form; hint "Filled in like last time". New transactions only.

23. BART'S DATA FILLED IN (2026-10-25/26, local only): accounts in his bank's order, investments (live quotes, logos), 2017–2025 history, mortgage from the bank offer (two annuity parts), home, rent vs buy prefilled from the home (purchase price, loan parts, weighted rate) and property.comparable_rent.

Next (web): see whether Bart likes the ⓘ tips before adding more; category vs category compare; compare inside the category sheet; payslips into the encrypted vault (document vault, 12); Supabase tables for the local-only fields above; onboarding review; Finance Wrapped (10). Then port everything to iOS/Mac/Android when Bart says the web is done — the port list is Bart's Apple Note "port list" (Mac only; on Windows ask him or read this file).

24. MONTH WRAPPED (2026-10-26): the month close is now 6 steps — Income, Fixed costs, Your month, Budgets, Month-end balances, Summary. "Your month" = story cards (components/finance/MonthWrapped.tsx, data lib/finance/wrapped.ts): saved/in/out/savings rate vs last month; where it went (top variable categories + biggest single expense); a watch-style ring per variable category against its budget (or, without one, the 3-month average) with a red second lap when over; investments' month (start/end, best/weakest, from data.market); equity change; facts (expenses entered, days without spending, most expensive day, fixed costs). Tap right/left or arrows, segments on top. "Budgets" = next month's plan (lib/finance/budgetPlan.ts: budgets carry on until changed via budgetIn; proposal = 3-month average; goals = / −5 / −10 / −20% per category or for all; saved on closing). Item 10 (Finance Wrapped) is thereby started inside the close.

25. PORT TO iOS/MAC (2026-10-27), iOS repo branch `ios-port-oct26` (pushed; backup zip `Personal Finance_backup_pre_port_20261026.zip`): new ring colours; Progress › Streaks and calendar (DayRings); month close in 6 steps with Month Wrapped (story cards, category rings), next month's budget plan (BudgetPlan; budgets carry on everywhere via BudgetPlan.budgetIn), ring legend notes, tappable lines, expandable celebration; Quick Add — sums (AmountExpression), subcategory chips + inline add, remembered descriptions, Paid with / Received on, payday date + 'This is my payday', gross on income, spread out (Transaction.grossAmount / spreadMonths / personID; spread parts counted in FinanceFigures + BudgetCalculator via Spread); income tile salary tick; Settings › Payday; Investments live (QuoteService = /api/quotes, Quotes = quotes.ts; hero, drag-select return + zoom, nominal pinned, rows with logos + own period, detail, Value per holding); balance sheet at month-end market prices; 'Liquidity' rename + Glossary + ⓘ; payslips (FinanceDocument model with external storage; Payslip reader verified on real payslips = same numbers as the web; detail → IncomeRecord); payslip badges; 'Last updated' pill; ≈ per day left over. All strings in 16 languages (script /tmp/x/ios_i18n.py idea: reuse web translations; keep Xcode xcstrings format). Builds for iPhone simulator and Mac Catalyst; checked in the simulator (Progress, Investments, Month close, Dashboard). DEBUG flags: -section <tab>, -scrollTo calendar|holdings|mix, -openClose <step>.
    DONE 2026-10-27 (later): dashboard Month · Year · Years (YearsOverviewCard; Years swaps the tiles and the chart for YearCompare), Expenses › Compare (YearCompareCard per category, MonthCompareCard; Compare.swift = compare.ts, samples for empty months, no imported history yet); household (HouseholdMember model synced, Household.swift = household.ts, Settings › Household, From/Paid by chips in Quick Add, PeopleSplitCard on Income 'Per person' / Expenses 'Who paid', PersonTag in rows); spread purchases as k/N parts in month lists + 'spread over N mo' in the ledger; pinned category scope bar on Expenses; equity value axis on the balance line; BrandToggle segments equal width; Month Wrapped investments card (year quotes). Mac Catalyst builds. Extra DEBUG flags: -dashboard.years YES, -openSettings, -perPerson, -scopeFirst, -wrappedCard <n>.
    Left for later on iOS: onboarding wizard (web version is still a draft preview at /app/welcome — port once Bart has reviewed it); imported history (yearSnapshots / yearCategoryTotals / yearIncomeTotals) + equity backdrop — arrive with Supabase sync, Compare already takes them in shape.
26. ANDROID PORT (2026-10-27), repo ~/Developer/personal-finance-android, branch main (pushed). Storage: one JSON file in the app's private files in the web's FinanceData shape (FinanceStore + Doc: collections camelCase, Supabase column names, money as strings, soft deletes with deleted_at + updated_at for later sync, collections Android doesn't know are kept and written back); read in the background; demo year on first launch (same generator as web/iOS, incl. holdings, home + two-part mortgage, balance posts, insurance). Screens: Dashboard (Last updated pill, Liquidity live, close banner, compact progress, Month · Year · Years, balance card, expenses chart / year on year, carry-on budgets), Income (tile, stats, per category or per person, months, payslips via pdfbox-android, this month), Expenses (tile, category tiles + pinned scope bar, stats, category bars or who paid, Compare year on year + month against month, this month with spread parts k/N), Liquidity, Balance sheet (equity line + forecast + value axis, bars, lines, own posts per month; homes and mortgages from Real estate; investments at month-end market prices), Investments (Yahoo, Live badge, period chart with nominal, holdings with logos/sparklines, detail, add/delete), Transactions (ledger, spread once), Budgets (carry on, edit from a month), Categories (subs with suggestions, editor), Progress (level, rings with second lap, streaks + calendar, badges incl. payslips) + month close (6 steps with Month Wrapped and budget plan), Real estate (Mortgage 1:1, same test numbers), Insurance (rules 1:1, same tests), Glossary + ⓘ, Settings (currency, income + payday, household, accounts, start over), Rent or buy, Quick Add (sums, subcategories, remembered descriptions, accounts, household, fixed, spread, gross, payday). 17 languages: the web's files + app-only overlay assets/i18n/app/<lang>.json; tools/check-i18n.py lists untranslated t("…"). 34 unit tests (web numbers). Checked on the Pixel 9 emulator (slow on the 2018 Intel Mac: ~10× a phone; use a release build signed with the debug key for realistic speed). Debug extras: --es section <name>, --es close 1 --ei closeStep n, --es importPayslip <file in files/>. Not yet on Android: onboarding (web draft), Value per holding chart, motion settings, receipt scan.
27. ENCRYPTED SYNC between web, iPhone/Mac and Android (Bart's choice 2026-10-27: end-to-end encrypted, not plain tables). One vault per account (encrypted_vaults, migration 0009): the whole FinanceData sealed with the passphrase (PBKDF2-SHA256 600k → AES-256-GCM, byte-compatible on all three: web vault.ts, Android data/Vault.kt, iOS VaultCrypto — each opens a copy sealed by the web, tested). Sync = fetch → open → merge (lib/finance/vaultMerge.ts; Android data/VaultMerge.kt, iOS VaultMerge — same tests: newest updated_at per row wins, deletions remembered as {collection,id,deleted_at} or rows with deleted_at, newest profile.updated_at wins, other keys from local) → keep → seal → put back; the apps' put is conditional on the vault's updated_at (another device uploaded meanwhile → merge again). Web: local mode now records deletions + profile.updated_at in update() (trackChanges); uploading the encrypted copy merges with the copy that's there first (needs the same passphrase). Android: rows soft-deleted in its own file; Settings › Encrypted sync (password or email code; passphrase optionally remembered in the Android Keystore); syncs at start. iOS: SwiftData ⇄ FinanceData JSON (VaultExport, round-trip tested), changes found against the last synced snapshot (Application Support/vault-snapshot.json) so no edit code changed; Settings › Encrypted sync; tokens + remembered passphrase in the Keychain; syncs at launch; CloudKit stays for Apple devices. Config: Android local.properties supabase.url/supabase.key, iOS Personal Finance/Supabase.json — both git-ignored, copy from .env.local on a new computer. Documents: only the figures travel (files stay on the device they were added on). NOT YET TESTED end to end: needs Bart signed in on a device with his passphrase (Claude never types either).
    Android (2026-10-27): domain ports AmountExpression, BudgetPlan, DayRings, Salary, Payslip + tests (17/17). The app itself is still the skeleton (dashboard + rent vs buy, demo data, no storage): screens wait for the decision how Android stores data (blueprint phase 1: Supabase sign-in + sync).

Open questions for Bart:
- Dashboard balance card default: Compact or Full?
- Earlier years: monthly totals enough, or import transactions?
- Month close: start automatically on the 1st, or only on demand?
- Android: PWA first? minimum Android version? on-device receipt scanning?

Before going live with the web app: hide the Apple sign-in button until it's
configured, set the Supabase Site URL, merge `web-app` into `main` (with
Bart's OK). Still to do on iOS: replace CloudKit with Supabase sync, align
the dashboard net worth ticker with the net worth model, app icon.

## Done 2026-11-05 (later) — Bart's iPad / investments feedback

- Investments page: switching the period of the bottom chart (Value per
  holding) no longer jumps the page to the top — the chart keeps the last
  loaded period while the new prices load instead of disappearing (page
  `shown`, PortfolioMix `picked`).
- Background lines (NeonLines): slower (clock 0.4×) and the speeds close
  together (0.04–0.058) — one line raced ahead of the others and stuttered.
- Passphrase on the iPad (live site asked for it after every tab switch:
  Safari drops background tabs, and the key lived in the tab's memory):
  "Remember on this device" on the unlock card (on by default) keeps the
  derived keys in IndexedDB as NON-extractable CryptoKeys
  (lib/finance/vaultKeys.ts; never the passphrase) for 30 days; forgotten on
  Lock now, sign-out, removing the passphrase, or a changed passphrase.
  vault.ts: `unlock()` now seals under the salt of the copy it opened (all
  web devices converge on one salt, so a remembered key keeps opening other
  devices' saves), `keys()`, `fromKeys()` (+ tests). A remembered copy
  doesn't auto-lock. NOT LIVE until `main` is updated (Bart's OK) and NOT
  tested signed in (needs Bart's passphrase). Note: the web-app build also
  lets Bart drop the passphrase entirely (Settings › Extra protection) —
  but iOS/Android can't read plain copies yet.
- Onboarding investments are LIVE now: search a share, fund or coin by name
  or ticker (new /api/search — Yahoo search, server side, only the typed
  text goes out; crypto as the coin, metals as XAU/XAG/XPT/XPD), pick it,
  enter how many → value = live price × quantity (ticking, day change,
  "Live"), optional "Paid in total" (else cost = value now). Not listed →
  "Add … by hand" (old way, at cost). Saved as real holdings with symbol +
  quantity. components/finance/InvestmentSearch.tsx. Enter/Escape in the
  search no longer move/close the onboarding. 16 new texts in 17 languages.
  Still no "add holding" on the Investments page itself — could reuse this.

## Done 2026-11-05 (evening) — onboarding round 2 (Bart's review)

- Fixed costs, insurance and budgets: "+ Add …" adds an own line (name +
  amount); saved as a category / policy (kind other) / budget by that name.
- Loans: no more tap-to-cycle (it jumped to "Car"); a new loan starts as
  Other loan with kind chips (student, car, personal, credit card, other)
  under it, and Other gets its own name.
- Savings goal: the four squares (misaligned) are now a brand slider —
  3, 6, 9 months … 5 years — with "within 1 year · by November 2027".
- Check-in: twice a week / weekly ask WHICH days (components/finance/
  WeekdayPicker.tsx; also in Settings › Check-in). Profile.checkin_days
  (0 = Sunday; account copy / local only, stripped for the legacy Supabase
  profile). checkin.ts `periodOf(d, interval, days)` / `startDays`: a period
  starts on a chosen weekday and runs to the day before the next one
  (defaults Mon + Thu / Mon, as before) + test.
- Background trail (OnboardingTrail.tsx): a still winding line behind the
  onboarding with a dot per chapter (per step on the quick route); finished
  ones glow green, the part of the line up to them lights up, and a chapter
  finished now flashes once. Cards are near-opaque so it stays behind them.
- Onboarding investments: "Paid (optional)" as Total or Per share / Per
  coin / Per ounce (× how many = cost basis, in the profile currency), and
  the result vs paid (€ and %) under "Worth now" (InvestmentSearch
  `paidEach`, `paidTotal`).
- NOT translated (see the to-do at the top).

## Done 2026-11-05 (night) — the finale tour + a live month while you set up

- Onboarding preview panel ("Your month"): the day + time (ticking), "Day n
  of N" with a month bar, and — once the income is in — Earned / Spent /
  Saved so far this month counting live (income and fixed costs + budgets
  spread over every second of the month); Equity ticks on at what's left
  to save per second from the moment the setup opened.
- Finale (OnboardingReveal) is now a guided tour of up to 13 story cards,
  each building itself up: intro (what's live) → balance sheet post by post
  with equity → live income (earned so far, € per second, month bar) →
  fixed costs booking themselves (used up so far, live) → budget bars
  filling, one spilling over → left to save + the goal's share → investments
  live (Live badge, today's change, holdings) → adding a transaction (paid
  with current account / credit card, spread out, advance) → check-in
  (three ticks, +15 points, streak flame, rings; the chosen rhythm) → how a
  month goes (1st, every day, payday, close + Wrapped) → my idea: RUNWAY
  (months the accounts would cover fixed costs + budgets) → debt-free month
  → open the dashboard. Back / n of N / Skip the tour under the card.
- Ideas for later: a "money per second" tile on the dashboard (net saving
  rate ticking), runway on the Liquidity page, the tour reachable from
  Settings ("Show me around again").

## Done 2026-11-05 (night) — Add investment panel

- On /app/investments the + (QuickAdd FAB) no longer opens Quick Add: it
  sends "pf-add-holding" and opens AddHolding (components/finance/
  AddHolding.tsx) in a large panel (Sheet `wide`, .pf-ah*). Left: search
  (/api/search) or tap a popular one (BTC, ETH, gold, silver, VWRL, IWDA,
  ASML, Apple, Nvidia, Microsoft); after picking: logo, live price + today,
  a chart with period switch; "How much do you have?" as Shares/Coins/Ounces
  or an Amount in € (→ quantity at today's price); "What did you pay?" as
  Total or Per share/coin/ounce (empty = today's value); "Bought on" (date
  → date_added). Not listed → by hand (name, kind, worth today, since).
  Right, live: worth now (ticking), paid, result € and %, how many, share of
  the portfolio with a bar; "Add to my investments".
- Holding actions (components/finance/HoldingTrade.tsx, same large panel;
  opened from the holding's detail sheet — Buy more · Sell · Edit · Delete
  — via "pf-holding-action"): BUY MORE adds shares (or an amount → shares at
  today's price) and what was paid (total or per share; empty = today's
  price) → average price follows; an earlier purchase date moves the start.
  SELL takes shares off ("All of it"), removes the matching part of what was
  put in, shows the result on this sale; selling everything deletes it.
  EDIT: name, shares, paid in total (with average), since. DELETE asks
  "Sure?" first. Side panel: before → after (shares, put in, average price,
  worth now). Provider: updateHolding / deleteHolding (soft delete).
  A cost kept in another currency (e.g. dollars) is converted at today's
  rate and saved in the profile currency on any change.
- Not yet: the sale's money booked onto an account; a list of past trades.
  Texts not translated (to do).

## Done 2026-11-05 (late) — more metrics in the tour

- Budget card: the over-budget spill no longer runs out of the card (rows
  at 84% so 20% over fits).
- New tour cards (OnboardingReveal `keyFigures`, `freedom`): YOUR NUMBERS —
  savings rate (20%+ strong), fixed costs of income (under 50%), what an hour
  of work brings in (net ÷ 173 h; "a €40 dinner costs 1 h 48 min of work"),
  free to spend per day (budgets ÷ 30.4), equity in months of living,
  mortgage of home value (LTV) — each with a rule of thumb and a colour.
  FINANCIAL FREEDOM — the freedom number (25 × a year's fixed costs +
  budgets, the 4% rule), % already there (accounts + investments), years to
  get there saving what's left at 5% a year.
- Bart loves these metrics: put them on the dashboard / Liquidity page too
  (runway, savings rate, freedom number, hours of work) — next.

## Done 2026-11-05 (late) — ready for testers

- Onboarding is REAL now when signed in (/app/welcome saves; the demo stays
  a preview). OnboardingGate (in the app layout) sends a brand-new account
  there by itself: vault/supabase source, no profile.onboarding, no
  transactions, no account balances. Closing it halfway leaves this tab on
  the app (sessionStorage pf-onboarding-skipped); it asks again next visit.
- Invite codes: NEXT_PUBLIC_PF_SIGNUPS=invite shows "Create account" with
  an Invite code field (sent as user metadata `invite`); a link
  …/app?invite=CODE opens on Create account with the code filled in.
  Migration 0013_testers.sql: table invite_codes (code, note, max_uses,
  uses; no policies = invisible to users) + function
  public.hook_check_invite (Supabase Auth hook "Before user created":
  refuses unknown / used-up codes with 403, counts uses). "open" still
  works without a code.
- Feedback: a "Feedback" pill beside the + (signed in only) → sheet: kind
  (broken / idea / love / other), message → table feedback (0013; RLS:
  insert/read own; page, screen size, browser, language saved with it).
- Privacy page for testers: /privacy/web-app (what's stored, Supabase EU,
  who can read it with / without passphrase, prices via Yahoo, no tracking,
  removal on request), linked from the sign-in card. NOTE: the main
  /privacy page still says "no accounts, nothing leaves your device" —
  out of date now that the apps sync; rewrite before the App Store update.
- DB tests: 59 pass (8 new for invites + feedback).
- BART TO DO before inviting: run 0013 (and check 0012) in Supabase, switch
  on the hook, Site URL + redirect URLs, custom SMTP, add invite codes,
  Vercel env NEXT_PUBLIC_PF_SIGNUPS=invite, then OK to push web-app → main.

## LIVE 2026-11-05 — open for testers

- Supabase (done with Bart, step by step): migrations 0012 + 0013 run;
  Auth Hook "Before User Created" → public.hook_check_invite ENABLED;
  URL Configuration already right (Site URL yourfinanceacademy.com, redirects
  incl. www, localhost:3000, *-beekwilder.vercel.app); custom SMTP via Resend
  already on (noreply@yourfinanceacademy.com), 30 emails/h; invite code
  VRIENDEN-2026 (max 20 uses, note "eerste testers").
- Vercel: NEXT_PUBLIC_PF_SIGNUPS=invite (Production, Config).
- `main` pushed (Bart's OK): c396e95 (everything of 4–5 Nov), then 2782f36
  removes the site-wide "Enter the vault" preview lock (Bart: remove
  entirely; components/LockGate.tsx kept, unused). Website is public.
- Checked live: https://yourfinanceacademy.com/app?invite=VRIENDEN-2026 opens
  on Create account with the code filled in.
- Tester invite link: …/app?invite=VRIENDEN-2026. More codes: SQL insert into
  public.invite_codes (code, note, max_uses). Feedback: Table Editor ›
  feedback. Not yet tried end to end: a real tester sign-up (code email,
  hook, onboarding saving) — first tester = first real test.

## 2026-11-05 (evening) — incident: the setup saved over Bart's books

- Bart ran /app/welcome on the live site while signed in; since "ready for
  testers" it saved for real and added 42 items (accounts, categories,
  budgets, fixed costs, home/mortgage posts, a holding, insurances, a goal)
  and overwrote his current account (name/balance) and profile settings.
- Fixed: /app/welcome only saves for a new account (no transactions, no
  account balances) or one that began the setup (profile.onboarding);
  otherwise it's a preview. On web-app — LIVE only after the next push.
- Undone on localhost with a dev-only tool (Settings › "Undo the setup",
  components/finance/SetupUndo.tsx; provider `rewrite`): rows changed in the
  picked minutes removed (as tracked deletions), rows already in the local
  backup (.private/finance.json, 3 Nov) put back, profile fields from the
  backup, setup marker removed. Bart confirmed: data back. Values put back
  are from 3 Nov (current account balance / income / payday — Bart to check).
- Lesson: the account copy has no history (Supabase Free has no backups);
  consider keeping the previous copy (e.g. a second row / version) before
  big writes.

## Done 2026-11-05 (evening) — tour polish + Key figures

- Tour: subtle round arrows left/right on the card; the card you leave
  pops away over the next (back: slides away). Balance card is a real
  T-account (Assets | Liabilities + Equity, equal totals, "In balance",
  why it's unique); negative equity: "turns positive in N months" at
  what's left to save. Budget bars: the budget is a tick at 80% of the
  track, overspend red inside the bar (nothing sticks out).
- lib/finance/metrics.ts (+ metrics.test.mjs): keyMetrics (savings rate,
  runway, fixed costs of income, an hour of work, free to spend per day,
  equity in months of living, debt ratio — each with a rule of thumb and a
  tone), freedom (25× yearly spending, share there, years at 5%),
  monthsToPositive. components/finance/useKeyFigures.ts feeds it from the
  books (expected month = Budgets' rule, accounts + investments at market,
  balance sheet).
- Page /app/figures "Key figures" (menu after Balance sheet): freedom ring
  + number + year reached, "Saved this month so far" ticking per second,
  negative equity counter, a card per figure. Dashboard: Key figures strip
  at the bottom (freedom %, savings rate, runway, free per day, debt ratio)
  → "All key figures". Not translated yet.
- The tour still has its own copy of the figures (OnboardingReveal
  keyFigures) — could switch to metrics.ts.

## Done 2026-11-05 (late evening, on the Mac) — onboarding round 3, key figures, polish

LIVE: `main` = 842b0ed (Bart's OK, 5 Nov late evening; Vercel success). Since then also: big welcome, points for finishing the setup (setup-quick 100 / setup-complete 250) + the dashboard celebration (SetupCelebration), runway goal setting (profile.runway_goal), mortgage on the debt-free card.
- Month compare (Expenses): bars glide to the new month, rows slide to their
  new rank (useFlip) instead of rebuilding. Sidebar scrolls when tabs don't fit.
- Key figures: runway and freedom used the 1 January balances (Bart saw
  −2,2 months) → now today's balances (balance + accountFlows; runway without
  investment accounts). Hero tiles got padding. Freedom sentence in plain words.
- Onboarding (complete route):
  - Fixed costs: Rent and Mortgage apart; Energy & water and Internet & phone
    open into their bills (subcategories; mobile per person when together);
    bills can be LINKED into one ("Electricity + Gas") and have a PERIOD
    (monthly / quarterly / twice a year / yearly → counted per month); a
    BOOKING DAY per fixed cost, bill and subscription (books on that day,
    later changed via the transaction's date).
  - New Subscriptions screen (Netflix, Spotify, … own lines), each a fixed
    cost under Subscriptions. Insurance premiums also book as fixed costs
    (category Insurance). Neither is asked twice any more.
  - Home step: optional Mortgage details (parts: annuity / linear /
    interest-only, rate, years to go, extra) → this month's interest vs
    repayment, mortgage-free month, interest to go; saved to Real estate
    (property + mortgage parts) and it drives the Mortgage fixed cost.
  - The card's height glides with its content (ResizeObserver) — Bart's rule:
    containers never jump. Preview amounts never wrap; panel 320 px.
  - "Jouw maand" flow bar: calm pills (subscriptions / insurance / budgets one
    each, < 4% → rest), names on hover. Spent so far in red.
  - Preview only: "Test: fill" / "Test: clear" (made-up answers → last step).
- Tour (OnboardingReveal): carousel slide + swipe instead of the pop; ONE
  height for all cards (tallest measured once), scaled as a whole (CSS zoom)
  to fit the window; intro glance (equity live, four numbers, pills jump to
  their card); Live income month chart (income vs spending, now → month end);
  runway as accounts emptying month by month + the sum + what it takes to six
  months; debt-free as loans going down year by year; final card with what's
  set up and what's coming (check-in, payday, month close); calendar leaf for
  the booking day; free-per-day shows its sum.
- To port to iOS / Android: all of the above (onboarding model: Line.split,
  Part.linked/every/day, subscriptions step, mortgage details; key figures fix).

## LIVE 2026-11-06
- `main` pushed (Bart's OK) at 573be3f: phone tab bar (4 tabs + More),
  `/app?demo=1`, demo data in the visitor's language (Rent = noun, Renting
  on rent-vs-buy), no dev badge, Wrapped equity line, phone budgets
  (amounts under the bar). Vercel: success.
- Product site (A+B concept) still local only:
  `scrollcraft/builds/personal-finance-v2/site/concepts/ab.html`.
- System map updated: https://claude.ai/artifact/M57781RSTL8h4RzksrgGd4
  (Apple Note "Personal Finance — datastructuur" mirrors it).

## LIVE 2026-11-06/08 — product homepage
- `/` = the product site: static page `public/home/index.html` (+ shared.js,
  img/), served by a beforeFiles rewrite in next.config.ts. Old homepage at
  `/academy`. Live devices run `/app?demo=1` (the framed demo no longer flags
  the tab as demo: FinanceProvider checks window.top).
- 17 languages via `public/home/i18n.js`: K = Dutch texts, L[lang] arrays in
  the same order (arrays for blocks with inline tags). Same language as the
  app (localStorage pf-lang, else browser). New homepage text = add to K and
  every L array (shape check: see the commit of 8 Nov).
- Visitor pay input (page only), investments/equity breathe ±0.05% for show.
- Demo income now booked on the current account (runway was -8.1 months).
- Still Dutch: static screenshots (st-*, ob-*, wr-*) — regenerate per language.

## Done 2026-11-10 — Stripe sandbox for Personal Finance Premium (TEST MODE only)

- Account: "Your Finance Academy sandbox" (acct_1Ua9IfQlQbxXjawr, livemode false). No KvK yet → no live mode.
- Route (Claude's pick, Bart: "doe maar wat jij het beste lijkt"): Stripe Billing with
  Stripe-hosted Checkout + Stripe Customer Portal; RevenueCat (project "Personal Finance",
  entitlement personal_finance_premium) reads the subscriptions through its Stripe
  integration; RevenueCat webhook → Supabase. Not RevenueCat Web Billing (that would
  make its own Stripe products and duplicate these).
- Product prod_VbPuHHHnlFR3ag "Personal Finance Premium" (tax code txcd_10000000,
  metadata trial_days=7, revenuecat_entitlement=personal_finance_premium).
- Prices (EUR, VAT inclusive; amounts approved by Bart 10 Nov; earlier test prices archived):
  - pf_premium_monthly price_1UaD5EQlQbxXjawrsEH1qgGc €14.99 / month
  - pf_premium_yearly  price_1UaD75QlQbxXjawrul0XTbRr €119.99 / year (≈33% off monthly)
  - pf_premium_2year   price_1UaD76QlQbxXjawrIe5IQeLL €199.99 / 2 years (web only, ≈44% off)
  Changing an amount = new price with the same lookup_key (transfer_lookup_key), never edit.
- Trial: 7 days with card on file, set per Checkout Session
  (subscription_data.trial_period_days = 7), not on the price.
- Customer Portal bpc_1UaD4uQlQbxXjawroi9187oo (default): cancel at period end with
  reason, switch between the 3 prices (downgrades / shorter interval at period end),
  payment method, invoices, name/email/address; return URL /app/settings.
- Still to do: code (API route for Checkout Session + portal session, webhook or
  RevenueCat-only), connect Stripe in RevenueCat + map the 3 prices to the entitlement,
  keys in Vercel (Bart does that himself), Stripe Tax once registered.

## Done 2026-11-10 — Year close + Year Wrapped (web; backup branch `backup/before-year-close-nov10`)

- /app/close-year?year=YYYY. Closable once December of last year is closed
  and the year isn't (lib/finance/yearCloseModel.ts `closableYear`). Six
  steps: Your year (Year Wrapped) · For your tax return (balance sheet on
  31 Dec = stand on 1 Jan, mortgage interest paid that year, net + gross
  income, payslips kept) · Yearly costs (fixed costs per category vs the
  year before — only when that year has ≥ 10 months of fixed costs; policies
  renewing in the next 12 months with cancel-by) · Opening balances (each
  account: start of the year + its flows; editable) · Next year (savings goal:
  same / +10% / +20% / own / none → Goal kind save, created 1 Jan next year) ·
  Summary → Close.
- WHY opening balances: accounts.balance is the balance at the START of the
  year (screens add the months). Nothing rolled it on before, so in January
  equity fell back to the start of last year. Closing now saves the new start
  balances and keeps the old ones in profile.year_closes[].accounts_start
  (account copy only, no Supabase column; stripped in updateProfile) so the
  year can still be shown later (`asOfYear`). An unclosed past year is told
  "as of its last second" (`yearNow`).
- Year Wrapped (components/finance/YearWrapped.tsx, lib/finance/yearWrapped.ts
  pure + tests/yearWrapped.test.mjs): saved/in/out/rate vs last year (imported
  yearIncomeTotals/yearCategoryTotals when no transactions), month by month
  bars (green up/red down, best glows), where it went (top 5 variable
  categories, biggest expense), investments over the year, equity line
  (Dec before → Dec), facts (expenses, no-spend days, priciest day, fixed
  costs, months closed, badges). MonthWrapped's frame is now WrappedStory.
- Points: 500 as achievement `year-close:YYYY`. Entry: December's month close
  continues to the year close; Progress banner "Close YYYY" + chips "YYYY so
  far" / "Year Wrapped YYYY"; dashboard strip after the month close.
- Running year: /app/close-year shows "Your year so far" (Wrapped only).
  Dev only: ?preview=1 walks all steps (Close stays off).
- 64 new texts in all 16 languages ("Year Wrapped" stays English like
  "Month Wrapped").
- To port to iOS/Android later (with the account start-of-year roll-over!).

## Done 2026-11-10 — Web billing code (Stripe Checkout + portal → RevenueCat), TEST MODE

- Setup checklist for Bart: docs/billing-setup.md (4 Vercel env vars:
  STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, REVENUECAT_STRIPE_PUBLIC_KEY,
  REVENUECAT_SECRET_KEY; Stripe webhook; RevenueCat Stripe app + product →
  entitlement). Until then every /api/billing/* route answers 503 and the
  Settings card is hidden.
- lib/billing: plans.ts (entitlement, 7-day trial, plans by lookup key),
  server.ts (Stripe REST without SDK, Supabase user from the Bearer token,
  customer per user by metadata app_user_id — looked up by email first
  because Stripe search lags ~1 min, RevenueCat receipts + subscriber
  status), stripeWire.ts (form encoding + webhook signature; tested).
- Routes: /api/billing/prices, checkout, sync, status, portal, stripe-webhook.
- components/finance/SubscriptionCard.tsx (Settings, #subscription): plan
  tiles with per-month price and "Save x%", trial button, status (trial /
  renews / cancelled until), Manage → portal; app-store subscriptions are
  managed in the store. "Test mode" tag while the key isn't live.
- App User ID = Supabase user id. iOS/Android: `Purchases.logIn(userId)`
  when they get RevenueCat (not in the apps yet).
- Checked against the sandbox: prices by lookup key, Checkout with trial +
  metadata + success-URL placeholder, portal session. A test customer
  checkout-test@example.com is left in the sandbox (harmless).
- 21 texts in 16 languages. Server error messages are English for now.
- SET UP AND WORKING (2026-11-10, sandbox): all 4 keys in Vercel (Production
  + Preview); Stripe restricted key "Personal Finance web" (5 permissions);
  webhook personal-finance-billing (we_1UaKmlQlQbxXjawr6GVZbuVz, 2 events);
  RevenueCat Stripe config "Personal Finance (Stripe)" (appc1194cf149), 3
  prices imported and attached to personal_finance_premium;
  REVENUECAT_STRIPE_PUBLIC_KEY = the Stripe app's SANDBOX key (swap for the
  public key when Stripe goes live). Bart's checkout on the web-app preview
  worked: sub_1UaLADQlQbxXjawrPJzMwv5Z, Yearly, trialing. Not on main yet.
- Going live later (needs KvK): repeat on the live Stripe account (RevenueCat
  app, restricted key, webhook, product + 3 prices with the same lookup
  keys), RevenueCat config → live account, replace the Vercel values. Bart
  asked about selling without KvK: told him selling subscriptions needs it
  (plus VAT); App Store / Stripe Managed Payments / Paddle handle VAT.

## Done 2026-11-10 — Read with AI: bank screenshots, payslips, mortgage documents (Premium)

- Bart's choice: AI with consent (not on-device OCR). Claude Opus 5.5 via
  @anthropic-ai/sdk, structured output (zod schemas in lib/ai/reader.ts),
  server-side fallback "default". Key: ANTHROPIC_API_KEY in Vercel
  (Production + Preview) — set 2026-11-10 (key personal-finance-web, Claude
  Console org "Bart's Individual Org", $5 credit, auto-reload off; the key
  EXPIRES 2026-12-10 — make a longer-lived one before going live).
- Route POST /api/ai/read {kind: bank|payslip|mortgage, files[], today,
  categories}: signed-in + Premium (RevenueCat) required; on next dev at
  localhost no account needed. Max 8 files; images shrunk in the browser to
  1800px JPEG, PDFs up to 3 MB (Vercel body limit 4.5 MB).
- components/finance/ReadWithAI.tsx: button on Expenses ("Read bank
  screenshots"), Income ("Read payslip"), Real estate ("Read mortgage
  document", when there is a home). First time: consent screen
  (profile.ai_consent_at, account copy only). Review before anything is
  booked: bank rows with tick, date, description, category select (history
  first via lib/finance/importMatch.ts, else the AI's pick among existing
  names; "Already booked?" = same amount/direction within a day, unticked);
  payslip → replaces/creates that month's salary (net + gross); mortgage →
  loan parts added next to existing ones. The file is never stored.
- Privacy page (/privacy/web-app): sections "Reading documents with AI" and
  "Payments" (Stripe, RevenueCat).
- Tested in the browser with a mocked AI answer (demo mode): consent, pick,
  review, add, duplicates, phone layout, payslip, mortgage. Real API on the
  preview (Bart signed in, Premium trial): a drawn bank list of 6 rows read
  correctly in 8 s (relative dates, in/out, categories).
- Cost per read roughly 2–5 cents (Opus 5.5, $4/$20 per MTok).
- Later: port to iOS/Android (same route), "replace existing parts" option
  for mortgages, multi-page PDF statements beyond 3 MB.

## Live 2026-11-13 (Bart: "Alles live")

web-app merged into main: web billing (Stripe TEST MODE — the Premium card
shows a "Test mode" tag until Stripe goes live after KvK), Read with AI
(bank / payslip / mortgage, Premium), the homepage AI section, device
screens mapped onto measured corners, phone layout fixes, the web-app
privacy page in 17 languages in the homepage look, translated server
errors. privacy@yourfinanceacademy.com forwards to Bart's mac.com via
Cloudflare Email Routing. Backup of main before this: branch
backup/main-before-live-nov13 (67be407).

## Done 2026-11-13 — country rules, Liquidity month panel, localized homepage (branch web-app, not live yet)

- **Country, not language.** New `profile.country` (ISO code, account copy
  only, no column), set in Settings › Country; "Automatic" guesses from the
  device's time zone, else the browser language's region
  (lib/finance/countries.ts). Insurance coverage check: health insurance is
  Required / Optional (public system) / Recommended per country, with the
  country's name in the reason. Rent vs buy (Dutch buying costs and
  mortgage tax) and a new home's rules default follow the country instead of
  the app language. Tests in lib/finance/tests/insurance.test.mjs.
- **Liquidity › Year:** click a month in "How your liquidity moved per
  month" → a panel glides open in the tile: month-end liquidity, change from
  the start, vs the month before, in / out / savings rate, top 5 categories,
  biggest expense. This month uses the expected figures (booked so far as a
  note); months ahead are the forecast. Esc or × closes; on phones it opens
  under the chart.
- **Homepage:** the AI mock's shop names per language (Albert Heijn/NS in
  Dutch, Tesco/Trainline in English, REWE/Deutsche Bahn…). The app
  screenshots (Month Wrapped wr-0..5, iPad stand st-*, laptop setup ob-*)
  exist per language in public/home/img/<lang>/ and i18n.js picks the set
  for the page language. Regenerate with the puppeteer script (demo data,
  `pf-lang` per language, onboarding via the preview's "Test: fill" draft).

## Done 2026-11-13 — AI read limit (branch web-app, not live yet)

- At most **2 AI reads per account per 24 hours** (one read = up to 8
  screenshots or one PDF). Enforced on the server: /api/ai/read claims a read
  via `claim_ai_read()` before calling Claude and gives it back on failure
  (`refund_ai_read()`); GET /api/ai/read returns what's left
  (lib/ai/quota.ts). The sheet shows "n of 2 reads left today" and the tip to
  read once a week; the setup step shows the tip too.
- Migration `supabase/migrations/0014_ai_reads.sql` APPLIED on Supabase
  2026-11-13 (SQL editor; checked: ai_reads_status answers). Without it the
  route would fail open. Only timestamps are stored, never
  document contents. Tests in supabase/tests/schema.test.mjs.
- Adding the reviewed rows now goes in one batch (addTransactions) with a
  spinner — 39 rows used to redraw the page 39 times and froze it.
- Fix: signed-in "account copy" (vault) users now send their login with the
  read request (before, only the old table mode did).

## App port 2026-11-13 (Bart: "start preparing the other versions of the app")

iOS + Mac (one codebase, Catalyst) on iOS repo branch `ios-port-nov13`
(from `ios-port-nov04`; backup zip `Personal Finance_backup_pre_port_20261113.zip`).
Android (`~/Developer/personal-finance-android`, main) is further behind: its
last port is 27 Oct.

Gap list, in launch order (✓ = done on iOS):
1. ✓ Account copy without a passphrase (kdf "none", the web default since
   5 Nov): VaultCrypto.plain/open(passphrase: nil), sync without asking when
   the copy is plain; Settings › Account + Extra protection (add / remove a
   passphrase, like PassphraseSection). Test plainCopiesOpenWithoutAPassphrase.
   Guard: a collection the app starts keeping (VaultSnapshot.kept) never
   counts as "deleted here" on its first sync (test newlyKeptCollectionDeletesNothing).
2. ✓ Loans: model Loan, Loans.swift (= loans.ts, same tests), balance sheet
   ("From Loans"), Loans tab, book the payment as a fixed cost (stops when
   paid off), synced in the vault ("loans").
3. ✓ Key figures: Metrics.swift (= metrics.ts, same tests), Key figures tab,
   dashboard strip, Settings › Buffer goal (runway_goal synced once set).
   Checked in the simulator (nl). Seen on the phone dashboard (old issues):
   "Dit jaar" amount wraps on the Liquidity card, points pill truncated.
4. ✓ Investments (2026-11-14): InvestmentSearch.swift (= /api/search, Yahoo
   search straight from the app, only the typed text goes out; test
   InvestmentSearchTests), AddHoldingView (search or popular → live price +
   chart, shares or amount, paid total or per share, bought on; live worth
   now / result / share of portfolio; by hand without a price),
   HoldingTradeView (buy more / sell / edit / delete with before → after,
   result on a sale, sell all removes it) from the detail sheet and the
   long-press menu. The setup's investments step uses the same search
   (InvestmentFinder) and values linked ones at the live price. Old
   AddEditHoldingView removed. Amounts saved as exact decimals (OB.dec).
   Debug: -addHolding, -searchFor x, -pick SYMBOL, -trade buy|sell|edit.
5. ✓ Onboarding (2026-11-14): Views/Onboarding/ — quick start / complete
   setup with all 17 screens (home with mortgage details, bills split per
   supplier with how often + day + "same bill", subscriptions, insurance,
   loans, budgets, goal + buffer, history, check-in rhythm, passphrase when
   signed in), journey bar, trail, live month preview (side panel on
   iPad/Mac, three numbers on a phone), finale tour (15 story cards),
   SetupCelebration, Finish your setup card on the dashboard. Opens by itself
   for empty books (Onboarding.isFresh); a preview (saves nothing) otherwise.
   profile.onboarding synced; badges setup-quick / setup-complete. Tests
   OnboardingTests (5). Debug: -onboarding, -onboardingTest (= web "Test:
   fill"), -onboardingStep <step>, -onboardingReveal.
   Differences from the web, still to do: the statement step points to on-device
   Finance AI instead of reading here; mortgage papers aren't read with AI
   (comes with 8); no weekday picker for the check-in (iOS has no
   checkin_days yet). Also fixed: translations of keys with "%" but no
   arguments showed "%%" (e.g. "Rente (%%)") in all 16 languages.
6. ✓ (2026-11-14) Year close + Year Wrapped: Services/YearClose.swift
   (= yearWrapped.ts with the same tests, YearCloseTests; + yearCloseModel:
   year as of its last second, balance sheet per month-end, tax lines,
   mortgage interest, fixed costs vs the year before, renewals, opening
   balances), YearWrappedView (6 cards), YearCloseView (6 steps; other years
   show Year Wrapped only); profile.year_closes synced; Progress gets the
   "Close {year}" banner + "{year} so far" / "Year Wrapped {year}" chips,
   the dashboard strip a Close {year} button. Check-in: latest five expenses
   / incomes (new since the last check-in stand out), other balances
   corrected inside the card. Liquidity: month panel (Year) and day panel
   with the live breakdown (Month) under the waterfall. Asset mix (Liquidity
   and Balance): the mix at today / the month pointed at always shown under
   the chart; fixed the Share axis showing "10000%". Debug: -openYear Y,
   -closeYearPreview, -yearStep n, -wrappedCard n, -liqYear, -liqPick n,
   -scrollTo waterfall|mix|checkin, -checkinCards n.
7. ✓ (2026-11-14) Country rules: Services/Countries.swift (= countries.ts:
   health rule per country, guess from the time zone else the region, names,
   codes); Settings › Country (Automatic (…) or a country), synced as
   profile.country only once chosen. Insurance health item required /
   optional / recommended per country with its name; rent vs buy, new homes
   and the setup follow the country instead of the language; WOZ only on
   Dutch homes, NHG only on parts of a Dutch home. Tests CountryRulesTests.
   Demo data per language: waits for item 9 (iOS has no public demo yet —
   DummyData is debug only).
8. Premium via RevenueCat (App User ID = Supabase user id; entitlement
   personal_finance_premium) instead of StoreKit-only; Read with AI through
   /api/ai/read with the user's token (2 a day).
9. ✓ (2026-11-14) Sign-in first + demo, CloudKit off. App opens on
   Views/SignIn/SignInView.swift (= web SignIn: password, 8-digit code,
   Create account with invite code via /auth/v1/signup + verify type signup,
   Forgot password via /auth/v1/recover + verify recovery + PUT /auth/v1/user).
   A device with its own books (pre-account users) keeps them: an account
   without a copy takes them over (merge), one with a copy asks replace /
   merge (with the passphrase when protected). Demo: AppGate builds an
   in-memory store with DummyData.demo (names local per language = web
   demo LOCAL table), no paywall, never synced (Settings › Account says
   "Demo data — nothing is saved" + Leave demo); the expected income it
   borrows is backed up and restored (also at the next launch). Demo timer =
   web demoTimer.ts 1:1 (Services/DemoTimer.swift, 10 min, reset after 30
   days, start in UserDefaults + Keychain, earliest wins; DemoTimerTests)
   silent (no countdown, as on the web), only the end screen after 10 minutes
   (Views/SignIn/DemoTimerView.swift).
   ModelConfiguration cloudKitDatabase .none on the same store (books stay),
   iCloud entitlement removed. Debug: -skipSignIn (sticky) / -signIn,
   -demo, -demoReset, -demoMinutesAgo n.
   Web (same day, web-app): demo time limit lib/finance/demoTimer.ts +
   components/finance/DemoTimer.tsx.
Android (repo ~/Developer/personal-finance-android, main, clean at 6828d10 —
vault sync with a passphrase only). Order, same as iOS (follow the iOS
commits on ios-port-nov13 as the reference, 1:1): (1) plain account copy
(kdf "none") + Extra protection, kept-collections guard; (2) Loans;
(3) Key figures; (4) onboarding + celebration + Finish card; (5) investment
search, add / buy / sell; (6) year close + Year Wrapped, check-in latest
five, Liquidity panels, mix panel; (7) country rules; (8) sign-in first +
silent 10-minute demo timer (lib/finance/demoTimer.ts); then Premium.
Also: everything of 28 Oct – 4 Nov (see the Apple Note
"Personal Finance — nog naar iOS & Android").
Android progress 2026-11-14 (main, at 55a20d9, pushed): done (1) plain copy +
Extra protection + Doc keeps website-only fields (profileExtra, row merge);
(2) Loans + recurring fixed costs (= recurring.ts, same ids); (3) Key figures
(= metrics.ts) + dashboard strip + Buffer goal; (4) onboarding (simplified:
no per-supplier bill splits, simple mortgage, statement step hints only) +
celebration + Finish card; (5) investment search / buy / sell; (6) year close
(domain/YearClose.kt = yearWrapped.ts + yearCloseModel.ts, same tests;
feature/yearclose: six steps + Year Wrapped story cards; Progress banner +
"Year Wrapped {year}" chips; debug --ei year 2026); (7) country rules
(domain/Countries.kt); (8) sign-in first: feature/welcome/WelcomeScreen
(password, 8-digit code, Create account with optional invite via
/auth/v1/signup + verify signup), demo = DemoData in the store with a silent
10-minute clock (domain/DemoClock.kt = demoTimer.ts, same tests; data/AppMode),
end screen leaves the demo and clears its books; Settings shows a demo card
instead of Account. New installs start empty; installs from before keep their
books. Still open on Android: check-in latest five, Liquidity month/day
panels, asset mix panel, Forgot password, then Premium.

## 2026-11-14 — Selling without KvK: Stripe Managed Payments (web-app)
- Bart's choice: pay the 3.5% Managed Payments fee, no KvK yet. Stripe (as
  Link) is the merchant of record: VAT in 80+ countries, fraud, disputes,
  receipts. NL accounts are eligible (Stripe reviews eligibility).
- Code: checkout sends managed_payments[enabled]=true (app/api/billing/checkout).
  Sandbox product tax code → txcd_10103000 (SaaS personal use); prices stay
  tax-inclusive. Sandbox accepted a Managed Payments session (liability stripe).
- Customers see "Sold through Link", statement LINK.COM*, can manage the
  subscription at link.com as well as our portal. Payment methods: cards,
  Apple Pay, Google Pay, Link (no iDEAL for subscriptions).
- BLOCKER found 14 Nov: Stripe NL activation offers only "bedrijf" /
  non-profit (no individual) and the KVK number is required. So Managed
  Payments takes VAT off Bart's hands but does NOT remove the need for a KvK.
- Go live (Bart): activate the live Stripe account (eenmanszaak + KvK), enable
  Managed Payments (Settings › Managed payments), support email in business
  details; then live product/prices/webhook/restricted key, RevenueCat Stripe
  app on live, Vercel env swap, NEXT_PUBLIC_PF_SIGNUPS=open, merge to main.

## 2026-11-14 — Scroll indicator, updates page, demo without time limit (web-app)
- Demo: no time limit any more (Bart meant the limit, not the demo): DemoTimer
  removed from app/app/layout.tsx, sign-in always shows "Look around with demo
  data first". lib/finance/demoTimer.ts stays (iOS/Android still use theirs).
- Homepage scroll indicator: rail on the right (dot per section, fills with
  progress, name on hover/while scrolling, click scrolls), "Scroll" hint on the
  first screen, thin bar under the top bar on phones (≤900px).
- /updates (public/updates/index.html, rewrite in next.config.ts): changelog
  per date, tags Nieuw/Verbeterd, dates via Intl with a capital month, texts via
  /home/i18n.js (/*updates*/ block in K and every language). Linked in the
  homepage nav and footer. ADD AN ENTRY AT EVERY LIVE PUSH THAT CHANGES WHAT THE APP DOES (Dutch in the page,
  translations appended to the /*updates*/ blocks). Bart, 18 Nov: NO entry for
  small cosmetic fixes (e.g. a hidden scrollbar, a scroll hint) — only changes
  users notice in what the app does; do not ask.
- Sidebar: the animation/background switches are gone (Settings has them).

## 2026-11-17 — Windows: privacy policy, card statements, Stripe activation started (web-app, not live)

- Translations: the app (lib/i18n, 1864/1864) and the homepage + /updates
  (public/home/i18n.js, 194 texts) are complete in all 16 languages; added
  "Privacy" (footer link) to the homepage translations.
- /privacy rewritten for the whole service (website + apps, one account):
  what's stored, encryption with/without passphrase, processors (Supabase EU,
  Vercel, Resend, Cloudflare), live prices, Read with AI (Anthropic), payments
  (Stripe, RevenueCat, App Store / Google Play), retention, rights (AP),
  children (16). In the live site's look (Geist, dark canvas, homepage top
  bar + footer). English only for now. DRAFT — Bart to review (responsible
  person's name, backups sentence).
- Read with AI also reads CREDIT CARD statements: reader returns
  statement bank|credit_card; on a card statement purchases are spending,
  refunds income, paying off the card a transfer (unticked). Review shows
  "Booked on" (accounts); a card statement defaults to the first credit
  account. Button "Read bank or card statements". 16 languages. Tested in
  Chrome with a mocked AI answer; not yet with a real statement.
- Local: npm install (the AI SDK was missing), `next typegen` after
  clearing .next.
- STRIPE GO-LIVE, in progress: live account "Your Finance Academy"
  (acct_1UaCvfQiEN3unuhx). Bart filled the activation (business details
  with KvK, products: Software + description, statement descriptor
  YOURFINANCEACADEMY.COM / short YFA, bank). LEFT: identity verification
  with the passport (Bart, at home). Then, in order: (2) Managed payments
  on + support email; (3) add the live account to Claude's Stripe access
  (manage_stripe_accounts link); (4) Claude creates the live product, the 3
  prices (same lookup keys pf_premium_monthly / _yearly / _2year, €14.99 /
  €119.99 / €199.99, tax code txcd_10103000) and the customer portal; (5)
  Bart makes the live restricted key + webhook (secret); (6) RevenueCat →
  live Stripe, attach prices to personal_finance_premium, public key;
  (7) Bart swaps the 4 Vercel values (+ NEXT_PUBLIC_PF_SIGNUPS=open?);
  (8) web-app → main with an /updates entry, a real test payment + refund.
  Before charging: terms of service (Claude can draft), privacy page live.
- Also: the ANTHROPIC_API_KEY (Read with AI) expires 2026-12-10 — replace
  before then.

## LIVE 2026-11-17 (later) — terms + privacy in 17 languages
- /terms and /privacy translated (language picker in the header, English on
  the server, then the visitor's language; texts via lib/i18n, 1950/1950).
- `main` = web-app at 958a34d (Bart's OK). Note: the Windows checkout's local
  `main` has an old Sep 8 commit (kept in backup/windows-main-sep08) — push
  with `git push origin web-app:main`, don't merge local main.
- Stripe: Bart is doing the passport check (printed copy) on the live
  account's "Verify your identity" step; the go-live checklist above follows.

## 2026-11-17 (evening) — Stripe LIVE account set up (acct_1UaCvfQiEN3unuhx)
- Identity check done; Payments + Payouts active, no open tasks.
- Copied from the sandbox: product prod_VbPuHHHnlFR3ag (tax code SaaS personal
  use), tax + billing settings, Managed Payments, RevenueCat app installed.
- NEW PRICES (Bart): €14.99/month (pf_premium_monthly), €99/year
  (pf_premium_yearly, price_1UcnOJQiEN3unuhxnnKrrN5b), €175/2 years
  (pf_premium_2year, price_1UcnPOQiEN3unuhxobN9fQ5O). Old €119.99/€199.99
  archived with keys renamed *_old119 / *_old199. Sandbox keeps the old prices.
- Customer portal (bpc_1UcnUlQiEN3unuhxkGV579dw): switch between the 3 prices,
  cheaper/shorter at period end, prorate, trials not ended by a switch;
  cancel at period end with reason.
- Public details: support email privacy@…, terms + privacy URLs.
- STILL TO DO (secrets → Bart): live restricted key + webhook (same 2 events as
  the sandbox) + RevenueCat Stripe config on live + public key, then swap the
  4 Vercel values; real test payment + refund.

## NEXT (start here on the Mac, 17 Nov evening) — prices per currency, then Vercel live
Bart chose FIXED PRICES PER CURRENCY (same lookup keys, Stripe currency_options
on each live price; Stripe picks the currency from the customer's location):

| | monthly | yearly | 2 years |
|---|---|---|---|
| EUR | €14.99 | €99 | €175 |
| USD | $14.99 | $99 | $179 |
| GBP | £12.99 | £89 | £159 |
(Bart may tweak the table / add CHF, CAD, AUD — ask first.)

1. Stripe live (acct_1UaCvfQiEN3unuhx, Bart's Chrome; Claude's Stripe MCP only
   reaches the sandbox): each of the 3 active prices → Edit → "Add a price by
   currency" → USD + GBP amounts above, tax inclusive.
   Check: does Adaptive Pricing (auto-convert other currencies) work together
   with Managed Payments? If yes, turn it on as the fallback for other countries.
   Check: US with tax-inclusive prices under Managed Payments (net per state).
2. Code (lib/billing/server.ts prices(), app/api/billing/prices/route.ts,
   components/finance/SubscriptionCard.tsx): fetch prices with
   expand[]=data.currency_options, pick the visitor's currency from the
   x-vercel-ip-country header (US→usd, GB→gbp, else eur; maybe ?currency= for
   testing), show amounts + "Save x%" in that currency (no longer cache the
   route publicly per country without Vary). Checkout needs no change (Stripe
   chooses the currency); a customer stays in one currency.
3. Vercel live (Bart enters secrets): live restricted key "Personal Finance web"
   (same 5 permissions as the sandbox one), live webhook to
   /api/billing/stripe-webhook (same 2 events) → secret; RevenueCat: Stripe
   config on the live account, attach the live prices (incl. new ones) to
   personal_finance_premium, public key; swap STRIPE_SECRET_KEY,
   STRIPE_WEBHOOK_SECRET, REVENUECAT_STRIPE_PUBLIC_KEY (+ check
   REVENUECAT_SECRET_KEY) in Vercel Production; NEXT_PUBLIC_PF_SIGNUPS=open?
   Redeploy, then a real test payment + refund. /updates entry for the launch.
   See docs/billing-setup.md for the sandbox steps (same shape).
4. Also: App Store / Google Play prices to match the table later;
   ANTHROPIC_API_KEY expires 2026-12-10.

## 2026-11-17 (Mac) — prices per currency done (web-app, not live)
- Claude's Stripe access now includes the LIVE account (read + write).
- Live prices got currency_options (tax inclusive): monthly $14.99 / £12.99,
  yearly $99 / £89, 2 years $179 / £159 (EUR unchanged €14.99 / €99 / €175).
  Sandbox prices got the same USD/GBP amounts (its EUR stays €119.99/€199.99).
- Code: currencyFor() in lib/billing/plans.ts (US→usd, GB/GG/JE/IM→gbp, else
  eur; ?currency= overrides; test), prices(currency) expands
  data.currency_options, /api/billing/prices answers per visitor (private
  cache, Vary x-vercel-ip-country). The homepage asks ?currency=eur (its
  example savings are in euros). Checkout unchanged: Managed Payments picks
  the currency; other countries get Adaptive Pricing (always on with MP).
- Checked on the web-app preview: usd / gbp / eur come back right.
- NEXT: step 3 of the hand-over (Vercel live: Bart's secrets), then live.

## LIVE 2026-11-17 (evening, Mac) — payments live, sign-ups open
- Stripe live: restricted key "Personal Finance web" (Customers W, Checkout
  Sessions W, Customer portal W, Prices R, Subscriptions R) → Vercel
  STRIPE_SECRET_KEY (Production). Live webhook "personal-finance-web"
  (we_1UcrXYQiEN3unuhx41iXa9GS → https://www.yourfinanceacademy.com/api/billing/stripe-webhook,
  customer.subscription.created/updated, API 2026-10-28) → STRIPE_WEBHOOK_SECRET.
- RevenueCat: live Stripe account linked (app installed on the live account);
  NEW web config "Personal Finance (Stripe live)" (appddf80fbc82), the 3 live
  prices imported and attached to personal_finance_premium; its public key →
  REVENUECAT_STRIPE_PUBLIC_KEY (Production). The sandbox config
  (appc1194cf149) stays for Preview. REVENUECAT_SECRET_KEY unchanged.
- Preview env keeps the sandbox values (test mode on the web-app preview).
- NEXT_PUBLIC_PF_SIGNUPS=open (Production) and the Supabase "Before User
  Created" hook (hook_check_invite) DISABLED (not deleted) — anyone can sign up.
- main = web-app at 48e7fa4; /api/billing/prices answers test:false with the
  live EUR/USD/GBP prices. /updates entry for 17 Nov.
- TESTED LIVE end to end (Bart's own card, 17 Nov): monthly trial →
  sub_1UcrutQiEN3unuhxWanLZDGk trialing (Managed Payments, app_user_id set) →
  RevenueCat entitlement 'Active trial' → Settings 'Free until 24 Nov' →
  cancelled in the customer portal (cancel_at = trial end, nothing charged).
- Advice still open: Vercel Pro + Supabase Pro now that it's commercial.

## LIVE 2026-11-17 (late) — analytics, gift Premium, @me.com removed
- Vercel Web Analytics enabled (Hobby: 50k events/month, 30 days, no custom
  events). Tracker: components/SiteAnalytics.tsx in the root layout (skips the
  homepage's device frames via beforeSend), a script tag on public/home and
  public/updates. Privacy policy mentions it (17 languages). Checked live: one
  view per homepage visit.
- Bart's @mac.com account (187d1f48-…) has LIFETIME Premium granted in
  RevenueCat; Settings shows "Premium for life — a gift" for store
  "promotional".
- The @me.com test user (7a621ccc-…) deleted in Supabase (tables cascade);
  its Stripe customer + cancelled trial stay as records.

## 2026-11-17 (night) — your data, delete account, FAQ (web-app, NOT live)
- Settings › Your data (components/finance/YourDataSection.tsx): "Download
  everything (JSON)" (the whole books) and "Transactions as CSV". Checked in
  the demo. Delete account (signed-in only): type your email, then
  /api/account/delete checks no running paid subscription (Stripe → cancel in
  the portal first; app stores likewise; a gifted "promotional" Premium is
  fine) and deletes the RevenueCat customer; the browser then calls the
  database function delete_my_account() and signs out.
- Migration 0015 RUN in Supabase on 18 Nov (delete_my_account: security
  definer, authenticated yes, anon no). LIVE 18 Nov with an /updates entry.
  Delete flow not yet tried with a real account.
- Homepage FAQ (7 questions, <details>, 17 languages, rail dot "Vragen").
- Dev note: if `next dev` shows "Can't resolve …/font/google/font", move
  .next.nosync aside (a failed font fetch got cached); run dev with network.

## LIVE 2026-11-18 — PDF reports, Premium (with an /updates entry)
- /app/report: monthly report (one A4) and annual report (two A4 pages, the
  second "For your tax return": own/owe, equity on 31 Dec, accounts, fixed
  costs per category vs last year, disclaimer). ?month=YYYY-MM|prev,
  ?year=YYYY, ?embed=1 (sheet only, for the homepage). Download PDF =
  window.print() with A4 print CSS (vector, every script, data stays local).
- Premium only (components/finance/usePremium.ts; the demo counts as Premium);
  non-Premium sees the sheets blurred with a gate to Settings › Subscription.
- Data: lib/finance/monthReport.ts; sheets: components/finance/ReportSheets.tsx
  (.rp-* in finance.css). Entry points: Settings › Reports card, "PDF" chip on
  Expenses for the viewed month.
- Homepage section "Je maand op papier." (#rapport, rail dot): the live
  report with demo data in a tilted paper sheet, iframe loads near view.
- All texts in 17 languages. Check: headless Chrome --print-to-pdf of
  /app/report?month=prev&demo=1&lang=nl → 1 page; ?year=2026 → 2 pages.
- To port to the apps later.

## WHERE WE LEFT OFF — 2026-11-18 morning (Mac → work laptop)
- Pushed to main (dea172a) = PDF reports + homepage "Je maand op papier." +
  /updates entry for 18 Nov. web-app is at the same point (+ this note).
- CHECKED live on 18 Nov: homepage #rapport shows the report sheet,
  /updates has the two new lines, /app/report?year=2026&demo=1 = 2 pages
  with a working Download PDF button.
- Not yet tried with a real (non-demo) Premium account: the Download PDF
  button (browser print dialog → Save as PDF) and the gate for a free account.
- Local working branch on the Mac is `web-app-demo` (push with
  `git push origin HEAD:web-app`). On the work laptop: `git fetch` and work
  on `web-app`.
- Open items (also in the Apple Note "Personal Finance: naar live + reclame"):
  Bart replaces his Claude key (local before 20 Nov, Vercel
  ANTHROPIC_API_KEY before 10 Dec); 2FA everywhere; Supabase Pro at the first
  paying customer; Vercel Pro when advertising; accountant on VAT/KOR;
  review the privacy text; try delete-account with a real account;
  support@ address; Sentry; real credit-card statement test.
- Later: port the reports (and everything since 13 Nov) to the iOS/Android
  apps, only when Bart says the web is done.

## 2026-11-18 (Windows work laptop) — report fix, marketing start

- LIVE (main = 17b1b07): annual report — this month on the live model ("tot nu
  toe", as on the tiles), months ahead grey as the forecast ("verwacht");
  booked months unchanged. The KPI totals / best month on top still count
  booked only (Bart may want them live too). /updates line for 18 Nov.
- Settings › the Reports card is called "Overzichten" in Dutch (Bart
  couldn't find "Rapporten").
- A family member of Bart's got Premium for life (RevenueCat promotional,
  granted 18 Nov) to test. Sign-ups are open, so testers just make an
  account; Premium gifts go via RevenueCat › customer › Grant.
- MARKETING:
  - Plan as a Claude doc "Marketingplan Personal Finance"
    (https://claude.ai/artifact/RieFcqsGTzG4M3gZbMyAM1): positioning,
    7 channels, 4 phases (iOS launch is the big moment, NL first), measuring,
    open questions. Urgent: Year Wrapped share card before 1 Jan; record the
    source (creator code / ?ref) per account.
  - Videos: NEW PRIVATE repo github.com/BartBeekwilder/pf-marketing (Remotion),
    clone it next to this repo — its README has the status and next steps.
    Five short videos (9–16 s) + a long one (43 s), with own sound effects.
    Next there: Bart's verdict on the sound, English versions, App Store
    badge at launch.
- App Store subscriptions (told Bart): iOS needs Apple in-app purchase via
  RevenueCat (same Supabase user id, so Premium works everywhere); month +
  year only (Apple has no 2-year auto-renew, stays web only); join the Small
  Business Program (15%); Bart signs the Paid Apps agreement + bank/tax in
  App Store Connect. Not built yet (iOS gap list item 8).

## 2026-11-18 (later, Windows) — iOS decisions, app icon, Apple sign-in, revenue model

- iOS DECISIONS (Bart):
  1. The app keeps a paywall: a 7-day free trial straight away, then paying
     (unlike the website's free + Premium). But through RevenueCat with
     `Purchases.logIn(supabase user id)`, entitlement personal_finance_premium,
     so Premium from the website, a gift (promotional) or another device opens
     the app too. Today the app uses plain StoreKit with one monthly product
     (SubscriptionManager.swift, `com.misura.perfin.pro.monthly`) — replace.
     Products: month + year (Apple has no 2-year auto-renew), prices as on the
     web (€14.99 / €99, $ and £), 7-day intro offer; "Restore purchases",
     "Manage subscription". Demo stays reachable before the paywall.
  2. The app gets EVERYTHING the website has since 13 Nov: PDF reports,
     Settings › Your data (download JSON/CSV) + DELETE ACCOUNT (Apple
     requires in-app account deletion — guideline 5.1.1(v)), Read with AI via
     /api/ai/read with the user's token (2 a day, credit card statements
     too), terms/privacy links, annual report with the live month.
  3. App icon: four designs in pf-marketing/icon (variants.png) — Bart picks.
  4. Bart (App Store Connect): Paid Apps agreement, bank + tax, Small
     Business Program (15%), subscriptions, In-App Purchase key + App Store
     Connect API key for RevenueCat.
  5. App Store page (texts in 17 languages, screenshots, privacy label,
     review notes + a test account with Premium, TestFlight): later.
  Check before the first submission: the bundle id `com.misura.perfin` can't
  change afterwards.
- SIGN IN WITH APPLE on the website (Bart wants it, "professioneel"): the
  code is there behind NEXT_PUBLIC_PF_APPLE=on. Needed: Apple Developer →
  Services ID for the web + domain verification + Sign in with Apple key;
  Supabase › Auth › Apple provider (client id + secret JWT — EXPIRES EVERY
  6 MONTHS, put a reminder); register the email domain (noreply@…) with
  Apple's private relay so mail reaches "Hide my email" users; Vercel
  switch on; test live. The same key serves the iOS app. Do it together
  with the App Store Connect work (Bart signs in, Claude guides in the
  browser). Note: a "Hide my email" sign-in becomes a separate account from
  an earlier email sign-up (same address = linked by Supabase).
- Revenue model shown to Bart as an interactive chart in chat (paying
  customers over 36 months, kept per month after VAT, Apple 15% / Stripe ~5%
  + €0.25, RevenueCat 1% over €2.3k, AI €0.25/customer, €60/month fixed;
  before income tax). Lesson: churn is the biggest lever.
- Marketing (see above + pf-marketing README): Bart wants the plan
  worldwide — waves NL → English (Product Hunt, App Store US/UK) → DE/FR/ES
  → the rest of the 17 languages; a "Wereldwijd" chapter for the doc was
  offered, not written yet.

## iOS — branch `ios-port-nov18` (started 18 Nov on Windows; NOT YET BUILT)
Written on the Windows laptop, so nothing on this branch has been compiled.
On the Mac: check out `ios-port-nov18`, build for iPhone + Mac Catalyst, fix
what the compiler finds, run the tests, then look at it in the simulator.
- App icon: Neon D2 (light / dark / tinted, 1024 px) in AppIcon.appiconset;
  source in pf-marketing (src/Icon.tsx → icon/final).
- Settings › Your data (Views/Settings/YourDataSection.swift): JSON / CSV
  via `.fileExporter`, Delete account (VaultCloud.deleteAccount(): POST
  website /api/account/delete with the token, then rpc delete_my_account,
  sign out, clear the books). Legal section (Terms, Privacy links).
  VaultCloud.website = https://www.yourfinanceacademy.com.
- Translations: `node tools/web-i18n.mjs "Key" …` copies the website's 16
  translations into Localizable.xcstrings (web {name} ↔ app %@);
  `tools/add-i18n.mjs` for app-only keys; `--missing` lists gaps (65 old
  keys, mostly numbers/symbols).
- NEXT on this branch: RevenueCat paywall (7-day trial, then pay; add the
  RevenueCat SPM package in Xcode on the Mac — not by hand), Read with AI
  via /api/ai/read, PDF reports, annual report live month.

## TO DO — website (Bart's list; keep it current)
- [ ] Sign in with Apple on the website (Bart, 18 Nov). Steps: see "SIGN IN
      WITH APPLE" under 2026-11-18 above (Services ID + domain, key, Supabase
      Apple provider — secret expires every 6 months, email relay for
      noreply@, Vercel NEXT_PUBLIC_PF_APPLE=on, test live, /updates entry).
      Do it together with the App Store Connect work (same key for iOS).

### iOS ios-port-nov18 — Premium (18 Nov, Windows, NOT YET BUILT)
- Paywall = 7 days free, then pay (yearly preselected €99 · monthly €14.99).
  Products `com.misura.perfin.pro.monthly` / `com.misura.perfin.pro.yearly`,
  both with a 1-week free intro offer, in one subscription group.
- Premium is active from: the App Store (StoreKit) · the account via the
  website's /api/billing/status (web, gift, other stores; cached offline) ·
  RevenueCat SDK when the package is there. Settings › Premium shows the
  source + Manage subscription.
- ON THE MAC, in order:
  1. Build `ios-port-nov18`, fix compile errors (Swift 6 / MainActor:
     SubscriptionManager is now @MainActor), run tests, look at the paywall
     in the simulator with Subscriptions.storekit (Run from Xcode).
  2. Xcode › Add Package: https://github.com/RevenueCat/purchases-ios-spm
     (product RevenueCat) to the app target.
  3. RevenueCat › project "Personal Finance" › add an App Store app (bundle
     com.misura.perfin) with the In-App Purchase key from App Store Connect;
     copy its public key into `Personal Finance/RevenueCat.json`
     {"appleKey": "appl_…"} (git-ignored); import the two products and attach
     them to entitlement personal_finance_premium.
  4. Bart in App Store Connect: Paid Apps agreement + bank/tax, Small
     Business Program, the subscription group with the two products and
     prices (EUR/USD/GBP like the web), 7-day free intro offer, review
     screenshot of the paywall.
  5. Sandbox test: new trial, restore, a web-Premium account opens without
     paying, a gift account too, and the website shows an App Store trial.

## LIVE 2026-11-18 (evening, Windows) — homepage phone polish
- `main` = 2f333c7 (Bart's OK; no /updates entry, his rule above). The app
  inside the homepage's device frames has no scrollbars (FinanceProvider sets
  html[data-framed], CSS in finance.css); the big phone shows a glass scroll
  hint (#phoneNudge) that leaves once the visitor scrolls or taps the app.
  The "blue strip" Bart saw was the Windows scrollbar narrowing the app;
  the teal/purple rims are the photo's own neon edge light (left as is).

### iOS ios-port-nov18 — Read with AI (18 Nov, Windows, NOT YET BUILT)
- Services/AIReader.swift: POST/GET website api/ai/read with the account's
  token (same route, same 2-a-day limit); images → 1800 px JPEG, PDF ≤ 3 MB;
  ImportMatch = lib/finance/importMatch.ts 1:1 (history category first,
  already booked / own transfer unticked).
- Views/FinanceAI/ReadWithAISheet.swift: consent (once per device,
  UserDefaults ai.consent), Photos (up to 8) or Files (PDF), reading bar,
  review — bank rows (tick, date, description, category, "Booked on"; a
  credit card statement defaults to the card), payslip (month, gross, net →
  IncomeManager.confirm), mortgage parts (added to the home). Buttons
  (sparkles) top-left on Expenses and Income, in Real estate's toolbar when
  there is a home; only signed in, not in the demo.
- 65 texts in 16 languages (website translations via tools/web-i18n.mjs).
- On the Mac: build; check the ternary Text(...) keys localise; try a
  screenshot on a signed-in account. The website only lets Premium accounts
  read: an App Store subscriber counts once RevenueCat is set up (step 2–3
  of the Premium list above); a web/gift Premium works already.
- Windows note: Python's text mode writes CRLF — use node or open(...,
  newline="") when editing the iOS files from Windows.

### iOS ios-port-nov18 — PDF reports (18 Nov, Windows, NOT YET BUILT)
- Services/MonthReport.swift (= lib/finance/monthReport.ts; equity per month
  from YearClose.data) + ReportMonth.year (this month live via
  FinanceFigures.monthToDate, months ahead from figures.forecast).
- Views/Reports/ReportView.swift: A4 pages in SwiftUI (MonthSheet, YearSheet,
  TaxSheet; light paper, gradient top), picker for any month/year, "Download
  PDF" = ShareLink of a vector PDF (ImageRenderer into a CGContext PDF in the
  temp folder). Settings › Reports (last month, this year). No @Query inside
  the pages (the renderer has no model container).
- 56 texts from the website (16 languages).
- On the Mac: build, open Settings › Reports, check page layout (595×842 pt)
  and the shared PDF; the compact axis label uses
  .currency(...).notation(.compactName) (iOS 16+). Not yet: a "PDF" button
  on Expenses: DONE (toolbar, this month or in Year view this year; iOS Expenses has no month picker yet).

## 2026-11-18 (evening, Windows) — accounts to pay with (web-app 220d68b, NOT live)
- Balance sheet: the unfolded Accounts end in a grey "+ Add account" →
  small form (current / savings / credit card / cash, name, balance today) →
  saveAccount. Accounts always unfold when editable, even with none.
- Quick Add expense: dashed "+ Credit card" / "+ Cash" chips when there's no
  such account yet — one tap makes it (balance 0) and picks it.
- calc balanceSheet: only EMPTY SAVINGS accounts are hidden now; empty
  current accounts, cards and cash stay (else a new one vanished).
- saveAccount now returns the id. 3 texts in 16 languages ("Savings account"
  etc. in i18n EXTRA). Checked in the browser (demo).
- iOS (ios-port-nov18 3464b72, not built): the same two chips in the
  transaction form; the "Paid with" section labels now localise.
- Note for users who kept cash as a balance post: after adding a Cash
  account, remove the post or it counts twice.

## WHERE WE LEFT OFF — 2026-11-18 evening (work laptop → Mac)
- Website: `main` = `web-app` (live, nothing pending). Last live: accounts
  to pay with (+ Add account on the balance sheet, + Credit card / + Cash in
  Quick Add) and the homepage phone polish.
- iOS branch `ios-port-nov18` (pushed) has a lot of UNBUILT code from
  Windows — on the Mac, first: `git fetch && git checkout ios-port-nov18`,
  build iPhone + Mac Catalyst, fix compile errors, run tests, then check in
  the simulator, in this order:
  1. App icon D2, Settings › Your data (export, delete account), Legal.
  2. Premium paywall (7 days free → yearly/monthly) + Settings › Premium;
     then RevenueCat SPM + RevenueCat.json + App Store Connect (see
     "iOS ios-port-nov18 — Premium").
  3. Read with AI (Expenses / Income / Real estate).
  4. PDF reports (Settings › Reports, report button on Expenses).
  5. "+ Credit card" / "+ Cash" in the transaction form.
  6. Balance sheet "+ Add account" next to "+ Add asset" (AddAccountSheet in
     Views/Balance/BalanceSheetView.swift: kind, name, balance today) — ada7cb6.
- Next on iOS after that (not started): the month picker on Expenses /
  Income (web MonthPicker; the report button should follow the picked month).

## 2026-11-18 (evening, Mac) — ios-port-nov18 BUILT (c7e7fcc, pushed)
- Builds for iPhone (simulator iOS 26.2 — the app targets iOS 26.2, so use
  the "iPhone 17 Pro" 26.2 simulator) and Mac Catalyst. Only fix needed:
  ReportView's equity line (type checker timeout). 161 warnings, all old
  Swift-6-mode / Text + style, none new.
- Tests: 76/76 (figuresAreFast is a timing test: 36 ms > 30 ms when all run
  in parallel, passes alone).
- CHECKED in the simulator (demo): app starts, new icon on the sign-in card
  and in Settings, Settings › Overzichten (Maandoverzicht · Oktober 2026,
  Jaaroverzicht · 2026), report button top-left on Expenses (Read with AI
  hidden in the demo, as meant). PDFs (month 1 page, year 2 pages) render
  well in Dutch; fixed: KPI/highlight cards now equal height.
  Debug: launch with `-demo -report 2026` or `-report 2026-10`; the PDF lands
  in the app's tmp folder (`xcrun simctl get_app_container … data`/tmp).
- NOT YET CHECKED (the simulator wouldn't take scroll gestures): Settings ›
  Je gegevens / Premium / Juridisch, Quick Add "+ Creditcard / + Contant",
  balance sheet "+ Rekening toevoegen", the paywall (needs a signed-in
  account; StoreKit file in Xcode), Read with AI (signed in). Easiest in
  Xcode on the Mac: Run, then scroll by hand.
- Seen in passing (old, not from this branch): dashboard "Dit jaar
  +€ …" (a five-figure amount) wraps over four lines; the points pill shows "1.5…"; the
  sign-in card still says "demo (10 minuten)" while the website dropped the
  time limit.
- Next on iOS: the rest of the check above, then RevenueCat SPM +
  RevenueCat.json + App Store Connect (see "iOS ios-port-nov18 — Premium").

## 2026-11-18 (evening, Mac) — iOS RevenueCat step done (ios-port-nov18 e1f9ff2)
- RevenueCat SPM package purchases-ios-spm 5.103.1 in the app target
  (added in project.pbxproj + Package.resolved); builds iPhone + Mac
  Catalyst; the app starts with the SDK configured.
- RevenueCat › Personal Finance › Apps: "Personal Finance (App Store)"
  (app6de700e43a) already existed, bundle com.misura.perfin.Personal-Finance
  (= the app's real bundle id, NOT com.misura.perfin). Its public iOS key
  (appl_…) is in `Personal Finance/RevenueCat.json` on the Mac (git-ignored —
  on another computer copy it again from RevenueCat › Apps, copy button).
- Products created in RevenueCat for the App Store app and attached to
  entitlement personal_finance_premium: com.misura.perfin.pro.monthly and
  com.misura.perfin.pro.yearly (store status "could not check" until App
  Store Connect is linked).
- App Store Connect DONE (18 Nov evening, with Bart): new Apple Developer
  Program License Agreement + new Paid Apps agreement accepted (Bart); bank
  (ING) and tax forms were already active. App "The Personal Finance
  Dashboard" (Apple id 6832963643, bundle com.misura.perfin.Personal-Finance).
  Subscription group "Personal Finance Premium" (22593326):
  1. Premium yearly — com.misura.perfin.pro.yearly (6836482334): €99,00 base
     (NL), US $99,00, UK £89,00, rest auto; all 175 countries; 1 week free
     (from 18 Nov, no end date); display name en-US "Premium — yearly".
  2. Premium monthly — com.misura.perfin.pro.monthly (6836484584): €14,99,
     US $14,99, UK £12,99, rest auto; all countries; 1 week free; en-US name.
  In-App Purchase key "RevenueCat" (N49DMCUK8V) was already made on 10 Nov
  and is in RevenueCat with "Valid credentials".
- STILL OPEN for the App Store:
  - Small Business Program (15%): enrolment SUBMITTED 18 Nov (no associated
    accounts, under $1M); Apple emails the result — then 15% from the
    following month.
  - Display names in the other languages (only en-US now); review
    screenshot of the paywall per subscription; both subscriptions go to
    review with the first app version (Apple's rule).
  - China mainland needs extra declarations — consider leaving it out.
  4. Sandbox test: trial, restore, web-Premium account opens without paying.

## 2026-11-18 (late, Mac) — iOS: first TestFlight build (ios-port-nov18 d8873de)
- Demo has no time limit any more (website parity): DemoTimer,
  DemoTimerView (its end card rendered squeezed) and their tests removed;
  sign-in says "Look around with demo data first"; isDemo lives in AppGate.
  72/72 tests pass.
- Archived (Release, automatic signing, team 3R533T2A74) and UPLOADED to App
  Store Connect: version 1.0 build 1 — "Processing" at 20:17. Apple warns:
  from April 2027 builds must use the iOS 27 SDK (Xcode 27).
  Commands: xcodebuild … -configuration Release -destination
  generic/platform=iOS -archivePath /tmp/pf-archive/PersonalFinance.xcarchive
  -allowProvisioningUpdates archive; then -exportArchive with
  ExportOptions (method app-store-connect, destination upload). Next build:
  raise CURRENT_PROJECT_VERSION (2, 3, …).
- TestFlight internal group "Team" (automatic distribution) with Bart as
  tester. Purchases in a TestFlight build run in Apple's sandbox, free — no
  sandbox account needed.
- WATCH OUT: the app targets iOS 26.2. Bart's iPhone that Xcode saw runs
  iOS 16.2 — it can't install the app. Update that phone, or use one on 26.2+.
- After processing: App Store Connect may ask the export-compliance
  (encryption) question for the build — Bart answers (the app uses HTTPS and
  Apple's CryptoKit for the vault).
- Not yet checked on a device: Settings › Je gegevens / Premium / Juridisch,
  paywall + trial purchase, restore, web-Premium account, Read with AI,
  + Creditcard / + Contant, + Rekening toevoegen. Do it in TestFlight.

## LIVE 2026-11-18 (late) — new app icon everywhere (main 25a8384; iOS ce5e116)
- Bart: "het iOS logo overal". Source: the iOS AppIcon.png (Neon D2, 1024).
- Website: public/brand/icon-{32,64,180,192,256,512}.png; app/icon.png +
  app/apple-icon.png (browser tab, home screen; old app/icon.svg removed);
  BrandMark.tsx draws the icon (sidebar, sign-in, setup, PDF reports) — with
  `coin` a currency coin in the corner where it shows the currency (setup's
  currency step, Settings › Currency); homepage, /updates and the legal pages
  got the icon next to "Personal Finance" + a favicon link.
- iOS: BrandMark = Image("AppIconPreview") (+ coin: Settings, setup currency
  grid); LaunchMark (launch screen) = the icon with rounded corners.
- Checked: homepage (desktop + phone), app sidebar, Settings › Valuta,
  report, privacy page; iOS sign-in, Settings, launch screen.
- No /updates entry (looks, not function — Bart's rule).
- iOS build 2 (31b1f9f) uploaded 20:38 with the new icon everywhere and
  ITSAppUsesNonExemptEncryption = NO (only Apple's CryptoKit/CommonCrypto,
  Keychain and HTTPS → exempt), so builds no longer stop at "Missing
  Compliance". Build 1 still shows Missing Compliance — ignore it, use 2+.
- 18 Nov 21:00: TestFlight build 2 READY (group Team, Bart invited, expires
  in 90 days). Bart: install the TestFlight app on an iPhone with iOS 26.2+,
  accept the invite (email / TestFlight), sign in with his own account.

## TO DO — iOS (Bart, 18 Nov night) — START HERE TOMORROW
- [ ] Data on the iPhone (TestFlight build 2) "klopt geen reet van" after
      downloading: compare the app with the website for the same account,
      find what is lost or computed differently.
- [ ] Existing account → the iOS app must download the account's data
      automatically after sign-in. Now it starts the setup from scratch.
- [ ] Bart's real data is still only local (.private/finance.json); upload it
      once (Settings › Encrypted copy, Bart sets the passphrase) before
      testing with real numbers.
- [ ] Open from the November reconciliation: which account paid five
      bookings (mortgage, car and three small ones — listed in .private) —
      then 1 Nov matches the bank to within a few tens of euros.
- [ ] Not live yet on the web (web-app): balance sheet month view from the
      1st of the month; import duplicate window 3 days.

## 2026-11-19 — INCIDENT: iPhone wiped Bart's online copy (18 Nov 21:27) — fixed
- What happened: TestFlight build 2 on Bart's iPhone woke up signed in (the
  Keychain kept tokens + passphrase from an earlier install) with an OLD
  sync snapshot (~900 rows) but an almost empty store. VaultSnapshot.stamp
  turned every snapshot row missing on the device into a deletion: 896
  deletions at 20:27:11Z, uploaded as Bart's vault. The website then showed
  almost nothing. No server history existed.
- Recovery: Bart restored the wiped copy to the Mac (kept as
  .private/finance.remote-after-iphone.json), the Mac went back to the
  reconciled file (.private/finance.reconciled-nov18.json), the wiped vault
  row was deleted, Bart uploaded a clean copy (19 Nov 05:44Z, 160 kB).
- Fixes: migration 0016 vault history (last 10 replaced copies, RUN);
  iOS ios-port-nov18: stale-snapshot guard (wouldWipe), snapshot tied to
  the account, sign-out after a reinstall, new device asks the passphrase
  and takes the copy instead of starting the setup. Compiled + test compiled;
  NOT run in the simulator and NOT in a TestFlight build yet (Bart: later).
- Until a new TestFlight build: keep the app OFF the iPhone.
- Open: web vault mode applies remote tombstones too (that's how the website
  showed the wipe) — the history now makes it recoverable; a web-side
  mass-deletion guard is still a good idea. Restoring from history is by SQL
  for now (copy a history row back into encrypted_vaults).

## 2026-11-19 — money clock (LIVE 19 Nov, 24b9f76)
- Key figures: "Je geldklok" at the TOP (Bart: more relevant than the
  freedom number) — a month's income as one day of 24 h, biggest costs
  first, then time for yourself; animated dial, month picker; also a Month
  Wrapped card. lib/finance/moneyClock.ts (pure, tested),
  components/finance/MoneyClock.tsx. "Een uur van je werk" also shows the
  amount per hour around the clock (income / 730.5).
- TO DO (Bart): feature the money clock on the homepage later (like "Je
  maand op papier"), and as a share card; port to the apps later.

## 2026-11-19 — PDF: "Your wealth" pages + print after closing (LIVE 19 Nov, 24b9f76)
- Monthly report is now 2 pages. Page 2 "Je vermogen · {maand}": KPIs (equity,
  investments, on your accounts, growth from work), each holding with a month
  sparkline + %, liquidity through the month (lowest day), balance sheet vs the
  month before, benchmarks (equity / investments / MSCI World / savings rate,
  month and year so far). Logic: lib/finance/wealthReport.ts (wealthMonth, wealthYear).
- Annual report gets page 3: equity vs world market per month (bars), YTD lines
  for investments and accounts, a per-month table with a "year so far" row.
- Benchmark = IWDA.AS (iShares MSCI World, EUR) via /api/quotes, range 5y.
- After closing a month/year the celebration has "Rapport afdrukken" →
  /app/report?...&print=1, which opens the print dialog by itself (Premium only).
- Check: Bart's investments show large monthly swings (e.g. ROP +35% in Oct);
  for holdings bought in a month the start value is the cost basis — verify.
- iOS/Android: port later.
- Homepage (LIVE 19 Nov): new section #geldklok after Wrapped (visitor's own net
  pay on the 24h dial, example costs), PDF section lists the wealth pages and
  benchmarks, /updates entry 2026-11-19. Texts in public/home/i18n.js (K 228–260).

## 2026-11-19 — monthly PDF on 4 pages + automated app tests (LIVE 19 Nov, 1a4d7f6)
- Bart: "print all investments", "liquidity chart needs axes", "the clock for that
  month", "a print of the balance sheet", "longer is fine — more accurate".
  Monthly report: 1 the month · 2 wealth (KPIs, ALL holdings, benchmarks) ·
  3 money clock (PrintClock, static) + accounts through the month with axes ·
  4 balance sheet line by line (accounts per account etc.) vs the month before.
- Automated tests on FICTIONAL data (never Bart's file):
  `node scripts/app-test-data.mjs` → .private/test/finance.json (demo household);
  `node scripts/app-test.mjs nl en ar ja` → out/app-test/ (report.json, screenshots,
  PDFs). The browser carries cookie pf-local-file=test; /api/local-data then
  reads/writes .private/test/ instead of .private/finance.json (dev only).
  Checks: script/console errors, failed requests, sideways overflow, raw
  {placeholders}, NaN/undefined in text, PDF pages overflowing, a full month close.
- First run (4 languages × laptop/phone × 17 pages): clean. Found + fixed: Arabic
  annual report page 1 ran 14px over (table rows tighter). Billing 503s are expected
  locally (no Stripe keys). Not yet: a test account (layer 2: sign-in, vault sync,
  wipe guard) — Bart creates it himself (real Supabase; no local Supabase/Docker).
- Local data mode counts as Premium (dev only) so Bart can test the PDFs.

## 2026-11-19 — what it cost you in time (LIVE 19 Nov)
- Bart: work hours vs real hours for spending, "per expense really cool", also on the PDF.
- lib/finance/workHours.ts (pure, tested): workHoursFor(amount, monthlyIncome) at
  173.3 work hours a month (40 h/week, as the "An hour of your work" tile);
  workCost(income, days, rows) → total/rows in work hours + real hours (days × 24).
- Month Wrapped: new card "Wat het je kostte" after the clock (working days, real days,
  top 4 posts in work hours, € per work hour / per real hour).
- Transactions: under each expense "24 min werk" (that month's projected net income).
- PDF page 3: "Wat het je kostte" block (KPIs + table: amount, work hours, around the clock).
- App tests nl+en: 0 issues. iOS/Android: port later. Possible next: show it when
  entering an expense, and on budgets.

## 2026-11-19 — INCIDENT 2: the 18 Nov wipe came back (07:13) — fixed on web-app
- What happened: a browser tab still open since 18 Nov held the wiped data
  in memory, with ~860 deletion marks. After the clean upload (05:44Z) it
  merged that copy at 06:13Z: the marks were newer than the rows, so the
  rows went, and the tab saved the empty result. Bart then restored that
  copy onto the Mac (12:39), which emptied the Mac file too.
- Recovery: the Mac file was put back from
  .private/finance.safe-before-ipad-20261119.json (the wiped copy is kept as
  .private/finance.remote-wiped-0713.json); Bart uploaded the Mac's books.
- Fix: lib/finance/vaultMerge.ts `safeMerge` + `wipes`: if a merge would
  drop ≥20 rows and ≥25% of either side's live rows, nothing is deleted
  (every live row of both sides stays, newest wins; marks that would remove
  one are dropped). Used by the website's vault sync (FinanceProvider
  pullVault) and the Mac upload (VaultSection). Tests in vaultMerge.test.mjs.
- To port: the same safeMerge in iOS (VaultMerge.merge in VaultSync.swift)
  and Android, before the next TestFlight build.

## 2026-11-19 (afternoon, Windows) — INCIDENT 3: every row doubled after an iPad sync — fixed, LIVE
- Cause: the app writes UUIDs in UPPER case (Swift uuidString), the website in
  lower case. Merged as different strings, the iPad sent each web row back as
  a new row and marked the lower-case one deleted (snapshot diff); the web's
  safeMerge (wipe guard) saw a mass deletion and kept BOTH sides → every row
  twice.
- Web fix (LIVE, main = 0b0bf48): lib/finance/vaultMerge.ts `foldIds` — every
  id / *_id reference / household id in lower case; the same row in another
  case folded into one (newest wins, fields only the other has kept); a
  deletion or deleted mark that only exists because the row is alive in another
  case is dropped. Used by mergeData, liveOnly and safeMerge. FinanceProvider:
  a copy that needed folding is saved back at once (Opened.repaired; pullVault
  saves when the remote needed folding). Tests: 157 pass. Bart checked: his
  data is right again.
- iOS fix (ios-port-nov18 f92bca6, written on Windows, NOT BUILT): VaultMerge.fold
  (= foldIds 1:1) in merge + liveOnly; VaultSnapshot.stamp folds the export
  and compares snapshot ids in lower case (an old upper-case snapshot never
  turns rows into deletions). 3 tests in VaultSyncTests.
- Until a new TestFlight build with f92bca6: keep the app OFF the iPad and
  iPhone. Still to port to iOS: safeMerge (see INCIDENT 2). Android: same
  fold (Kotlin UUID.toString() is lower case, but fold anyway).
- If anything looks wrong: Supabase keeps the last 10 replaced copies
  (migration 0016) — restore by SQL.

## LIVE 2026-11-19 (evening, Windows) — sync safety, earlier versions, PDF polish (main = 2fd4e9c)
- iOS (ios-port-nov18 25dca1a, NOT BUILT): safeMerge / wipes ported 1:1
  (VaultMerge.safeMerge, used by sync) + tests. With f92bca6 (ids in one
  case) the app can neither wipe nor double the account's copy. Needs a Mac
  build + TestFlight build 3 before the app goes back on a device.
- Web: Settings › Earlier versions (components/finance/VaultHistorySection.tsx;
  provider vaultHistory / openVaultVersion / restoreVaultVersion): the last
  10 replaced copies (encrypted_vault_history, 0016) — look (counts, newest
  booking) and put back; today's copy goes into the history too. NOT tried
  signed in yet (needs Bart).
- PDF: axes on equity (annual p1), investments + accounts (annual p4)
  (YearAxisLine); "Your shares" against MSCI World (stock holdings only —
  crypto/metals left out; wealthReport sharesPct/sharesYear); every category
  (month: two columns > 8; year: yearWrapped.all next to the equity line);
  "Income (net)"; annual report page 2 "Your money" = the year's money clock +
  what it cost in work hours (workCost takes the period's work hours,
  workHoursIn(days)). Annual report: year · money · tax · wealth.
- Dev: signed in on the dev server (billing 503) counts as Premium.
- /updates: two lines for 19 Nov (17 languages).

## 2026-11-19 (evening) — Year Wrapped share card (LIVE, main = d082d6d, /updates line)
- components/finance/YearShare.tsx: "Share your year" under Year Wrapped
  (close-year page): canvas 1080×1920 — savings rate, months in the plus,
  equity growth %, the year month by month (no amounts), app name, link
  https://www.yourfinanceacademy.com/?ref=wrapped. "Show amounts" adds € (off
  by default). navigator.share with the file, else Download. 9 texts × 16.
- Not yet: record ?ref per account at sign-up (marketing plan: source per
  account); Month Wrapped share card; a share entry on the dashboard in
  January.

## Sign in with Apple — website AND app (Bart, 19 Nov: "kan dat ook in de app?")
- Same setup serves both: Apple Developer › Identifiers: App ID
  com.misura.perfin.Personal-Finance gets the "Sign in with Apple"
  capability; a Services ID for the web (e.g. com.yourfinanceacademy.web)
  with domain yourfinanceacademy.com + return URL
  https://cjdmrrwsyzpoiemiyyyu.supabase.co/auth/v1/callback; a Sign in with
  Apple key (.p8). Supabase › Auth › Providers › Apple: client IDs = the
  Services ID AND the bundle id (comma separated), secret = JWT from the key
  (expires every 6 months!). Email relay: register noreply@yourfinanceacademy.com.
- Web: flip NEXT_PUBLIC_PF_APPLE=on in Vercel.
- iOS: SignInWithAppleButton (AuthenticationServices) → identityToken + nonce
  → POST /auth/v1/token?grant_type=id_token {provider: apple, id_token,
  nonce}; entitlement com.apple.developer.applesignin. CODE WRITTEN
  (ios-port-nov18 2b86196, NOT BUILT): VaultCloud.signInWithApple(idToken:nonce:),
  SignInView "Continue with Apple" (white) under the sign-in button, shown
  only with "apple": true in Personal Finance/Supabase.json; entitlement added.
- To switch it on, with Bart signed in (Apple Developer + Supabase): the
  steps above, then "apple": true in Supabase.json on the Mac and
  NEXT_PUBLIC_PF_APPLE=on in Vercel; test both; /updates entry.

## Sign in with Apple — SET UP 2026-11-19 (evening, with Bart)
- Apple Developer: App ID com.misura.perfin.Personal-Finance has Sign In with
  Apple (primary; existing provisioning profiles were invalidated — Xcode's
  automatic signing makes new ones). Services ID com.yourfinanceacademy.web
  ("Personal Finance") → domains yourfinanceacademy.com,
  www.yourfinanceacademy.com, cjdmrrwsyzpoiemiyyyu.supabase.co; return URL
  https://cjdmrrwsyzpoiemiyyyu.supabase.co/auth/v1/callback. Key "Personal
  Finance Sign in with Apple", Key ID PAX56CJDHJ, Team ID 3R533T2A74.
  Email relay: noreply@yourfinanceacademy.com registered (SPF ok).
- THE KEY FILE (AuthKey_PAX56CJDHJ.p8): downloaded by Bart; he mails it to
  himself (19 Nov) so it isn't lost — that mail + his Downloads are where it
  lives. Never in git, never pasted in chat. It's needed every 6 months.
- Supabase › Auth › Apple: ENABLED, client IDs
  com.yourfinanceacademy.web,com.misura.perfin.Personal-Finance; secret =
  JWT generated by Bart with Supabase's docs tool from the .p8.
  !! The secret EXPIRES ~19 May 2027 — before then: Supabase docs › Sign in
  with Apple › generator (Account ID 3R533T2A74, Service ID
  com.yourfinanceacademy.web, Key ID PAX56CJDHJ, the .p8) → paste into
  Supabase › Auth › Apple › Secret Key → Save. Without it web sign-in with
  Apple stops (the app's native sign-in keeps working).
- Vercel: NEXT_PUBLIC_PF_APPLE=on (Production, Config), redeployed.
- iOS: set "apple": true in Personal Finance/Supabase.json on the Mac, build
  (ios-port-nov18 2b86196), test on a device.

## 2026-11-19 evening — first dashboard tile richer (on web-app)
- NetWorthCard: same live model as the Liquidity page (was the 12-month
  average pace: €1.5K apart); the month's path (1st → now solid, dashed to
  the expected month end, footer start / expected end); where it sits (bar:
  directly available, savings, investments with % ); day/month/year one
  total each, a tap splits into work / investments. The equity-over-the-
  years backdrop is gone from the tile (equity has its own pages).
- Phones: page grids minmax(0,1fr), .pf-main overflow-x clip, holdings
  result % on its own line, period switches fit (Bart: page slid sideways).
- Known, not yet fixed: annual PDF page 1 runs ~25px long; the month close
  in scripts/app-test.mjs gets stuck on the test data.
- To port to iOS: the tile (NetWorthTicker), plus the app must stop booking
  "Projected income" as a received transaction (IncomeManager.syncTransaction)
  — it polluted Bart's books on 19 Nov (cleaned up by hand).
- Liquidity model (Bart: option A, 19 Nov): netWorthFigures counts the
  market too — base = start of month at that day's prices, finished months
  include their market move, liveChange = workChange + marketChange, so
  start + change = now everywhere (tile, Liquidity page, waterfalls).
  workDone / workChange are income − spending only ("Saved this year", the
  forecast ahead). iOS NetWorthTicker / DashboardView must follow.

## 2026-11-19 late — Money model (on web-app)
- public/moneymodel.js (window.PFMoneyModel, plain script, its own styles):
  three views of how income, spending, repayment, the stock and housing
  markets move equity — flow (2D canvas), building and gravity (three.js).
- App: Dashboard › "Money model" tab (components/finance/MoneyModel.tsx):
  own books — a usual month (yearForecast's next month: salary + average
  spending; fixed without the mortgage repayment), balances from the balance
  sheet (home = property-*, mortgage = mortgage-*, the rest "money & other
  assets"), so equity = the balance sheet's. Levers: income, variable
  spending, stock market, housing market, period. three@0.149.0 (npm).
- Homepage: section #zon after the money clock — the gravity view only,
  example numbers, three levers; three r128 from cdnjs + /moneymodel.js are
  loaded when the section comes near. Homepage keys 269–294.
- Prototype artifact: https://claude.ai/artifact/QLq3AhnhTW77Ei8tMKVnFv
- Note: `npm install` drops the --no-save test tools; reinstall with
  `npm i --no-save puppeteer-core jiti` before scripts/app-test.mjs.

## 2026-11-19 late — data tests
- scripts/app-consistency.mjs [file]: read-only, 22 checks that the screens'
  numbers agree (report vs per-day chart vs categories vs raw list, the
  liquidity model's identities, balance sheet sums, money model = balance
  sheet equity). Runs as the app sees data (withAdvances). Passes on the
  test data and on Bart's own file.
- scripts/app-e2e.mjs: on fresh fictional data — Quick Add an expense and an
  income, check Transactions / Income / report / Liquidity move by exactly
  that, delete both, check everything is back. 14/14.
- scripts/app-test.mjs now builds fresh test data first (the month close
  "got stuck" because the last run had closed the month already).
- Found + fixed: the month report left spending without a category out of
  "Where it went" (categories didn't add up to spent) — now a "No category" row.
- Noticed, not changed: Quick Add dates an income in the main income
  category on the payday; Income › "Received this month" (and the report)
  count such a future-dated income as received already.

## 2026-11-19 late — iOS TestFlight build 3 uploaded
- iOS ios-port-nov18 (9bfa14c + build bump): projected income is no longer
  booked as a received transaction (IncomeManager.syncTransaction only for
  confirmed months; dropProjectedTransactions cleans old rows at launch);
  sign-in choice = two cards (start from my account / add this device);
  layout fixes (liquidity stats, points pill, donut legend below the ring on
  a phone, balance equity on one line, chart subtitle wraps). 78/78 tests.
- Build 3 archived + uploaded with xcodebuild -exportArchive (method
  app-store-connect, destination upload, team 3R533T2A74). Apple warns: from
  April 2027 uploads need the iOS 27 SDK (Xcode 27).
- After processing: install build 3 from TestFlight; only then the app back
  on iPhone/iPad (sign in, pick "Start from my account").
- Still to port: liquidity tile (month path, mix, model A), money model,
  work hours, money clock, wealth PDF pages.

## LIVE 2026-12-01 (Windows) — payday on Liquidity, fixed costs live, forecast lines (main = a1def36, /updates entry)
- "Haal ik het tot payday?" moved OFF the dashboard (Bart found it unclear,
  then too big): components/finance/PaydayTile.tsx on Liquidity (Month),
  everything open — verdict in words (ample / tight / short), left on payday,
  usual spend a day ("why the line goes down"), at most a day ("then €0 on
  payday"), line with the salary as a step up, payments list open.
  PaydayOutlook.tsx removed. Dashboard keeps "Vandaag verdiend" (TodayWorkTile).
- Dashboard Spending by category: CategoryCard counts this month's fixed costs
  (booked + upcomingFixedCosts) × month fraction, live; the donut gets the
  upcoming fixed costs too (month + this year). Same total as the Spent tile.
- YearLines (Income vs spent, Year): dashed segment runs to the expected
  month end (yearForecast[0]); dots stay on the live figures; readout adds
  "expected …"; legend "Expected month end" / "Now, live".
- New app texts only in Dutch (nl.json); other 15 languages still to add.
- To port to iOS: all three.

## Tools per computer — YouTube / podcast analysis (Bart, 1 Dec)
Plugins from the claude.ai directory (community; Bart enables them himself in claude.ai › Plugins):
- Work laptop (Windows, no admin): **YouTube Transcriber** (captions via the browser, nothing to install).
- Mac: **watch-video** (file or URL, ffmpeg keyframes + Whisper; `brew install ffmpeg yt-dlp`) — also for
  podcast audio files. TubeAlfred / Arcmira (remote services) only for personal topics.
- Without a plugin: paste the YouTube transcript ("…" → Show transcript) or give a .txt/.srt/.vtt file.
## 2026-11-30 — logic tests across tabs and tiles (branch tests-nov30)
- New: scripts/app-logic.mjs (`npm run test:logic`, needs `npm i --no-save jiti`).
  Read-only, on the data as every screen sees it (advances, repayments,
  spread split off). ~12,900 checks per time zone, at 10 moments (1 Jan
  00:30, the 1st just after midnight, mid-month, last evening of a month,
  leap day, clock-change week, 31 Dec), with and without market prices, and
  a richer household (savings, credit card, cash, investment account,
  income to receive, advances, a loan repayment, spread purchases this year
  and last). Checks: report = per-day chart = categories = month close;
  category cards = category sheet; Expenses year = its 12 months; forecast =
  Budgets; the month chart = the Liquidity tile at every day's end; every
  month's balance sheet continues the Liquidity model, no Correction line;
  accounts one by one = Accounts; PDF wealth page = balance sheet; years
  view = today's sheet; money model = equity. Plus reactions: book an
  expense / fixed cost / other income / income to receive / advance /
  repayment / spread purchase / a deleted row and every screen moves by
  exactly what it should. `--file <json>` runs it on one data file (now).
- Found and fixed (calc.ts, spread.ts):
  1. Liquidity tile: this month's variable spending counted in full at every
     moment — the month path started too low, "today" never showed today's
     spending, and an expense dated later this month counted already. Now
     from its moment (workChange, monthToDate). iOS FinanceFigures.liveSpent
     / monthToDate ported (fixes-nov28, not yet built for TestFlight).
  2. Balance sheet with market prices: past months counted the year's market
     gain twice (in Accounts and in Investments → a Correction line), this
     month's Accounts missed this month's market move. Accounts now = 1 Jan
     + workDone (income − spending), the market only in Investments.
  3. Spread purchase from an earlier year: its book value on 1 January was
     missing (Correction line, liquidity too low). netWorthFigures.spreadStart.
     The first part of a spread purchase now keeps the purchase's own moment
     (was noon: a morning purchase "hadn't happened" yet); the current sheet's
     book value counts parts up to now.
  4. Investment-type accounts weren't listed under Accounts (their balance
     showed as Correction). New group "Investment accounts" (16 languages).
- Known, by design (not failures): the Liquidity tile counts fixed costs
  still to come from the 1st; the balance sheet only what's been paid. A
  repayment on the 1st before that month's loan payment also saves the
  month's interest. A repayment on the day a loan's stand was entered counts
  as in the stand already.
- Open question for Bart: an income booked in a Salary category replaces
  the month's expected salary — a small amount there (e.g. €250) makes the
  month's income read €250 until the real salary is in.
- app-e2e Liquidity step can drift with live crypto quotes (passes on rerun).
- Salary rule changed (Bart, 30 Nov: "maak dat anders"): a Salary category
  counts as the salary once that month's Salary bookings reach half the
  usual net together; below that it's other income on top and the expected
  salary stays. calc.salaryTest + iOS FinanceFigures.isSalaryLike /
  salaryMonths (ActivityCalendar too). income.test updated.

## 2026-11-30 — four new features, WEBSITE ONLY (branch features-nov30)
Bart chose 1, 2, 3, 5 from my list; iOS follows only when he says so.
1. Payday outlook ("Haal ik het tot payday?"): dashboard (Month) card,
   lib/finance/payday.ts + components/finance/PaydayOutlook.tsx. Everyday
   accounts (checking, cash, credit) day by day to the next payday: fixed
   costs still to come (this month's, and next month's before payday),
   booked-ahead rows, known extras, usual variable spending per day; free to
   spend a day, lowest point, below-zero warning.
2. Known extras: profile.known_extras (vault only, no column; iOS keeps
   unknown profile keys). lib/finance/extras.ts; yearForecast adds them per
   month until something like it is booked; payday outlook too. Editor
   components/finance/KnownExtras.tsx on Income (income) and Expenses
   (costs), holiday-pay suggestion in May from the gross pay.
3. Subscription radar: lib/finance/subscriptions.ts — fixed costs per chain,
   yearly cost, price changes (steady amount → new amount; energy that varies
   by use is not a change), new/stopped; insurance "cancel by" within 60
   days. Expenses › Fixed costs & subscriptions (SubscriptionRadar.tsx) +
   dashboard notice PriceChangeNotice.tsx (dismiss = localStorage).
4. Tax return helper: /app/tax-return (nav "Tax return"),
   lib/finance/taxReturn.ts — 1 January balances (this year: accounts; an
   earlier year: its year close), investments on 1 Jan, debts (loans, own
   posts, negative cards), home: mortgage interest paid in the year + debt
   1 Jan / 31 Dec, salary net/gross (app's salaryTest), other income, gifts
   and medical costs to check (non-fixed, not premiums, not gym). Dutch notes
   (box 3, WOZ, jaaropgaaf) only for country NL. No tax calculated.
Tests: lib/finance/tests/features.test.mjs (16); app-logic checks forecast
with extras and the payday start; app-test covers /app/tax-return.
Translations: 74 new keys × 16 languages.
