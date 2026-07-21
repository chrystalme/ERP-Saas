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
# Requires: docker, the .NET SDK, and (for the wait loop) sqlcmd inside the
# container image at /opt/mssql-tools/bin/sqlcmd (both MS images ship it).
#
set -euo pipefail

IMAGE="${IMAGE:-mcr.microsoft.com/mssql/server:2022-latest}"
CONTAINER="erp-saas-sql"
# Host port to bind to (container always listens on 1433)
PORT="1435"
# SA password used by the container and by the integration tests (matches appsettings.json)
SA_PASSWORD="REPLACE_WITH_LOCAL_SA_PASSWORD"

# Connection string exposed to the tests when the script runs
CONNSTR="Server=localhost,${PORT};Database=ErpSaas;User Id=sa;Password=${SA_PASSWORD};TrustServerCertificate=True;"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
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
  if docker exec "${CONTAINER}" /opt/mssql-tools/bin/sqlcmd \
        -S localhost -U sa -P "${SA_PASSWORD}" -Q "SELECT 1" >/dev/null 2>&1; then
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

# ---- 3. Apply schema + seed (idempotent) -----------------------------------
echo ">> Applying schema + seed from ${SCHEMA}"
docker cp "${SCHEMA}" "${CONTAINER}:/schema.sql"
docker exec "${CONTAINER}" /opt/mssql-tools/bin/sqlcmd \
  -S localhost -U sa -P "${SA_PASSWORD}" -i /schema.sql

# ---- 4. Run the integration tests ------------------------------------------
echo ">> Running integration tests (ERP_SAAS_CONNSTR set)"
cd "${ROOT}"
ERP_SAAS_CONNSTR="${CONNSTR}" \
  dotnet test tests/ErpSaaSApi.IntegrationTests/ErpSaaSApi.IntegrationTests.csproj --nologo

echo ">> Done. Container '${CONTAINER}' is still running for manual use."
echo "   Connection: ${CONNSTR}"
