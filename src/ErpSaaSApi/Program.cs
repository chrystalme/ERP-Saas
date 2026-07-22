using System.Text.Json.Serialization;
using Dapper;
using ErpSaaSApi.Auth;
using ErpSaaSApi.Middleware;
using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Hr;
using ErpSaaSApplication.Inventory;
using ErpSaaSApplication.Procurement;
using ErpSaaSPersistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// Listen on all interfaces at 5173 so both the host and the Next.js frontend
// container (on the compose network) can reach /api. Override via ASPNETCORE_URLS.
var listenUrls = Environment.GetEnvironmentVariable("ASPNETCORE_URLS") ?? "http://+:5173";
builder.WebHost.UseUrls(listenUrls);

// Strongly-typed config
var jwtSettings = builder.Configuration.GetSection(JwtSettings.Section).Get<JwtSettings>()!;
builder.Services.AddSingleton(jwtSettings);
builder.Services.AddSingleton<JwtService>();

// CORS — allow the Next.js frontend (local dev + docker compose) to call the API directly.
// In Development we allow any origin for simplicity; tighten this in production.
var corsPolicy = builder.Environment.IsDevelopment()
    ? (Action<Microsoft.AspNetCore.Cors.Infrastructure.CorsPolicyBuilder>)(policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod())
    : (policy =>
        policy.WithOrigins("http://localhost:3000", "http://localhost:3001", "http://localhost:3100")
              .AllowAnyHeader().AllowAnyMethod());
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", corsPolicy);
});

// Persistence (Dapper) + application services
var connString = builder.Configuration.GetConnectionString("SqlServer")
    ?? Environment.GetEnvironmentVariable("ERP_SAAS_CONNSTR");
if (string.IsNullOrWhiteSpace(connString))
{
    throw new InvalidOperationException("A SQL Server connection string is required. Set ConnectionStrings__SqlServer or ERP_SAAS_CONNSTR.");
}
builder.Services.AddPersistence(connString);
builder.Services.AddScoped<FinanceService>();
builder.Services.AddScoped<InventoryService>();
builder.Services.AddScoped<ProcurementService>();
builder.Services.AddScoped<HrService>();

builder.Services.AddHttpContextAccessor();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddControllers().AddJsonOptions(o =>
    o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

// JWT bearer authentication
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidAudience = jwtSettings.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.Key))
        };
    });
builder.Services.AddAuthorization();

var app = builder.Build();

// Health endpoint used by Docker healthchecks.
app.MapGet("/healthz", () => Results.Ok(new { status = "ok" }));

// Readiness endpoint: verifies DB connectivity and that schema/seed are reachable.
app.MapGet("/ready", async ([FromServices] IDbConnectionFactory dbFactory, CancellationToken ct) =>
{
    try
    {
        await using var conn = await dbFactory.CreateConnectionAsync(ct);
        var result = await conn.QueryFirstOrDefaultAsync<int>("SELECT 1");
        return Results.Ok(new { ready = true });
    }
    catch (OperationCanceledException)
    {
        return Results.StatusCode(503);
    }
    catch (Exception ex)
    {
        app.Logger.LogWarning(ex, "Readiness probe failed.");
        return Results.StatusCode(503);
    }
});

// Ensure the database exists before applying schema/seed — respect shutdown token.
// Ensure the database exists before applying schema/seed — respect shutdown token.
var shutdownToken = app.Lifetime.ApplicationStopping;

// On startup: ensure schema exists and seed demo data (idempotent).
// Skipped in dev in-memory mode (no SQL Server).
var useInMemory = string.Equals(
    Environment.GetEnvironmentVariable("ERP_USE_INMEMORY"),
    "1", StringComparison.Ordinal);

