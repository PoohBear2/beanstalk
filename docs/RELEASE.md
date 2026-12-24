# Before release

## Blocking
- [x] iOS builds come from Expo's cloud: `npx eas-cli build -p ios --profile production --auto-submit` (credentials are stored with Expo). Build 4 was submitted for review on 2026-11-12 with both subscriptions.
- [ ] (superseded) An iOS build. Either update macOS to 26.6+ and Xcode from the App Store (this Mac is on macOS 26.0 / Xcode 26.1.1, too old for Expo SDK 56+), or build in the cloud with EAS Build's free tier (`npx eas-cli build -p ios`), which needs no local Xcode.
- [ ] Read every Khamis-Roche coefficient against the 1994 paper and 1995 erratum (`packages/engine/src/data/krCoefficients.ts`).
- [x] RevenueCat: project `Beanstalk`, entitlement `plus`, offering `default` (current) with the yearly and weekly products; public iOS key in `apps/mobile/app.json`. Android key still to add.
- [ ] App Store Connect and Play Console products at the launch prices ($19.99/yr, $2.99/wk, lowered from $29.99 and $3.99 on 2026-11-15; App Store Connect was changed the same day, with other regions recalculated from the US price; Play Console has no products yet).
- [ ] Play Console account; closed test with 12 testers for 14 days.
- [x] Name and bundle id: "Beanstalk: Height Predictor", `com.jerryzhou.Beanstalk` (registered; app record 6834224853 exists).
- [x] Accept the Paid Applications Schedule in App Store Connect > Business (account holder only).
- [x] Website live at https://poohbear2.github.io/beanstalk-website/ (repo `PoohBear2/beanstalk-website`, folder `~/apps_I_build/beanstalk-website`; republish with `apps/web/scripts/publish.mjs`). URLs saved in App Store Connect.
- [x] A contact email on the site's About page (Apple requires real contact details at the support URL), and review contact details.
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
