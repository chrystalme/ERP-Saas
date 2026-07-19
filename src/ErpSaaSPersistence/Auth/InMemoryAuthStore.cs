using System.Collections.Concurrent;
using ErpSaaSPersistence.Auth;

namespace ErpSaaSPersistence.Auth;

/// <summary>Dev-only in-memory IAuthStore (used when ERP_USE_INMEMORY=1).</summary>
public class InMemoryAuthStore : IAuthStore
{
    private static readonly ConcurrentDictionary<string, (Guid userId, Guid tenantId, string hash, string role)> _users = new();
    private static readonly ConcurrentDictionary<string, Guid> _tenants = new();

    public Task<(Guid userId, Guid tenantId, string username, string role)?> ValidateLoginAsync(string username, string password)
    {
        if (_users.TryGetValue(username, out var u) && AuthPasswords.Verify(password, u.hash))
            return Task.FromResult<(Guid, Guid, string, string)?>((u.userId, u.tenantId, username, u.role));
        return Task.FromResult<(Guid, Guid, string, string)?>(null);
    }

    public Task<(Guid userId, Guid tenantId, string username, string role)> RegisterAsync(
        string email, string password, KycInput kyc)
    {
        var tenantKey = kyc.LegalEntityName;
        var tenantId = _tenants.GetOrAdd(tenantKey, _ => Guid.NewGuid());
        if (_users.ContainsKey(email))
            throw new InvalidOperationException("Username already exists for this tenant.");

        var userId = Guid.NewGuid();
        _users[email] = (userId, tenantId, AuthPasswords.Hash(password), "admin");
        return Task.FromResult((userId, tenantId, email, "admin"));
    }
}
