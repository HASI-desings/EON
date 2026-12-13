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
- **Unit tests:** 47/47 passed. They cover pricing, the order state machine (with a TypeScript↔SQL parity check), Food Finder, rider codes, hours and EWKB parsing.
- **Live backend tests:** 20/20 passed against Supabase.
- **TypeScript:** every app and package compiles cleanly. CI repeats this on every push.
- **Mac/Windows restaurant app:** ran the real Electron app headless (xvfb). It loads `app://eon/index.html` and signs in as a demo owner, and the order board shows live orders.
  - The earlier white window had two causes, both fixed. Chromium blocks module scripts loaded from `file://`, so the UI is now served over `app://`. And the CI build had no Supabase key.
- **Admin panel:** signed in as `admin@eon-demo.pk`. The dashboard stats, restaurants list and complaints load.
- **Download page:** rendered and screenshotted. A duplicate React copy and the aurora covering the content were found and fixed.
- **APKs:** built on CI and inspected. They are signed with the EON key, and the JS bundle and native libraries are present. Not run on a device here.
- **SQL:** you ran the reset and all of 1–5 successfully. The reset script was also dry-run on the live project inside a rolled-back transaction.

## Not verified here (please test on devices)
- Installing and running the APKs on a phone.
- Installing the DMG and EXE themselves. The app inside them was tested.
- Push notifications. Android needs an EAS project id or an FCM config; until then the apps skip push registration.

## Release behaviour
- A release is published only when every build succeeds.
- Before publishing, the workflow deletes all older releases and tags, so only the newest working build remains.
- Builds stop early if the Supabase key is missing.
- Gradle downloads are retried 3 times.

## Known limits / next steps
- **Pages:** turn it on under Settings → Pages → Deploy from branch `gh-pages` / root. Download page: `https://hasi-desings.github.io/EON/`. Admin: `…/EON/admin/`.
- **Signing key (recommended):** add `ANDROID_KEYSTORE_BASE64` and `ANDROID_KEYSTORE_PASSWORD` (alias `eon`). Otherwise the key lives in the Actions cache, which expires after 7 days without use.
- **Unsigned desktop builds:** macOS needs right-click → Open the first time; Windows SmartScreen needs More info → Run anyway.
- **iOS:** skipped, as you asked.
- **Rider location:** shared while the app is open during `picked_up` / `on_the_way`.
