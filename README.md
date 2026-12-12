# Liquid Glass Finance — Version 1.0

A brand-new, premium personal finance tracker built from scratch around the
actual open-source Liquid Glass components from
[bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass) (MIT).

- App name: **Liquid Glass Finance**
- Package ID: `com.samiulla.liquidglassfinance` (deliberately different from the
  older Glass Finance app, so both can install side by side)
- Android: Capacitor 8, target SDK/API 36 (Android 15+ compatible by minimum SDK; physical-device testing is still pending), offline-first
- Web: React 19 + TypeScript + Vite + Tailwind CSS v4

## Download the APK

The latest debug-signed build is published by CI as a GitHub prerelease:

`Releases → debug-latest → LiquidGlassFinance-debug.apk`

https://github.com/mullasamiullawork-rgb/liquid-glass-finance-tracker/releases/tag/debug-latest

Debug-signed with the project's fixed debug key so updates keep installing over
the previous build with data intact. It is **not** Play Store ready (that needs
a private upload key).

## What is inside

### Original Liquid Glass components (copied source, MIT)

Every file under `src/components/liquid-glass/` is the upstream implementation
from bilalgursen/liquid-glass, imported by direct file path — not a CSS
imitation. Used in the app:

| Component | Where it is used |
|---|---|
| GlassButton | Secondary actions, CSV/export, close, unlock |
| GlassActionButton | Add transaction/income/expense, transfer, add account/budget/goal/bill/investment, delete confirmations |
| GlassTabs | Bottom navigation: Home · Transactions · Budget · Analytics · More (icon-only under 480px so it fits a phone) |
| GlassSlideToConfirm | The only way a transaction is saved — slide to confirm, with error state and no double-submit |
| GlassCard | Balance hero, forms, portfolio summary, editor sheet |
| Switch (controls) | Notifications, bill reminders, hide balances, recurring bills |
| Checkbox (controls) | Show transfers filter, bill paid toggles, erase-data confirmation |
| GlassSelect | Account, category, payment method, frequency, investment type |
| GlassButtonGroup | Income/Expense/Transfer, transaction filters, analytics period, theme |
| GlassDropdownMenu | Per-row transaction / budget / goal / bill / investment actions |
| GlassMenu | Accounts "Manage" menu and per-account menus — the signature pour/grow interaction, with checkbox items, radio theme items and an Export submenu |
| GlassSearch | Global search on Home, Transactions and the Search page (transactions/accounts/categories/goals/bills/investments layers) |
| GlassInput | Amounts (with ₹ adornment), titles, notes, PIN, limits — clear-button droplet and validation shake come from the original |
| GlassDateReel | Transaction date/time, bill due dates, goal target dates |

Attribution and the full MIT text: `THIRD_PARTY_NOTICE-liquid-glass.md`.
The components depend on the public `@ui-sdk/react` / `@ui-sdk/core`
0.1.0-beta.13 packages, the same versions the reference project pins.

### Honest mobile adaptations

- Long lists (transaction rows, account rows, budget/goal/bill cards) use
  light CSS frosted rows (`.frost-row` / `.frost-panel` in `src/styles.css`)
  instead of one WebGL glass surface per row. Hero cards, forms, the editor,
  menus and navigation use the original WebGL components. This keeps scrolling
  smooth on a Poco-class GPU.
- Bottom-nav labels collapse to icons below 480px (accessible names stay).
- The date reel keeps its original draggable / momentum / keyboard interaction; its long first-use intro is disabled in forms so the current or entered date is visible immediately.
- Biometric unlock is shown disabled with an explanation: this Capacitor
  WebView build has no biometric bridge. The PIN lock is fully working.
- Bill reminders use real Android local notifications when notifications are
  enabled (09:00 on the due date); on web they are a no-op.
- Investments are **manual records only**. Current values are numbers you
  enter from your broker app — the app never invents a market price.

## Finance features

- Home: total balance, month income/expenses/net savings, savings rate,
  recent transactions, account balances, budgets, spending split, portfolio
  summary, upcoming bill, quick actions.
