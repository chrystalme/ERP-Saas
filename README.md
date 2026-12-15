# ERP SaaS

Enterprise Resource Planning (SaaS) platform built with **C# / .NET 8** (ASP.NET Core Web API)
and **SQL Server** (Dapper, no Entity Framework). The frontend is **Next.js 14 (React/TypeScript)**.

Business modules:
- **Finance** — double-entry accounting, chart of accounts, journal entries, invoices
- **Inventory** — products, warehouses, stock levels, audited movements
- **Procurement** — suppliers, purchase orders (Draft → Approved → Received)
- **HR** — departments, employees, leave requests, payroll runs
- **Dashboard** — real-data KPI cards, revenue/expense trends, expense breakdown

---

## Architecture

Layered, SOLID-compliant backend. The API depends on Application services; Application depends on
Domain interfaces; Persistence implements those interfaces with Dapper. The frontend talks to the
API over HTTP (JWT bearer auth, row-level tenant scoping).

```mermaid
flowchart TB
    subgraph Browser["Browser"]
        FE["Next.js 14 Frontend\n(React / TypeScript)\nlogin · dashboard · modules"]
    end

    subgraph API["ASP.NET Core Web API (.NET 8)"]
        AUTH["AuthController\nJWT + PBKDF2"]
        CTRL["Finance / Inventory /\nProcurement / HR /\nDashboard Controllers"]
        JWT["JwtService\n+ Global Exception\nMiddleware"]
    end

    subgraph App["Application Layer"]
        SVC["Finance / Inventory /\nProcurement / HR Services\n(DTOs, business rules)"]
    end

    subgraph Dom["Domain Layer"]
        ENT["Entities\n+ IRepository&lt;T&gt; interfaces"]
    end

    subgraph Per["Persistence Layer (Dapper)"]
        REPO["Repositories\n(SQL + idempotent seed)"]
    end

    subgraph Data["SQL Server"]
        DB[("ErpSaas DB\n17 tables")]
    end

    FE -- "HTTPS /api (JWT Bearer)" --> AUTH
    FE -- "HTTPS /api (JWT Bearer)" --> CTRL
    CTRL --> JWT
    CTRL --> SVC
    AUTH --> SVC
    SVC --> ENT
    SVC --> REPO
    REPO --> DB

    ENT -. "defines interfaces" .-> REPO
    REPO -. "implements" .-> ENT
```

**Dependency direction:** `Api → Application → Domain ← Persistence`.
Domain defines entities and `IRepository<T>`; Persistence implements them with Dapper.
No Entity Framework, no ORM.

---

## Repository layout

```
src/
  ErpSaaSDomain/          Entities + repository interfaces (no persistence deps)
  ErpSaaSApplication/     Business services + DTOs
  ErpSaaSPersistence/     Dapper repositories + SQL + idempotent seed data
  ErpSaaSApi/             ASP.NET Core Web API (controllers, JWT auth, middleware)
tests/
  ErpSaaSApplication.Tests/    xUnit unit tests (Moq)
  ErpSaaSApi.IntegrationTests/ xUnit integration tests (real SQL Server)
frontend/                 Next.js 14 app
scripts/0001_schema.sql   Idempotent SQL Server schema (17 tables)
docker-compose.yml        SQL Server + API + frontend (one command)
Makefile                  Convenience targets (up / down / build / logs)
```

---

## Prerequisites
- .NET 8 SDK
- Docker (for SQL Server + full stack)
- Node.js 18+

---

## Run the full stack (Docker)

```bash
cp .env.example .env   # then set local-only MSSQL_SA_PASSWORD and JWT_KEY in .env
make up        # starts SQL Server, API (:5173 container / :5174 host), frontend (:3000 container / :3100 host)
make logs      # tail all service logs
make down      # stop and remove containers
```

First boot applies `scripts/0001_schema.sql` and seeds ~1,100 demo rows automatically.
Open http://localhost:3100 and log in (see credentials below).

To run pieces manually instead (host ports differ from Docker):

```bash
# Backend - copy the local settings template and fill in your local values
cp src/ErpSaaSApi/appsettings.Local.example.json src/ErpSaaSApi/appsettings.Local.json
dotnet run --project src/ErpSaaSApi
# Swagger UI: http://localhost:5173/swagger

# Frontend (dev server on :3000, not Docker's :3100)
cd frontend && npm install && npm run dev
# http://localhost:3000  (proxies /api - set next.config.js API_PROXY_TARGET to
# http://localhost:5173 when running outside Docker, else it defaults to http://api:5173)
```

---

## Default login (seeded users)

Four demo accounts are seeded in the `ErpSaas` database (tenant: **Demo Tenant**, ID `11111111-1111-1111-1111-111111111111`):

| Email                    | Password          | Role                | Employee ID                            |
|--------------------------|-------------------|---------------------|----------------------------------------|
| `finance@erp.test`       | `Finance123!`     | `FinanceAdmin`      | `ab3009c9-2a2b-4b51-8e57-0178da1ac6bc` |
| `procurement@erp.test`   | `Procurement123!` | `ProcurementManager`| `abf153bd-b10a-4fe0-adff-0205ba3f5cc8` |
| `employee@erp.test`      | `Employee123!`    | `Employee`          | `858e596b-d898-45da-aa15-02090aa62e09` |
| `admin@erp.test`         | `Admin123!`       | `Admin`             | _(none)_                               |

If the database was wiped/recreated, re-create these users via `POST /api/auth/register`
(requires a legal-entity + KYC representative payload), then promote to the desired role in `erp.Users`,
or just register a fresh account at `/register` and log in.

> Note: passwords are stored as PBKDF2-SHA256 hashes (`pbkdf2:<salt>:<hash>`). The plaintext
> above exists only as a convenience for local dev. Do not ship real credentials in docs for
> any non-local environment.

---

## Tests

Unit tests (no DB):
```bash
dotnet test tests/ErpSaaSApplication.Tests
```

Integration tests (require a running SQL Server):
```bash
export ERP_SAAS_CONNSTR="Server=localhost,1435;Database=ErpSaas;User Id=sa;Password=<your-local-sa-password>;TrustServerCertificate=True;"
dotnet test tests/ErpSaaSApi.IntegrationTests
```

---

## Secrets
No credentials are committed. Local secrets live in `.env` (Docker Compose) or
`appsettings.Local.json` (`dotnet run`); both are gitignored. Copy the matching `.example`
files and use your own local-only values. The seeded login accounts listed above are demo
data for local development only.

---

## Notes / scope
- Tax engine, multi-currency, and advanced payroll are out of scope (intentionally minimal).
- Auth uses PBKDF2-hashed passwords and JWT; swap for SSO as needed.
- Multi-tenancy is row-level via `TenantId` scoping on every query.
- Next.js 14.2.x has a known critical advisory — bump to a patched 14.2.x before any deployment.
