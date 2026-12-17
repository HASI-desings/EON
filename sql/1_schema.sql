-- ════════════════════════════════════════════════════════════════════
-- EON · 1 · Extensions, types and tables
-- Run order: 1_schema → 2_functions → 3_security_rls → 4_storage_realtime → 5_reference_data
-- ════════════════════════════════════════════════════════════════════
create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto with schema extensions;

-- ── enums ───────────────────────────────────────────────────────────
create type public.user_role         as enum ('customer', 'restaurant', 'rider', 'admin');
create type public.staff_role        as enum ('owner', 'manager', 'cashier');
create type public.order_status      as enum ('placed', 'accepted', 'preparing', 'ready', 'picked_up', 'on_the_way', 'delivered', 'rejected', 'cancelled');
create type public.payment_method    as enum ('cod', 'jazzcash', 'easypaisa');
create type public.plan_type         as enum ('own_delivery', 'marketplace');
create type public.restaurant_status as enum ('pending', 'approved', 'rejected', 'suspended');
create type public.rider_pay_type    as enum ('salary', 'per_delivery');
create type public.address_label     as enum ('home', 'work', 'other');
create type public.vertical          as enum ('mart', 'services');
create type public.complaint_status  as enum ('open', 'in_review', 'resolved', 'rejected');
create type public.chat_thread       as enum ('restaurant', 'rider');

-- ── settings ────────────────────────────────────────────────────────
create table public.app_settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.fee_settings (
  id                          int primary key default 1 check (id = 1),
  platform_fee                int not null default 15 check (platform_fee >= 0),
  delivery_base_fee           int not null default 60 check (delivery_base_fee >= 0),
  delivery_included_km        numeric(5,2) not null default 2,
  delivery_per_km             int not null default 15,
  delivery_max_fee            int not null default 200,
  commission_own_delivery_pct numeric(5,2) not null default 0,
  commission_marketplace_pct  numeric(5,2) not null default 10,
  featured_slot_fee_monthly   int not null default 5000,
  global_min_order            int not null default 200,
  updated_at                  timestamptz not null default now()
);

-- ── people & places ─────────────────────────────────────────────────
create table public.profiles (
  id             uuid primary key references auth.users on delete cascade,
  role           public.user_role not null default 'customer',
  full_name      text,
  phone          text unique,
  avatar_url     text,
  locale         text not null default 'en' check (locale in ('en', 'ur')),
  referral_code  text unique default upper(substr(encode(extensions.gen_random_bytes(5), 'hex'), 1, 8)),
  referred_by    uuid references public.profiles(id),
  credit_balance int not null default 0 check (credit_balance >= 0),
  expo_push_token text,
  created_at     timestamptz not null default now()
);

