#!/usr/bin/env bash
# Deploy a versioned CampusDesk image to the local test environment and check its health.
#
# Usage: scripts/deploy-test.sh <image>
#   <image>  e.g. campusdesk:<commit-sha> or ghcr.io/alialiyev0/campusdesk:<commit-sha>
#
# The test environment is a separate Compose project ("campusdesk-test") with its own
# database volume, published on 127.0.0.1:${TEST_PORT:-8081}. Exits non-zero when the
# health check does not report UP, and then prints the command that restores the version
# that was running and healthy before. Rolling back means deploying the previous image again;
# see docs/process/rollback.md.
#
# HEALTH_ATTEMPTS: number of health checks, 2 seconds apart (default 45).
set -euo pipefail

image="${1:?usage: scripts/deploy-test.sh <image>}"
project="${TEST_PROJECT:-campusdesk-test}"
port="${TEST_PORT:-8081}"
url="http://127.0.0.1:${port}/actuator/health"

cd "$(dirname "$0")/.."
export APP_IMAGE="$image" APP_PORT="$port"

if ! docker image inspect "$image" >/dev/null 2>&1; then
  echo "Pulling $image"
  docker pull "$image"
fi

# Only a healthy running version is worth going back to.
previous=""
if [[ "$(curl -fsS "$url" 2>/dev/null || true)" == *'"status":"UP"'* ]]; then
  previous="$(docker inspect --format '{{.Config.Image}}' "$(docker compose -p "$project" ps -q app)")"
  echo "Previous version: $previous"
fi

echo "Deploying $image to $project on port $port"
docker compose -p "$project" up -d --no-build

echo "Waiting for $url"
for attempt in $(seq 1 "${HEALTH_ATTEMPTS:-45}"); do
  body="$(curl -fsS "$url" 2>/dev/null || true)"
  if [[ "$body" == *'"status":"UP"'* ]]; then
    echo "Health check passed after ${attempt} attempt(s): $body"
    echo "Deployed version: $image"
    exit 0
  fi
  sleep 2
done

echo "Health check FAILED for $image" >&2
docker compose -p "$project" logs --tail=80 app >&2 || true
if [[ -n "$previous" && "$previous" != "$image" ]]; then
  echo "Roll back with: scripts/deploy-test.sh $previous" >&2
fi
exit 1
