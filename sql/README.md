# EON — SQL, in run order

Run these files **in order** in the Supabase SQL editor (or `psql`) on a fresh project.
Each file is idempotent only against an empty database — run them once.

| # | File | What it does |
|---|------|--------------|
| 1 | `1_schema.sql` | Extensions (PostGIS, pgcrypto), enums and every table. |
| 2 | `2_functions.sql` | Helpers, the order state machine trigger, all RPCs (orders, Food Finder, menu, riders, reviews, reports, admin), audit triggers, new-user trigger. |
| 3 | `3_security_rls.sql` | Row Level Security on every table, policies, column-level grants and revokes. |
| 4 | `4_storage_realtime.sql` | Public `media` bucket + storage policies, realtime publication. |
| 5 | `5_seed.sql` | Demo data: Narowal / Shakargarh / Zafarwal zones, Food Finder taxonomy, 10 restaurants, 2–3 riders each, 80 tagged menu items, 20 customers, past orders + reviews, promos, banners. **Skip on production.** |

`5_seed.sql` is generated — edit `scripts/gen_seed.py` and run `python3 scripts/gen_seed.py`.

### Demo logins (seed only)
- Admin: `admin@eon-demo.pk` / `EonAdmin#2026`
- Restaurant owners: `<slug>@eon-demo.pk` / `EonDemo#2026` (e.g. `burger-junction@eon-demo.pk`)
- Customers: any seeded phone (e.g. `0300 1000000`) + OTP `123456` — works only while `app_settings.app_env = 'development'`.

Before going live: `update app_settings set value = '"production"' where key = 'app_env';` and configure an SMS provider for phone auth in the Supabase dashboard.
