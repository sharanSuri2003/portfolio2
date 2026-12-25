#!/usr/bin/env bash
set -euo pipefail

# Repeatable VPS deploy script for sharansuri.in
# Usage:
#   ./deploy/deploy.sh            # pull latest main, rebuild, restart, verify health
#   ./deploy/deploy.sh --no-pull  # deploy the current working tree without git pull

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
BRANCH="${DEPLOY_BRANCH:-main}"
NO_PULL=false

for arg in "$@"; do
  case "$arg" in
    --no-pull)
      NO_PULL=true
      ;;
    -h|--help)
      echo "Usage: $0 [--no-pull]"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

cd "$APP_DIR"

if [ "$NO_PULL" = false ]; then
  echo "==> Updating branch '$BRANCH' from origin..."
  git fetch origin "$BRANCH"
  git checkout "$BRANCH"
  git pull --ff-only origin "$BRANCH"
fi

PORT="3000"
if [ -f .env ]; then
  ENV_PORT="$(grep -E '^PORT=' .env | tail -n 1 | cut -d '=' -f 2- | tr -d "[:space:]\"'" || true)"
  if [ -n "$ENV_PORT" ]; then
    PORT="$ENV_PORT"
  fi
fi

echo "==> Building and starting container..."
docker compose up -d --build --remove-orphans

HEALTH_URL="http://127.0.0.1:${PORT}/api/health"
echo "==> Waiting for healthcheck at ${HEALTH_URL}..."
for i in $(seq 1 30); do
  if curl -fsS "$HEALTH_URL" >/dev/null 2>&1; then
    COMMIT="$(git rev-parse --short HEAD 2>/dev/null || echo unknown)"
    echo "==> Healthy on attempt ${i}/30 (commit ${COMMIT})."
    echo "==> Pruning dangling Docker images..."
    docker image prune -f >/dev/null || true
    exit 0
  fi
  sleep 1
done

echo "ERROR: Application did not pass healthcheck at ${HEALTH_URL} within 30s." >&2
docker compose logs --tail=50 >&2 || true
exit 1