- Transactions: add/edit/delete/duplicate, income/expense/**transfer**
  (transfers never count as income or expenses), categories, payment methods,
  accounts, notes, date+time via GlassDateReel, search + type/period/account/
  category/payment filters, Indian-number formatting everywhere (₹1,50,000).
- Transaction creation: animated Income/Expense/Transfer group → ₹ glass
  amount → title → category/account/payment selects → date reel → notes →
  **slide-to-confirm**. Nothing saves until the slide completes; invalid
  input returns an error state and saves nothing.
- Accounts: bank/cash/UPI/savings/custom, opening balances, transfers,
  rename, guarded delete.
- Budgets: monthly category limits, spent/remaining, progress, over/near
  warnings — updates instantly when transactions save.
- Savings goals: target, target date (date reel), tracked savings (tracking
  only — it does not move account money), capped contributions.
- Bills: upcoming list, recurring flag + frequency, 09:00 reminders, marking
  paid creates a real linked expense transaction (unmarking removes it),
  payment history.
- Analytics: income vs expense bars (Daily/Weekly/Monthly/Yearly, tap a bar),
  category breakdown, savings trend, account-wise cash-flow.
- Portfolio: manual Indian stock / mutual fund / ETF / gold / other records
  with invested, current value, P&L and allocation share.
- Search page, custom categories, hide-balances privacy mode, PIN lock,
  JSON backup (PIN never exported) + restore with validation, CSV export.
- Offline-first: all data in local storage on the device; nothing syncs.

Data starts empty (three zero-balance accounts: Cash wallet, Bank account,
UPI). There is no dummy transaction data.

## Architecture

```
src/
  App.tsx                  screens, editor, slide-to-save flow, PIN lock
  lib/finance.ts           pure finance engine (balances, totals, budgets,
                           validation, backup validation, CSV, INR format)
  lib/finance.test.ts      Vitest unit tests for the engine
  components/liquid-glass/ verbatim upstream components (MIT, see notice)
  styles.css               app background, frost rows, animations
  upstream-tokens.css      token block from the reference project
android/                   generated Capacitor project (signing + version
                           come from GF_VERSION_CODE / GF_VERSION_NAME env)
```

State is one `FinanceData` object persisted to localStorage
(`liquid-glass-finance-v1`) on every change and restored on launch.

## Build

Prerequisites: Node 22+, pnpm 10 (`corepack enable`), Java 21 and the
Android SDK (platform 36, build-tools 36.0.0) for the APK.

```bash
pnpm install --frozen-lockfile
pnpm test          # finance engine tests
pnpm run build     # tsc + vite → dist/
pnpm exec cap sync android
cd android && ./gradlew assembleDebug
```

CI (`.github/workflows/android.yml`) does exactly this on every push to
`main`, verifies the APK (package, versionCode, `classes.dex`, signing cert
SHA-256 `a4d56290…507ab`), uploads it as an artifact and publishes it to the
`debug-latest` prerelease.

## Screenshots

These are browser captures of the actual app UI, not static mockups:

| Screen / interaction | Capture |
|---|---|
| Home dashboard | ![Home dashboard](docs/screenshots/home.png) |
| Transactions and filters | ![Transactions](docs/screenshots/transactions.png) |
| Monthly budgets | ![Budget](docs/screenshots/budget.png) |
| Analytics | ![Analytics](docs/screenshots/analytics.png) |
| More features | ![More](docs/screenshots/more.png) |
| Settings in Dark mode | ![Dark settings](docs/screenshots/settings-dark.png) |
| GlassMenu open | ![GlassMenu](docs/screenshots/glass-menu.png) |
| GlassMenu Export submenu | ![GlassMenu Export submenu](docs/screenshots/glass-menu-export.png) |
| Transaction date reel and slide control | ![Transaction slide](docs/screenshots/transaction-slide.png) |

## Testing

- `pnpm test` — 5/5 Vitest finance-engine tests pass, covering INR grouping
  (₹1,50,000), amount parsing, balance/totals math with transfers excluded,
  monthly totals, budget spending, input validation and backup validation.
- `pnpm run build` — TypeScript check and Vite production build pass.
- Playwright browser checks at a 390×844 phone viewport: a real pointer drag
  saves a transaction; a partial slide stores zero transactions; a real focused
  `End` key press reaches the slider end and saves exactly once; the GlassMenu
  opens, its Export submenu appears on hover and JSON backup downloads; a budget
  can be added; the visible Appearance > Dark control changes the theme and
  saved preference; and a real drag on the transaction date reel's year wheel
  changed the year 2026 -> 2027 (selected "12 Dec, 3:52 am") while storing
  zero transactions. Keyboard End is allowed to finish its spring before judging
  the result; fast headless software-rendering runs need longer than 3.2 seconds.
- Not tested on a physical Poco M6 Pro 5G: Android installation/launch, real-GPU
  frame rate and haptics, and Android notification delivery. Biometric unlock is
  intentionally unavailable in this build; investments are manual-entry only.
