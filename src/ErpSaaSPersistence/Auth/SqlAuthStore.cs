using Dapper;
using ErpSaaSPersistence.Auth;
using Microsoft.Data.SqlClient;

namespace ErpSaaSPersistence.Auth;

/// <summary>SQL Server-backed IAuthStore (production).</summary>
public class SqlAuthStore : IAuthStore
{
    private readonly IDbConnectionFactory _db;

    public SqlAuthStore(IDbConnectionFactory db) => _db = db;

    public async Task<(Guid userId, Guid tenantId, string username, string role, Guid? employeeId)?> ValidateLoginAsync(string username, string password)
    {
        await using var conn = await _db.CreateConnectionAsync();
        // Query by Email since the API sends email as the login identifier
        var row = await conn.QuerySingleOrDefaultAsync(
            "SELECT Id, TenantId, Username, PasswordHash, Role, EmployeeId FROM erp.Users WHERE Email=@e", new { e = username });
        if (row is null || !AuthPasswords.Verify(password, (string)row.PasswordHash))
            return null;
        var empId = row.EmployeeId;
        Guid? employeeId = null;
        if (empId != null && !(empId is DBNull))
            employeeId = (Guid)empId;
        return ((Guid)row.Id, (Guid)row.TenantId, (string)row.Username, (string)row.Role, employeeId);
    }

    public async Task<(Guid userId, Guid tenantId, string username, string role, Guid? employeeId)> RegisterAsync(
        string email, string password, KycInput kyc)
    {
        await using var conn = await _db.CreateConnectionAsync();

        // One tenant per registration; name = legal entity name.
        var tenantId = Guid.NewGuid();
        await conn.ExecuteAsync(
            "INSERT INTO erp.Tenants (Id, Name, CreatedAt) VALUES (@id, @name, SYSUTCDATETIME())",
            new { id = tenantId, name = kyc.LegalEntityName });

        // KYC profile — captured at signup, pending verification.
        await conn.ExecuteAsync(@"
            INSERT INTO erp.KycProfiles (
                Id, TenantId, LegalEntityName, EntityType, RegistrationNumber,
                CountryOfIncorp, RegisteredAddress, EstablishedDate,
                RepFullName, RepEmail, RepPhone, RepIdType, RepIdNumber,
                IsPep, AcceptedTerms, KycStatus, CreatedAt)
            VALUES (
                NEWID(), @tenantId, @legalEntityName, @entityType, @registrationNumber,
                @countryOfIncorp, @registeredAddress, @establishedDate,
                @repFullName, @repEmail, @repPhone, @repIdType, @repIdNumber,
                @isPep, @acceptedTerms, 'Submitted', SYSUTCDATETIME())",
            new
            {
                tenantId,
                legalEntityName = kyc.LegalEntityName,
                entityType = kyc.EntityType,
                registrationNumber = kyc.RegistrationNumber,
                countryOfIncorp = kyc.CountryOfIncorp,
                registeredAddress = kyc.RegisteredAddress,
                establishedDate = kyc.EstablishedDate?.ToDateTime(TimeOnly.MinValue),
                repFullName = kyc.RepFullName,
                repEmail = kyc.RepEmail,
                repPhone = kyc.RepPhone,
                repIdType = kyc.RepIdType,
                repIdNumber = kyc.RepIdNumber,
                isPep = kyc.IsPep,
                acceptedTerms = kyc.AcceptedTerms,
            });

        var exists = await conn.ExecuteScalarAsync<int>(
            "SELECT COUNT(1) FROM erp.Users WHERE TenantId=@t AND Username=@u",
            new { t = tenantId, u = email });
        if (exists > 0) throw new InvalidOperationException("Username already exists for this tenant.");

        var hash = AuthPasswords.Hash(password);
        var userId = Guid.NewGuid();
        await conn.ExecuteAsync(
            "INSERT INTO erp.Users (Id, TenantId, Username, PasswordHash, Role, CreatedAt) VALUES (@id,@t,@u,@h,@role,SYSUTCDATETIME())",
            new { id = userId, t = tenantId, u = email, h = hash, role = "Admin" });

        return (userId, tenantId, email, "Admin", null);
    }
}