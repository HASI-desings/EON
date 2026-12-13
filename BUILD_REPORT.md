# EON v0.1 — Build report

## Deliverables (GitHub Release `v0.1.<run>`)
| File | App | Built by |
|---|---|---|
| `EON-Customer.apk` | Customer app (Android) | Expo prebuild + Gradle, ubuntu runner, signed |
| `EON-Rider.apk` | Rider app (Android) | same |
| `EON-Restaurant-mac.dmg` | Restaurant dashboard (macOS universal) | electron-builder, macos runner |
| `EON-Restaurant-Setup.exe` | Restaurant dashboard (Windows x64) | electron-builder NSIS, windows runner |
| `eon-admin-web.zip`, `eon-restaurant-web.zip` | Static web builds | Vite |

The download page and admin panel are published from the `gh-pages` branch:
- Download page: `https://hasi-desings.github.io/EON/`
- Admin panel: `…/EON/admin/`

The download page offers **only the customer APK**.

## Verified in this session
- Unit tests: 47/47 passed. They cover pricing, the order state machine (with a TypeScript↔SQL parity check), Food Finder, rider codes, hours and EWKB parsing.
- Live backend tests: 20/20 passed against Supabase, before the project was paused.
- TypeScript: shared, ui, restaurant, admin, download, customer and rider all compile cleanly. CI repeats this on every push.
- The customer app bundles for Android with Metro (`expo export -p android`).
- The download page was rendered and screenshotted. Two bugs found that way are fixed: a duplicate React copy and the aurora background covering the content.

## Not verified here (please test on devices)
- Installing and running the APKs on a phone.
- The DMG and EXE launching. There was no smoke test in CI.
- Push notifications. Android needs an EAS project id or an FCM config; until then the apps skip push registration.

## Known limits / next steps
- **Supabase project is paused.** Restore it in the dashboard. Then apply the two unapplied migrations: `admin_set_plan` (only admins can change a restaurant's plan) and `admin_areas_geo`.
- **CI secrets** (Settings → Secrets → Actions):
  - `SUPABASE_ANON_KEY` is required.
  - `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD` are recommended, so the signing key is permanent.
- **Pages:** Settings → Pages → Deploy from branch `gh-pages`.
- **Unsigned desktop builds:** macOS needs right-click → Open; Windows SmartScreen needs "Run anyway".
- **iOS:** skipped, as you asked.
- **Rider location:** shared while the app is in the foreground during `picked_up` / `on_the_way`. Background tracking needs a foreground-service build (expo-task-manager is already a dependency).
