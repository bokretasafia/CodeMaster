#!/usr/bin/env bash
# Runs the real React app against a real (throw-away) backend: signup → learn → exercises → tools → pair programming.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/backend"
export REQUIRE_EMAIL_VERIFICATION=0 CORS_ALLOWED_ORIGINS=http://localhost DJANGO_DEBUG=1
rm -f db.sqlite3
python manage.py migrate -v0 && python manage.py seed_content
daphne -b 127.0.0.1 -p 8000 config.asgi:application >/tmp/codemaster-e2e.log 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null; rm -f "$ROOT/backend/db.sqlite3"' EXIT
sleep 3
cd "$ROOT/frontend"
CM_E2E=1 CI=true npx react-scripts test --watchAll=false
