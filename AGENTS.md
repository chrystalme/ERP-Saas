# ERP SaaS

Multi-tenant ERP platform: ASP.NET Core .NET 8 Web API (Dapper, no EF) + SQL Server backend, Next.js 14 / React / TypeScript frontend. Modules: Finance, Inventory, Procurement, HR, Dashboard. Multi-tenancy is row-level via `TenantId` on every table/query.

## Layout

```
src/
  ErpSaaSDomain/          Entities + IRepository<T> interfaces (no persistence deps)
  ErpSaaSApplication/     Business services + DTOs (Finance/Hr/Inventory/Procurement)
  ErpSaaSPersistence/     Dapper repositories, DbConnectionFactory, SeedData.cs
  ErpSaaSApi/             Controllers, JWT auth (Auth/), Middleware, Program.cs
tests/
  ErpSaaSApplication.Tests/     xUnit unit tests (Moq, InMemoryDbFactory)
  ErpSaaSApi.IntegrationTests/  xUnit integration tests (real SQL Server)
frontend/                 Next.js 14 app router; lib/ = Redux store, authSlice, axios api.ts
scripts/0001_schema.sql   Idempotent schema source of truth (erp schema, ~17 tables)
docker-compose.yml        sqlserver + api + frontend
Makefile                  up / down / logs / ps / reset-db
```

Dependency direction: `Api → Application → Domain ← Persistence`.

## Commands

Full stack (Docker):
```bash
make up         # build + start all three services
make logs       # tail logs
make reset-db   # stop api, clear tables via scripts/clear-tables.sql, restart api (reseeds)
```

Backend:
```bash
dotnet run --project src/ErpSaaSApi          # needs a connection string (see Pitfalls)
dotnet test tests/ErpSaaSApplication.Tests   # unit tests, no DB
ERP_SAAS_CONNSTR="Server=localhost,1435;Database=ErpSaas;User Id=sa;Password=<your-local-sa-password>;TrustServerCertificate=True;" \
  dotnet test tests/ErpSaaSApi.IntegrationTests
./scripts/run-sqlserver-local.sh             # spins up SQL Server, applies schema+seed, runs integration tests
```

Frontend (run from `frontend/`):
```bash
npm install
npm run dev        # Next dev server, proxies /api via next.config.js rewrites
npm test           # jest
npm run lint
```

## Configuration

- API connection string: env `ConnectionStrings__SqlServer` or `ERP_SAAS_CONNSTR`; local dev can use gitignored `src/ErpSaaSApi/appsettings.Local.json` (template: `appsettings.Local.example.json`). JWT settings live under the `Jwt` config section (`Jwt__Key`, `Jwt__Issuer`, `Jwt__Audience`, `Jwt__ExpiryMinutes`); `Jwt__Key` must be at least 32 chars and Program.cs throws if missing. Docker Compose reads `MSSQL_SA_PASSWORD` and `JWT_KEY` from a gitignored `.env` (template: `.env.example`).
- Frontend API proxy target: `API_PROXY_TARGET` env (next.config.js rewrite of `/api/:path*`; compose sets `http://api:5173`, default fallback is the same).
- On startup the API applies `scripts/0001_schema.sql` and seeds demo data (~1,100 rows, 4 demo users incl. finance@erp.test / Finance123!). Path is resolved as `ContentRootPath/../../scripts/` — Dockerfile.api copies `scripts/` to `/scripts/` for this.

## Conventions

- Commits follow Conventional Commits scoped by area: `fix(frontend):`, `feat(finance,dashboard):`, `fix(persistence):`, `refactor(frontend):`.
- Backend layering is strict: Domain has zero persistence dependencies; Persistence implements Domain interfaces with Dapper (raw SQL, no ORM); Application holds business rules and DTOs.
- Authorization goes through role policies declared in `src/ErpSaaSApi/Program.cs` (`FinanceAdmin`, `FinanceApprover`, `FinanceView`, `ProcurementManager`, ...) applied via `[Authorize(Policy = ...)]`. Roles: Admin, FinanceAdmin, FinanceApprover, FinanceViewer, ProcurementManager, Employee.
- Passwords are PBKDF2-SHA256 (`pbkdf2:<salt>:<hash>`); JWT bearer auth; errors return generic app-level messages (no internal state leaked).
- Every table carries `TenantId`; every query is tenant-scoped. New entities/tables must follow this and be added to the idempotent `scripts/0001_schema.sql` (`IF NOT EXISTS` guards per table).

## Pitfalls

- Duplicate test projects exist: both `src/ErpSaaSApplication.Tests` and `tests/ErpSaaSApplication.Tests` are tracked in git. The solution (`src/ERP-Saas.sln`) references the ones under `tests/` — treat `tests/` as canonical; don't edit the stale copies under `src/`.
- Ports differ between local dev and Docker: locally the API listens on 5173 and `next dev` serves the frontend; in compose the host ports are 5174 (api) and 3100 (frontend). README's ":3001" references are outdated.
- Running integration tests requires SQL Server on localhost:1433 (compose maps 1435→1433, so use `scripts/run-sqlserver-local.sh` or adjust the connstr port).
- `frontend/jest.config.js` uses `setupFilesAfterSetup`, which is not a real Jest key (the valid one is `setupFilesAfterEnv`) — `jest.setup.ts` is effectively not loaded by that entry.
- `frontend/coverage/` is committed; regenerate rather than hand-editing.
- `make reset-db` wipes all ERP tables using the container's `MSSQL_SA_PASSWORD` from `.env` — dev only.
