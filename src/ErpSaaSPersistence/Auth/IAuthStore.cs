using ErpSaaSPersistence.Auth;

/// <summary>
/// KYC details captured at registration (one per business tenant).
/// </summary>
public record KycInput(
    string LegalEntityName,
    string EntityType,
    string RegistrationNumber,
    string CountryOfIncorp,
    string RegisteredAddress,
    DateOnly? EstablishedDate,
    string RepFullName,
    string RepEmail,
    string RepPhone,
    string RepIdType,
    string RepIdNumber,
    bool IsPep,
    bool AcceptedTerms);

/// <summary>
/// Abstraction over user/tenant persistence for authentication.
/// Implementations: SqlAuthStore (SQL Server) and InMemoryAuthStore (dev mode).
/// </summary>
public interface IAuthStore
{
    Task<(Guid userId, Guid tenantId, string username, string role, Guid? employeeId)?> ValidateLoginAsync(string username, string password);
    Task<(Guid userId, Guid tenantId, string username, string role, Guid? employeeId)> RegisterAsync(
        string email, string password, KycInput kyc);
}