create table public.zones (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  name_ur    text,
  area       extensions.geography(Polygon, 4326) not null,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.areas (
  id      uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.zones on delete cascade,
  name    text not null,
  name_ur text,
  center  extensions.geography(Point, 4326) not null,
  sort    int not null default 0,
  unique (zone_id, name)
);

create table public.addresses (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles on delete cascade,
  label      public.address_label not null default 'home',
  area_id    uuid references public.areas on delete set null,
  line       text not null,
  landmark   text not null default '',
  location   extensions.geography(Point, 4326) not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.addresses (user_id);

-- ── restaurants ─────────────────────────────────────────────────────
create table public.restaurants (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  name              text not null,
  name_ur           text,
  description       text not null default '',
  phone             text,
  logo_url          text,
  cover_url         text,
  address_line      text not null default '',
  area_id           uuid references public.areas on delete set null,
  location          extensions.geography(Point, 4326) not null,
  cuisines          text[] not null default '{}',
  price_level       smallint not null default 2 check (price_level between 1 and 3),
  min_order         int not null default 0 check (min_order >= 0),
  delivery_radius_m int not null default 5000 check (delivery_radius_m between 500 and 30000),
  prep_time_min     int not null default 20 check (prep_time_min between 5 and 120),
  plan              public.plan_type not null default 'own_delivery',
  status            public.restaurant_status not null default 'pending',
  hours             jsonb not null default '{}'::jsonb,
  holidays          date[] not null default '{}',
  is_busy           boolean not null default false,
  is_paused         boolean not null default false,
  rating_avg        numeric(3,2) not null default 0,
  rating_count      int not null default 0,
  auto_print        boolean not null default false,
  setup_complete    boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index restaurants_location_gix on public.restaurants using gist (location);

create table public.restaurant_staff (
  restaurant_id uuid not null references public.restaurants on delete cascade,
  user_id       uuid not null references public.profiles on delete cascade,
  role          public.staff_role not null default 'cashier',
  created_at    timestamptz not null default now(),
  primary key (restaurant_id, user_id)
);
create index on public.restaurant_staff (user_id);

-- ── riders (restaurant-owned, join by code) ─────────────────────────
create table public.riders (
  id                uuid primary key default gen_random_uuid(),
  restaurant_id     uuid not null references public.restaurants on delete cascade,
  user_id           uuid unique references auth.users on delete set null,
  full_name         text not null,
  phone             text not null,
  photo_url         text,
  bike_number       text not null default '',
  pay_type          public.rider_pay_type not null default 'salary',
  per_delivery_rate int not null default 0 check (per_delivery_rate >= 0),
  device_id         text,
  joined_at         timestamptz,
  revoked_at        timestamptz,
  created_at        timestamptz not null default now()
);
create index on public.riders (restaurant_id);

create table public.rider_codes (
  id          uuid primary key default gen_random_uuid(),
  rider_id    uuid not null references public.riders on delete cascade,
  code_hash   text not null unique,
  code_hint   text not null,
  expires_at  timestamptz not null,
  redeemed_at timestamptz,
  revoked_at  timestamptz,
  created_by  uuid references auth.users on delete set null,
  created_at  timestamptz not null default now()
);
create index on public.rider_codes (rider_id);

create table public.rider_code_attempts (
  id         bigint generated always as identity primary key,
  device_id  text not null,
  success    boolean not null,
  created_at timestamptz not null default now()
);
create index on public.rider_code_attempts (device_id, created_at);

-- ── menu & Food Finder taxonomy ─────────────────────────────────────
create table public.dish_groups (
  id      text primary key check (id in ('fast_food', 'desi', 'dessert')),
  name_en text not null,
  name_ur text not null,
  icon    text not null,
  sort    int not null default 0
);

create table public.dish_types (
  id       uuid primary key default gen_random_uuid(),
  group_id text not null references public.dish_groups on delete cascade,
  slug     text not null unique,
  name_en  text not null,
  name_ur  text not null,
  icon     text not null default 'utensils',
  sort     int not null default 0,
  active   boolean not null default true
);

create table public.menu_categories (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  name          text not null,
  name_ur       text,
  sort          int not null default 0,
  created_at    timestamptz not null default now()
);
create index on public.menu_categories (restaurant_id);

create table public.menu_items (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid not null references public.restaurants on delete cascade,
  category_id    uuid not null references public.menu_categories on delete cascade,
  name           text not null,
  name_ur        text,
  description    text not null default '',
  image_url      text,
  base_price     int not null check (base_price >= 0),
  dish_group_id  text not null references public.dish_groups,
  is_popular     boolean not null default false,
  in_stock       boolean not null default true,
  available_from time,
  available_to   time,
  sort           int not null default 0,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index on public.menu_items (restaurant_id);
create index on public.menu_items (category_id);

create table public.item_variants (
  id         uuid primary key default gen_random_uuid(),
  item_id    uuid not null references public.menu_items on delete cascade,
  name       text not null,
  price      int not null check (price >= 0),
  is_default boolean not null default false,
  sort       int not null default 0
);
create index on public.item_variants (item_id);

create table public.item_addons (
  id      uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.menu_items on delete cascade,
  name    text not null,
  price   int not null check (price >= 0),
  max_qty int not null default 1 check (max_qty between 1 and 10),
  sort    int not null default 0
);
create index on public.item_addons (item_id);

create table public.menu_item_dish_types (
  item_id      uuid not null references public.menu_items on delete cascade,
  dish_type_id uuid not null references public.dish_types on delete cascade,
  primary key (item_id, dish_type_id)
);
create index on public.menu_item_dish_types (dish_type_id);

-- ── orders ──────────────────────────────────────────────────────────
create table public.rider_cash_handovers (
  id            uuid primary key default gen_random_uuid(),
  rider_id      uuid not null references public.riders on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  amount        int not null check (amount >= 0),
  order_count   int not null,
  marked_by     uuid references auth.users on delete set null,
  created_at    timestamptz not null default now()
);

create table public.promo_codes (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique check (code = upper(code)),
  kind           text not null check (kind in ('percent', 'flat')),
  value          int not null check (value > 0),
  max_discount   int,
  min_order      int not null default 0,
  restaurant_id  uuid references public.restaurants on delete cascade,
  starts_at      timestamptz not null default now(),
  ends_at        timestamptz,
  usage_limit    int,
  per_user_limit int not null default 1,
  active         boolean not null default true,
  created_at     timestamptz not null default now()
);

create table public.orders (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique default ('EON-' || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 6))),
  customer_id       uuid not null references public.profiles on delete restrict,
  restaurant_id     uuid not null references public.restaurants on delete restrict,
  rider_id          uuid references public.riders on delete set null,
  address_id        uuid references public.addresses on delete set null,
  customer_name     text not null default '',
  customer_phone    text not null default '',
  delivery_line     text not null,
  delivery_landmark text not null default '',
  delivery_area     text not null default '',
  delivery_location extensions.geography(Point, 4326) not null,
  distance_km       numeric(6,2) not null default 0,
  status            public.order_status not null default 'placed',
  payment_method    public.payment_method not null default 'cod',
  subtotal          int not null check (subtotal >= 0),
  delivery_fee      int not null default 0,
  platform_fee      int not null default 0,
  discount          int not null default 0,
  credit_used       int not null default 0,
  total             int not null check (total >= 0),
  commission_pct    numeric(5,2) not null default 0,
  promo_code_id     uuid references public.promo_codes on delete set null,
  note_restaurant   text not null default '',
  note_rider        text not null default '',
  scheduled_for     timestamptz,
  prep_time_min     int,
  reject_reason     text,
  cancel_reason     text,
  idempotency_key   text not null,
  cash_collected_at timestamptz,
  cash_handover_id  uuid references public.rider_cash_handovers on delete set null,
  placed_at         timestamptz not null default now(),
  accepted_at       timestamptz,
  ready_at          timestamptz,
  picked_up_at      timestamptz,
  delivered_at      timestamptz,
  updated_at        timestamptz not null default now(),
  unique (customer_id, idempotency_key)
);
create index on public.orders (restaurant_id, status);
create index on public.orders (customer_id, placed_at desc);
create index on public.orders (rider_id, status);

create table public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders on delete cascade,
  item_id      uuid references public.menu_items on delete set null,
  name         text not null,
  variant_name text,
  addons       jsonb not null default '[]'::jsonb,
  spice_level  text,
  instructions text not null default '',
  qty          int not null check (qty between 1 and 50),
  unit_price   int not null,
  line_total   int not null
);
create index on public.order_items (order_id);

create table public.order_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references public.orders on delete cascade,
  from_status public.order_status,
  to_status   public.order_status not null,
  actor_role  text not null,
  actor_id    uuid,
  note        text,
  created_at  timestamptz not null default now()
);
create index on public.order_events (order_id, created_at);

