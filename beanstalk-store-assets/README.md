# Beanstalk store assets

One folder per upload slot in App Store Connect. Use what is in each; nothing else is needed.

| Folder | Upload to | Size |
|---|---|---|
| `app-icon/app-icon-1024.png` | App icon (already inside the app build) | 1024 × 1024 |
| `header/header-3840x1646.png` | Version page > Header and Search Results > Header | 3840 × 1646 |
| `search-results/search-results-3840x2560.png` | Version page > Header and Search Results > Search Results | 3840 × 2560 |
| `iphone-screenshots/01–06.png` | iPhone screenshots, in this order | 1206 × 2622 |
| `ipad-screenshots/01–06.png` | iPad screenshots, in this order | 2064 × 2752 |

`extras/` holds things for elsewhere (Google Play feature graphic, social images, Android icon layers, small icon sizes). `_working/` holds the raw app captures and the scripts that draw everything.

The screens are real captures of the app with made-up demo data, taken from the Android build. Retake from an iOS build if anything looks different there.
