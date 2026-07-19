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
var connString = builder.Configuration.GetConnectionString("SqlServer")!;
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

// On startup: ensure schema exists and seed demo data (idempotent).
// Skipped in dev in-memory mode (no SQL Server).
var useInMemory = string.Equals(
    Environment.GetEnvironmentVariable("ERP_USE_INMEMORY"),
    "1", StringComparison.Ordinal);

if (!useInMemory)
{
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
                await DbSchemaApplier.ApplyAsync(db, sql);
                await SeedData.RunAsync(db);
                app.Logger.LogInformation("Database schema and seed data applied.");
                seeded = true;
            }
            catch (Exception ex)
            {
                app.Logger.LogWarning(ex, "Schema/seed attempt {Attempt} failed — retrying in 3s (ensure SQL Server is reachable).", attempt);
                if (attempt < 10) await Task.Delay(3000);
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

app.Run();

// Small helper to run the idempotent schema script (which uses GO batches).
internal static class DbSchemaApplier
{
    public static async Task ApplyAsync(IDbConnectionFactory db, string script)
    {
        await using var conn = await db.CreateConnectionAsync();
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