create table public.promo_redemptions (
  promo_id   uuid not null references public.promo_codes on delete cascade,
  order_id   uuid not null references public.orders on delete cascade primary key,
  user_id    uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);

create table public.rider_locations (
  id          bigint generated always as identity primary key,
  rider_id    uuid not null references public.riders on delete cascade,
  order_id    uuid not null references public.orders on delete cascade,
  location    extensions.geography(Point, 4326) not null,
  heading     real,
  speed       real,
  recorded_at timestamptz not null default now()
);
create index on public.rider_locations (order_id, recorded_at desc);

create table public.order_messages (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders on delete cascade,
  thread      public.chat_thread not null,
  sender_id   uuid references auth.users on delete set null,
  sender_role text not null check (sender_role in ('customer', 'restaurant', 'rider')),
  body        text not null check (length(body) between 1 and 1000),
  created_at  timestamptz not null default now()
);
create index on public.order_messages (order_id, created_at);

-- ── feedback & marketing ────────────────────────────────────────────
create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null unique references public.orders on delete cascade,
  customer_id   uuid not null references public.profiles on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  rider_id      uuid references public.riders on delete set null,
  food_rating   smallint not null check (food_rating between 1 and 5),
  rider_rating  smallint check (rider_rating between 1 and 5),
  tags          text[] not null default '{}',
  rider_tags    text[] not null default '{}',
  comment       text not null default '',
  photo_url     text,
  customer_name text not null default '',
  reply         text,
  replied_at    timestamptz,
  created_at    timestamptz not null default now()
);
create index on public.reviews (restaurant_id, created_at desc);

create table public.banners (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  title_ur   text,
  subtitle   text not null default '',
  image_url  text,
  bg_color   text not null default '#FFEDDF',
  deeplink   text,
  starts_at  timestamptz not null default now(),
  ends_at    timestamptz,
  sort       int not null default 0,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.featured_slots (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  starts_at     timestamptz not null,
  ends_at       timestamptz not null check (ends_at > starts_at),
  created_at    timestamptz not null default now()
);

create table public.favorites (
  user_id       uuid not null references public.profiles on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);

create table public.complaints (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders on delete cascade,
  customer_id   uuid not null references public.profiles on delete cascade,
  category      text not null,
  description   text not null,
  status        public.complaint_status not null default 'open',
  resolution    text,
  refund_amount int not null default 0,
  credit_amount int not null default 0,
  resolved_by   uuid references auth.users on delete set null,
  created_at    timestamptz not null default now(),
  resolved_at   timestamptz
);

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles on delete cascade,
  title      text not null,
  body       text not null default '',
  data       jsonb not null default '{}'::jsonb,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);

create table public.waitlist_interest (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles on delete cascade,
  vertical   public.vertical not null,
  created_at timestamptz not null default now(),
  unique (user_id, vertical)
);

create table public.audit_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid,
  action     text not null,
  entity     text not null,
  entity_id  text,
  details    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
