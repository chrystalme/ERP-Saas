#!/usr/bin/env bash
#
# run-sqlserver-local.sh
#
# One-shot: start a local SQL Server (Docker), wait until it accepts
# connections, apply the ERP schema + seed, then run the integration tests
# against the real database. Used to prove the full SQL Server path.
#
# Usage:
#   ./scripts/run-sqlserver-local.sh                                  # mssql/server:2022-latest
#   IMAGE=mcr.microsoft.com/azure-sql-edge:latest ./scripts/run-sqlserver-local.sh
#
# Requires: docker, the .NET SDK, and (for the wait loop + schema apply) sqlcmd
# inside the container at /opt/mssql-tools18/bin/sqlcmd (2022 image; azure-sql-edge
# ships it at /opt/mssql-tools/bin). Adjust SQLCMD if your image differs.
#
set -euo pipefail

IMAGE="${IMAGE:-mcr.microsoft.com/mssql/server:2022-latest}"
CONTAINER="erp-saas-sql"
# Host port to bind to (container always listens on 1433)
PORT="1435"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
# Load local credentials from .env when present (see .env.example).
if [ -f "${ROOT}/.env" ]; then
  set -a
  . "${ROOT}/.env"
  set +a
fi
SA_PASSWORD="${MSSQL_SA_PASSWORD:-}"
if [ -z "${SA_PASSWORD}" ]; then
  echo "!! MSSQL_SA_PASSWORD is not set. Copy .env.example to .env and set it." >&2
  exit 1
fi

# Connection string exposed to the tests when the script runs
CONNSTR="Server=localhost,${PORT};Database=ErpSaas;User Id=sa;Password=${SA_PASSWORD};TrustServerCertificate=True;"

SCHEMA="${ROOT}/scripts/0001_schema.sql"

echo ">> Using image: ${IMAGE}"

# ---- 1. Start the container (recreate if already exists) -------------------
if docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER}$"; then
  echo ">> Found existing container ${CONTAINER}; attempting removal"
  if docker rm -f "${CONTAINER}" >/dev/null 2>&1; then
    echo ">> Removed existing container ${CONTAINER}"
  else
    echo "!! Could not remove existing container ${CONTAINER}; will create a replacement container with a timestamped name"
    CONTAINER="${CONTAINER}-$(date +%s)"
    echo ">> New container name: ${CONTAINER}"
  fi
fi

echo ">> Starting ${CONTAINER} on port ${PORT}"
docker run -d \
  --name "${CONTAINER}" \
  -e "ACCEPT_EULA=Y" \
  -e "MSSQL_SA_PASSWORD=${SA_PASSWORD}" \
  -e "MSSQL_PID=Developer" \
  -p "${PORT}:1433" \
  "${IMAGE}" >/dev/null

# ---- 2. Wait for SQL Server to accept logins -------------------------------
echo ">> Waiting for SQL Server to accept connections..."
# Increase retries to handle longer initialization; test login with sqlcmd inside container
for i in $(seq 1 120); do
  if docker exec "${CONTAINER}" /opt/mssql-tools18/bin/sqlcmd \
        -S localhost -U sa -P "${SA_PASSWORD}" -Q "SELECT 1" -C >/dev/null 2>&1; then
    echo ">> SQL Server is up (after ${i} attempts)"
    break
  fi
  if [ "$i" -eq 120 ]; then
    echo "!! Timed out waiting for SQL Server" >&2
    docker logs "${CONTAINER}" --tail 200
    exit 1
  fi
  sleep 5
done

# ---- 3. Ensure the target database exists (schema script does NOT create it) --
echo ">> Ensuring database ErpSaas exists"
docker exec -i "${CONTAINER}" /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "${SA_PASSWORD}" -C -Q "IF DB_ID(N'ErpSaas') IS NULL CREATE DATABASE [ErpSaas];"

# ---- 4. Apply schema + seed (idempotent) into that database ----------------
echo ">> Applying schema + seed from ${SCHEMA}"
# Pipe the SQL via stdin to avoid docker cp ownership / sqlcmd file-permission issues.
docker exec -i "${CONTAINER}" /opt/mssql-tools18/bin/sqlcmd \
  -S localhost -U sa -P "${SA_PASSWORD}" -C -d ErpSaas < "${SCHEMA}"

# ---- 5. Run the integration tests ------------------------------------------
echo ">> Running integration tests (ERP_SAAS_CONNSTR set)"
cd "${ROOT}"
ERP_SAAS_CONNSTR="${CONNSTR}" \
  dotnet test tests/ErpSaaSApi.IntegrationTests/ErpSaaSApi.IntegrationTests.csproj --nologo

echo ">> Done. Container '${CONTAINER}' is still running for manual use."
echo "   Connection: ${CONNSTR}"
