namespace ErpSaaSDomain.Common;

/// <summary>
/// Base class for all domain entities. Pure OOP — no persistence concerns.
/// </summary>
public abstract class Entity
{
    public Guid Id { get; internal set; } = Guid.NewGuid();
}

/// <summary>
/// Marks an entity as scoped to a tenant (SaaS multi-tenancy).
/// </summary>
public interface ITenantScoped
{
    Guid TenantId { get; }
}

/// <summary>
/// Auditing contract applied to mutable entities.
/// </summary>
public interface IAuditable
{
    DateTime CreatedAt { get; }
    DateTime? UpdatedAt { get; }
}
