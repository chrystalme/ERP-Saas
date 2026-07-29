using System.Collections.Concurrent;
using ErpSaaSPersistence.Auth;

namespace ErpSaaSPersistence.Auth;

/// <summary>Dev-only in-memory IAuthStore (used when ERP_USE_INMEMORY=1).</summary>
public class InMemoryAuthStore : IAuthStore
{
    private static readonly ConcurrentDictionary<string, (Guid userId, Guid tenantId, string hash, string role, Guid? employeeId)> _users = new(StringComparer.OrdinalIgnoreCase);
    private static readonly ConcurrentDictionary<string, Guid> _tenants = new();

    public Task<(Guid userId, Guid tenantId, string username, string role, Guid? employeeId)?> ValidateLoginAsync(string username, string password)
    {
        // username is actually the email from the login request
        if (_users.TryGetValue(username, out var u) && AuthPasswords.Verify(password, u.hash))
            return Task.FromResult<(Guid, Guid, string, string, Guid?)?>((u.userId, u.tenantId, username, u.role, u.employeeId));
        return Task.FromResult<(Guid, Guid, string, string, Guid?)?>(null);
    }

    public Task<(Guid userId, Guid tenantId, string username, string role, Guid? employeeId)> RegisterAsync(
        string email, string password, KycInput kyc)
    {
        var tenantKey = kyc.LegalEntityName;
        var tenantId = _tenants.GetOrAdd(tenantKey, _ => Guid.NewGuid());
        if (_users.ContainsKey(email))
            throw new InvalidOperationException("Username already exists for this tenant.");

        var userId = Guid.NewGuid();
        _users[email] = (userId, tenantId, AuthPasswords.Hash(password), "admin", null);
        return Task.FromResult((userId, tenantId, email, "admin", (Guid?)null));
    }
}