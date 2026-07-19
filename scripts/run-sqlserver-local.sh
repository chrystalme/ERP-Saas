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
PORT="1433"
SA_PASSWORD="ErpP...User Id=sa;Password=${SA_PASSWORD};TrustServerCertificate=True;"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SCHEMA="${ROOT}/scripts/0001_schema.sql"

echo ">> Using image: ${IMAGE}"

# ---- 1. Start the container (recreate if already exists) -------------------
if docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER}$"; then
  echo ">> Removing existing container ${CONTAINER}"
  docker rm -f "${CONTAINER}" >/dev/null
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
for i in $(seq 1 60); do
  if docker exec "${CONTAINER}" /opt/mssql-tools/bin/sqlcmd \
        -S localhost -U sa -P "${SA_PASSWORD}" -Q "SELECT 1" >/dev/null 2>&1; then
    echo ">> SQL Server is up (after ${i} attempts)"
    break
  fi
  if [ "$i" -eq 60 ]; then
    echo "!! Timed out waiting for SQL Server" >&2
    docker logs "${CONTAINER}" --tail 30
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
