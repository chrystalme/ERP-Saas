using System.Runtime.CompilerServices;

// Allow the persistence layer (Dapper mappers) to construct domain entities
// via their internal constructors, keeping the public surface minimal while
// still enabling cross-assembly hydration.
[assembly: InternalsVisibleTo("ErpSaaSPersistence")]
[assembly: InternalsVisibleTo("ErpSaaSApi")]
[assembly: InternalsVisibleTo("ErpSaaSApplication.Tests")]
[assembly: InternalsVisibleTo("ErpSaaSApi.IntegrationTests")]
