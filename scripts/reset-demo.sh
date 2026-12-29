#!/usr/bin/env bash
# Reset the CampusDesk local demo environment to a clean initial state.
# Stops containers, removes the local PostgreSQL volume, rebuilds/starts
# with the availability-demo profile, and waits until the app is healthy.
set -euo pipefail

cd "$(dirname "$0")/.."

echo "Stopping containers and removing demo database volume..."
docker compose down -v

echo "Starting CampusDesk with availability-demo profile..."
SPRING_PROFILES_ACTIVE=availability-demo docker compose up --build -d

url="http://127.0.0.1:${APP_PORT:-8080}/actuator/health"
echo "Waiting for $url ..."
for attempt in $(seq 1 "${HEALTH_ATTEMPTS:-45}"); do
  body="$(curl -fsS "$url" 2>/dev/null || true)"
  if [[ "$body" == *'"status":"UP"'* ]]; then
    echo "Demo reset complete after ${attempt} attempt(s): $body"
    exit 0
  fi
  sleep 2
done

echo "Health check FAILED after demo reset." >&2
docker compose logs --tail=80 app >&2 || true
exit 1
