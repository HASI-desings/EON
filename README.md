# EON — Narowal ki apni app

Food delivery for Narowal, Shakargarh and Zafarwal. Each restaurant brings its own riders, and customers pay cash on delivery.

## Downloads
| Who | Get it |
|---|---|
| **Customers** | Download page (GitHub Pages) → `EON-Customer.apk` |
| Riders | [Releases](https://github.com/HASI-desings/EON/releases/latest) → `EON-Rider.apk` |
| Restaurants | [Releases](https://github.com/HASI-desings/EON/releases/latest) → `EON-Restaurant-mac.dmg` / `EON-Restaurant-Setup.exe` |
| Admin | Download page URL + `/admin/` |

Each asset always has a stable link: `https://github.com/HASI-desings/EON/releases/latest/download/<file>`.

## Layout
```
apps/customer     Expo Router app for customers (Android APK)
apps/rider        Expo Router app for riders (Android APK)
apps/restaurant   Electron + Vite dashboard (macOS DMG, Windows EXE)
apps/admin        Vite web admin panel
(download site)    Separate repo HASI-desings/eon-download → https://eon-download.vercel.app
packages/shared   Business logic: pricing, order state machine, Food Finder, i18n, schemas (unit-tested)
packages/ui       Design tokens + web effects (SplitText, Aurora, Magnet, SpotlightCard, CountUp…)
packages/native   React Native UI kit + Reanimated effects, Supabase client, i18n/RTL, live map
supabase/         Edge functions + migrations
sql/1..5          SQL to run in order in a fresh Supabase project (see sql/README.md)
```

## Develop
```bash
pnpm install
pnpm --filter @eon/customer start     # Expo (press a for Android)
pnpm dev:restaurant                   # restaurant dashboard in the browser
pnpm dev:admin
pnpm test                             # unit tests
```
Put your client config in a root `.env`. It is gitignored. Use `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Releases (GitHub Actions)
Every push to `main` that touches the apps runs `.github/workflows/release.yml`. It builds both APKs, the DMG, the EXE and the web zips, deploys the download page to `gh-pages`, and publishes release `v0.1.<run>`.

One-time repository settings:
1. **Secrets → Actions:** add `SUPABASE_ANON_KEY` (the publishable key). Without it the apps can't reach the backend.
2. **Signing key (recommended):** add `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD` (alias `eon`). Without these, CI generates a key and keeps it in the Actions cache. That cache expires after 7 days without use, and a new key means users must uninstall before updating.
3. **Pages:** Settings → Pages → Deploy from branch → `gh-pages` / root.

iOS builds are out of scope for now.
