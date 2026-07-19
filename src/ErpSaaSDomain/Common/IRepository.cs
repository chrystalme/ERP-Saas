using ErpSaaSDomain.Common;

namespace ErpSaaSDomain.Common;

/// <summary>
/// Generic read/write contract for an aggregate root. Implemented in the
/// Persistence layer with Dapper. Kept in Domain so Application services depend
/// on the abstraction, not the data-access technology.
/// </summary>
public interface IRepository<T> where T : Entity
{
    Task<T?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<T>> GetAllAsync(Guid tenantId, CancellationToken ct = default);
    Task AddAsync(T entity, CancellationToken ct = default);
    Task UpdateAsync(T entity, CancellationToken ct = default);
    Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default);
}

/// <summary>
/// Unit of work boundary. Dapper commands are executed via a connection
/// provided by the persistence layer; this abstraction lets application code
/// coordinate a batch of writes without knowing about SQL.
/// </summary>
public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken ct = default);
}
