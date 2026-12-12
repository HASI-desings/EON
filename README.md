# EON — Offline Sales Demo

**EON** is a Foodpanda + inDrive style delivery platform for **Narowal, Pakistan**: Food · Mart · Services.
This repo is a fully offline demo for pitching restaurant owners and mart managers on a MacBook. All data is fictional.

---

## Install & run

```bash
npm install
npm run demo
```

`npm run demo` generates the icons, type-checks, builds `dist/` (PWA) and `dist-single/` (one-file backup), then serves `dist/` at **http://localhost:4173**.

## Add it to your Dock (Safari, macOS Sonoma+)

1. Run `npm run demo` and open **http://localhost:4173** in Safari.
2. Let the page load fully once, so the service worker caches everything.
3. Choose **File → Add to Dock…**, keep the name **EON**, and click **Add**.
4. EON is now a Dock app with its own icon. You can stop the server (`Ctrl+C`) and turn Wi-Fi off. It still opens and works.

**Backup:** double-click `dist-single/index.html` to open it straight from disk (file://), no server needed.

## The four ways in

| Launcher card | What it is |
|---|---|
| Restaurant Dashboard | Owner POV: live orders board, menu, riders and QR invite, earnings, Plan & Billing |
| Customer App | iPhone frame: home, restaurant, checkout, live tracking, rating, Mart, Services bidding |
| Rider App | Android frame: online toggle, incoming request, navigation, cash collection |
| Presenter Mode | All three side by side. Best for pitching. |

Click **Window** on a card to open that POV in its own sized window (phones are 430×900). **Open all three windows** opens all of them at once. Every window stays in sync live through `BroadcastChannel`, with `localStorage` as a fallback.

## Demo autopilot

The floating **▶ Run Demo Order** button plays a scripted order in about 55 seconds across every window: order, accept, prepare, rider request, pickup, live drive, delivery and cash, rating, earnings.

| Key | Action |
|---|---|
| Space | Next step |
| R | Reset demo |
| H | Hide/show demo controls |

The pill also has Pause/Resume, Next and Reset. Everything works by hand too, without the autopilot.

## The two plans (what you're selling)

Toggle **Own Delivery (Free) / Marketplace (Paid)** anywhere. The switch changes all three POVs:

- **Free:** the customer app opens on the restaurant's own **link page** (`eon.pk/shahi-karahi`), the restaurant is not in the public feed, the restaurant's own riders deliver, and commission is 0%.
- **Paid:** the restaurant appears in the main feed with a **Featured** badge, EON Fleet riders are offered on Assign, and commission is shown per order (editable, default 10%).

---

## 60-second pitch script

> **0–10s** (Presenter Mode, Free plan): "Assalam o Alaikum. This is EON, Narowal's own delivery app. Left is your dashboard, right is your customer's phone and your rider's phone."
>
> **10–20s:** "On the Free plan you keep your own riders and pay **zero commission**. Customers order through your own link or the QR on your tables." *(Point at the link page on the iPhone.)*
>
> **20–40s** (press **▶ Run Demo Order**): "A customer orders Chicken Karahi and 4 naan. See it land on your board. You accept, and the kitchen cooks. Bilal gets the request on his phone and accepts. Now the customer sees him **live on the map** with a countdown. No more 'bhai kahan ho?' calls."
>
> **40–50s:** "Delivered, cash collected, your earnings update instantly, and the customer leaves 5 stars."
>
> **50–60s** (flip the toggle to **Marketplace**): "When you want *all* of Narowal to find you, switch to Marketplace. You're **Featured** in the app, and our fleet helps at rush hour for a small commission. Start free today. Upgrade when you're ready."

---

## Project structure

```
public/icon.svg          app icon (E whose middle arm turns into speed streaks)
scripts/make-icons.mjs   sharp → 1024/512/192/180/maskable/32 PNGs
src/store.ts             shared state, BroadcastChannel sync, autopilot
src/data/                areas, restaurants/marts/workers, menu, riders, orders
src/components/          DeviceFrame, CityMap, OrderCard, Toast, PlanToggle, DemoControls, QRCode
src/components/bits/     React Bits–style SplitText, ShinyText, SpotlightCard, CountUp
src/pov/                 Launcher, RestaurantDashboard (+ dashboard/), CustomerApp, RiderApp, Presenter
```

Stack: Vite, React, TypeScript, Tailwind, Framer Motion, vite-plugin-pwa (Workbox), vite-plugin-singlefile, @fontsource and lucide-react, all bundled locally. It makes no network requests.
