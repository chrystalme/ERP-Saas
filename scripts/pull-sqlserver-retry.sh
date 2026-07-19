#!/usr/bin/env bash
#
# pull-sqlserver-retry.sh
#
# Keeps retrying the SQL Server image pulls until one succeeds, then runs
# scripts/run-sqlserver-local.sh to prove the full SQL Server path.
# Retries forever with backoff (the Docker registry on this host throttles
# large Microsoft pulls, so they often die partway and need re-attempts).
#
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
IMAGES=("mcr.microsoft.com/mssql/server:2022-latest" "mcr.microsoft.com/azure-sql-edge:latest")

have_image() {
  docker images --format '{{.Repository}}:{{.Tag}}' | grep -qiE 'mssql/server|azure-sql-edge'
}

attempt=0
while true; do
  attempt=$((attempt + 1))
  if have_image; then
    echo ">> Image present after ${attempt} attempt(s). Proceeding to run."
    break
  fi

  echo ">> Attempt ${attempt}: pulling SQL Server images (this may stall/throttle)..."
  # Pull both; ignore individual failures, we just need one to land.
  docker pull "${IMAGES[0]}" >/tmp/pull_mssql.log 2>&1 || true
  if have_image; then
    echo ">> mssql/server landed."
    break
  fi
  docker pull "${IMAGES[1]}" >/tmp/pull_edge.log 2>&1 || true
  if have_image; then
    echo ">> azure-sql-edge landed."
    break
  fi

  echo ">> No image yet. Sleeping 60s before retry."
  sleep 60
done

echo ">> Running local SQL Server + integration tests..."
"${ROOT}/scripts/run-sqlserver-local.sh"
echo ">> ALL DONE"
