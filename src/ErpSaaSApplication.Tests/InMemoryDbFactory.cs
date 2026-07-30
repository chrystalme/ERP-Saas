using System;
using Microsoft.Data.SqlClient;
using System.Threading.Tasks;

public class InMemoryDbFactory : ErpSaaSPersistence.IDbConnectionFactory
{
    public string ConnectionString => string.Empty;

    public Task<SqlConnection> CreateConnectionAsync(System.Threading.CancellationToken ct = default)
    {
        throw new NotImplementedException("InMemoryDbFactory is a placeholder; tests use direct repository instances in-memory.");
    }
}
