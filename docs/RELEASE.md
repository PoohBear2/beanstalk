# Before release

## Blocking
- [ ] Xcode 26.4 or newer on the build Mac (Expo SDK 56+ will not compile on 26.1). Then `npx expo run:ios` and the iOS device pass.
- [ ] Read every Khamis-Roche coefficient against the 1994 paper and 1995 erratum (`packages/engine/src/data/krCoefficients.ts`).
- [ ] RevenueCat: project, entitlement `plus`, offering with yearly (7-day trial) and weekly products; keys into `apps/mobile/app.json` → `extra`.
- [ ] App Store Connect and Play Console products at the launch prices ($29.99/yr, $3.99/wk; test arm $39.99/yr as a second offering in a RevenueCat experiment).
- [ ] Play Console account; closed test with 12 testers for 14 days.
- [x] Name and bundle id: "Beanstalk: Height Predictor", `com.jerryzhou.Beanstalk` (registered; app record 6834224853 exists).
- [ ] Accept the Paid Applications Schedule in App Store Connect > Business (account holder only).
- [x] Website live at https://poohbear2.github.io/beanstalk-website/ (repo `PoohBear2/beanstalk-website`, folder `~/apps_I_build/beanstalk-website`; republish with `apps/web/scripts/publish.mjs`). URLs saved in App Store Connect.
- [ ] A contact email on the site's About page (Apple requires real contact details at the support URL), and review contact details.
- [ ] Website: domain in `apps/web/src/config.ts`, store URLs, app-site-association ids; deploy to Cloudflare Pages; add to Search Console and Bing.
- [ ] Weighed-meal accuracy test (60–100 meals) and 200-product barcode coverage; put the numbers on the method screen.
- [ ] A clinician reads the screening-sign wording and the food-safety wording.

- [ ] Store builds: never set `EXPO_PUBLIC_DEMO` (it enables the demo data button and the preview unlock, for screenshots only).
- [ ] Android release builds need `org.gradle.jvmargs=-Xmx4g` in `apps/mobile/android/gradle.properties` after each `expo prebuild`.
- [ ] Retake store screenshots from an iOS build (current ones are from the Android build at iPhone and iPad sizes).

## Should
- [ ] Replace the assumed range multipliers with the paper's by-age errors (`packages/engine/src/assumptions.ts`).
- [ ] Cole & Wright 2011 correlations for the percentile projection.
- [ ] Apple Declared Age Range / Play Age Signals (needs Expo SDK 57+).
- [ ] Home-screen widget; on-device photo food suggestion behind its 150-photo gate.

## Device pass (iPhone and Android)
Camera barcode and label scan, voice logging, notifications arriving, sandbox purchase and restore, PDF share, share card, backup and restore, low-end Android performance, dark mode, large text.
