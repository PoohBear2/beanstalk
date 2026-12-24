# Beanstalk

Height prediction and growth habits for teens and parents. An Expo app for iOS and Android and a static website, sharing one engine. No server, no accounts.

## Layout
- `packages/engine` — adult-height estimate with a 90% range, CDC percentiles, growth rate, screening signs.
- `packages/nutrition` — daily targets, food groups, 7-day adequacy, portions, spoken-text parser.
- `packages/food-data` — builds the bundled USDA FNDDS food database (5,432 foods).
- `packages/habits` — sleep and activity targets, forgiving streak, measure day, reminder planner, routines.
- `packages/chart-geometry` — growth chart, range bar and share card geometry for app, web and PDF.
- `packages/db` — on-device schema, migrations and repositories.
- `apps/mobile` — the app (Expo SDK 56, expo-router).
- `apps/web` — the website (Astro), 53 static pages.
- `APP-STORE-CONNECT.md` — every App Store Connect field, ready to paste. Store images are in `~/apps_I_build/beanstalk-store-assets`.
- `docs/RELEASE.md` — what must be done before release. `docs/STORE-LISTINGS.md` — listing text.

## Run
```bash
npm install
```
```bash
npm test
```
```bash
npm run build -w @beanstalk/food-data && npm run prebuild:food -w @beanstalk/mobile
```
```bash
npm run build -w @beanstalk/web
```
Android (needs JDK 17 and the Android SDK): from `apps/mobile`, `npx expo run:android`.
iOS needs Xcode 26.4 or newer: from `apps/mobile`, `npx expo run:ios`.

## Rules the code keeps
- Khamis-Roche for ages 4–17.5 with weight and both parents; CDC percentile projection otherwise (2–20); mid-parental target under 2; 18+ are told they are at adult height.
- Puberty widens the range, never moves the estimate. A first period caps the top of the range.
- Every number is in an `assumptions.ts`, marked published or assumed.
- No free tier: quiz, then a paywall with no way round it, then the app. One gate decides it (`apps/mobile/src/features/access/gate.ts`). Before the paywall the app shows only what was typed in (today's height and percentile), never the estimate.
- No calories shown, no weight goals, no food judgements. No claim that anything adds height (`test/claims.test.ts`).
- The beanstalk character (`apps/mobile/src/features/buddy`) grows with all-time check-in days and never shrinks; it is one drawing at every stage, coloured and dressed per profile, and says nothing about the person's own height.
- Analytics can only send the events and values listed in `apps/mobile/src/services/analytics.ts`; no health data.
