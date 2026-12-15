#!/bin/sh
set -eu

escape_json() {
  printf '%s' "$1" | sed 's/[\\"]/\\&/g'
}

supabase_url="$(escape_json "${VITE_SUPABASE_URL:-}")"
supabase_anon_key="$(escape_json "${VITE_SUPABASE_ANON_KEY:-}")"

cat > /usr/share/nginx/html/env-config.js <<EOF
window.__SUPABASE_CONFIG__ = Object.freeze({
  VITE_SUPABASE_URL: "${supabase_url}",
  VITE_SUPABASE_ANON_KEY: "${supabase_anon_key}",
});
EOF
