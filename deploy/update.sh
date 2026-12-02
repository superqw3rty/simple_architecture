#!/usr/bin/env bash
# Runs on the VM, started by the deploy-api job over SSH: `ssh user@host 'bash -s' < deploy/update.sh`.
# Takes the latest main, installs the production dependencies, restarts the API and waits until it answers.
set -euo pipefail

APP_DIR=/opt/tv-shows
SERVICE=tv-shows-api
HEALTH_URL=http://localhost:3001/api/health

cd "$APP_DIR"
git fetch --depth 1 origin main
git reset --hard origin/main
pnpm install --prod --frozen-lockfile

sudo systemctl restart "$SERVICE"

for attempt in 1 2 3 4 5 6 7 8 9 10; do
  if curl --fail --silent --show-error "$HEALTH_URL" > /dev/null; then
    echo "API is up (attempt $attempt)"
    exit 0
  fi
  sleep 1
done

echo "API did not answer on $HEALTH_URL" >&2
sudo journalctl -u "$SERVICE" -n 30 --no-pager >&2
exit 1