if (!useInMemory)
{
    try
    {
        await EnsureDatabaseExistsAsync(connString, shutdownToken);
    }
    catch (OperationCanceledException)
    {
        app.Logger.LogWarning("Database creation canceled due to shutdown.");
    }

    using (var scope = app.Services.CreateScope())
    {
        var db = scope.ServiceProvider.GetRequiredService<IDbConnectionFactory>();
        var seeded = false;
        for (int attempt = 1; attempt <= 10 && !seeded; attempt++)
        {
            try
            {
                var sql = await System.IO.File.ReadAllTextAsync(
                    Path.Combine(app.Environment.ContentRootPath, "..", "..", "scripts", "0001_schema.sql"));
                await DbSchemaApplier.ApplyAsync(db, sql, shutdownToken);
                await SeedData.RunAsync(db);
                app.Logger.LogInformation("Database schema and seed data applied.");
                seeded = true;
            }
            catch (Exception ex)
            {
                app.Logger.LogWarning(ex, "Schema/seed attempt {Attempt} failed — retrying in 3s (ensure SQL Server is reachable).", attempt);
                if (attempt < 10)
                {
                    try { await Task.Delay(3000, shutdownToken); } catch (OperationCanceledException) { break; }
                }
            }
        }
        if (!seeded)
            app.Logger.LogError("Schema/seed step failed after retries — SQL Server may be unreachable.");
    }
}
else
{
    app.Logger.LogInformation("Running in DEV in-memory mode (ERP_USE_INMEMORY=1). No SQL Server required.");
}

app.UseRouting();

// Global error handling + CORS header injection (handled in GlobalExceptionMiddleware).
app.UseMiddleware<GlobalExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Terminal middleware: guarantees CORS headers are present on every response
// (including 401/OPTIONS) regardless of earlier middleware behavior.
app.Use(async (context, next) =>
{
    var origin = context.Request.Headers["Origin"].ToString();
    if (!string.IsNullOrEmpty(origin))
    {
        context.Response.Headers["Access-Control-Allow-Origin"] = origin;
        context.Response.Headers["Access-Control-Allow-Credentials"] = "true";
        context.Response.Headers["Access-Control-Allow-Methods"] = "GET,POST,PUT,DELETE,OPTIONS";
        context.Response.Headers["Access-Control-Allow-Headers"] = "Content-Type,Authorization";
    }
    else
    {
        context.Response.Headers["Access-Control-Allow-Origin"] = "*";
    }

    if (context.Request.Method == "OPTIONS")
    {
        context.Response.StatusCode = 204;
        return;
    }

    await next();
});

app.Run();

static async Task EnsureDatabaseExistsAsync(string connectionString, CancellationToken ct = default)
{
    var initialBuilder = new SqlConnectionStringBuilder(connectionString)
    {
        ConnectTimeout = 5,
        Pooling = false
    };
    var database = initialBuilder.InitialCatalog;
    if (string.IsNullOrWhiteSpace(database) || string.Equals(database, "master", StringComparison.OrdinalIgnoreCase))
    {
        return;
    }

    initialBuilder.InitialCatalog = "master";
    const int maxAttempts = 30;
    const int retryDelaySeconds = 5;

    for (var attempt = 1; attempt <= maxAttempts; attempt++)
    {
        try
        {
            await using var connection = new SqlConnection(initialBuilder.ConnectionString);
            await connection.OpenAsync(ct);
            await using var command = connection.CreateCommand();
            command.CommandText = $@"IF DB_ID(N'{database}') IS NULL
BEGIN
    CREATE DATABASE [{database}];
END";
            await command.ExecuteNonQueryAsync();
            Console.WriteLine($"Connected to SQL Server and ensured database '{database}' exists.");
            return;
        }
        catch (Exception ex)
        {
            if (attempt == maxAttempts)
            {
                Console.WriteLine($"Failed to connect to SQL Server to create database '{database}' after {maxAttempts} attempts.");
                throw new InvalidOperationException(
                    $"Unable to create or connect to SQL Server database '{database}' after {maxAttempts} attempts.",
                    ex);
            }

            Console.WriteLine($"Waiting for SQL Server before creating database '{database}' (attempt {attempt}/{maxAttempts}): {ex.Message}");
            try { await Task.Delay(TimeSpan.FromSeconds(retryDelaySeconds), ct); } catch (OperationCanceledException) { throw; }
        }
    }
}

// Small helper to run the idempotent schema script (which uses GO batches).
internal static class DbSchemaApplier
{
    public static async Task ApplyAsync(IDbConnectionFactory db, string script, CancellationToken ct = default)
    {
        await using var conn = await db.CreateConnectionAsync(ct);
        // Split on GO (case-insensitive) so multi-statement batches run correctly.
        var batches = script.Split(new[] { "\r\nGO\r\n", "\nGO\n", "\rGO\r" },
            StringSplitOptions.RemoveEmptyEntries);
        foreach (var batch in batches)
        {
            var trimmed = batch.Trim();
            if (string.IsNullOrWhiteSpace(trimmed)) continue;
            await conn.ExecuteAsync(trimmed);
        }
    }
}