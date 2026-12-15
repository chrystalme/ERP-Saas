# ERP SaaS — run the full stack with Docker.
# Usage:  make up      # build + start sqlserver, api, frontend
#         make down    # stop and remove containers
#         make logs    # tail all service logs
#         make ps      # show running services
#         make reset-db # wipe + reseed the database (api reseeds on next start)

up:
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f

ps:
	docker compose ps

# Stop, clear all ERP tables (idempotent), restart API so it reseeds.
reset-db:
	docker compose stop api
	docker compose exec -T sqlserver /bin/sh -c '/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "$$MSSQL_SA_PASSWORD" -C -d ErpSaas -i /dev/stdin' < scripts/clear-tables.sql || true
	docker compose start api

.PHONY: up down logs ps reset-db