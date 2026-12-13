#!/usr/bin/env bash
# Writes the PUBLIC client config (.env) for builds. Order: config/public.env (if committed),
# then GitHub secrets of the same names override it. Only publishable values belong here.
set -euo pipefail
URL="${SUPABASE_URL:-https://ulrsdabblzkatshtdtei.supabase.co}"
KEY="${SUPABASE_ANON_KEY:-}"
if [ -f config/public.env ]; then
  set -a; . config/public.env; set +a
  URL="${SUPABASE_URL_SECRET:-${EXPO_PUBLIC_SUPABASE_URL:-$URL}}"
  KEY="${SUPABASE_ANON_KEY:-${EXPO_PUBLIC_SUPABASE_ANON_KEY:-}}"
fi
if [ -z "$KEY" ] && [ "${1:-}" = "--require" ]; then
  echo "::error title=Supabase key missing::Release builds need the Supabase publishable key. Add repo secret SUPABASE_ANON_KEY (Settings → Secrets and variables → Actions) or commit config/public.env, then re-run."
  exit 1
fi
if [ -z "$KEY" ]; then
  echo "::warning title=Supabase key missing::Add repo secret SUPABASE_ANON_KEY (the publishable key) so the apps can reach the backend."
fi
ENVF=$(printf 'EXPO_PUBLIC_SUPABASE_URL=%s\nEXPO_PUBLIC_SUPABASE_ANON_KEY=%s\nEXPO_PUBLIC_APP_ENV=%s\nVITE_SUPABASE_URL=%s\nVITE_SUPABASE_ANON_KEY=%s\nVITE_APP_ENV=%s\n' "$URL" "$KEY" "${APP_ENV:-development}" "$URL" "$KEY" "${APP_ENV:-development}")
for d in . apps/customer apps/rider; do printf '%s\n' "$ENVF" > "$d/.env"; done
echo "client env written (url=$URL, key=$([ -n "$KEY" ] && echo set || echo MISSING))"
