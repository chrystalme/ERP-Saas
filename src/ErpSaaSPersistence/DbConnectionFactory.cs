using Microsoft.Data.SqlClient;

namespace ErpSaaSPersistence;

/// <summary>
/// Creates SQL Server connections from the configured connection string.
/// Centralizes the data-access technology so the rest of the app stays DB-agnostic.
/// </summary>
public interface IDbConnectionFactory
{
    Task<SqlConnection> CreateConnectionAsync(CancellationToken ct = default);
    string ConnectionString { get; }
}

public class SqlConnectionFactory : IDbConnectionFactory
{
    public string ConnectionString { get; }

    public SqlConnectionFactory(string connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new ArgumentException("Connection string is required.", nameof(connectionString));
        ConnectionString = connectionString;
    }

    public async Task<SqlConnection> CreateConnectionAsync(CancellationToken ct = default)
    {
        var conn = new SqlConnection(ConnectionString);
        await conn.OpenAsync(ct);
        return conn;
    }
}
