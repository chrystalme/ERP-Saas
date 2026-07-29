namespace ErpSaaSDomain.Auth;

/// <summary>
/// User roles for role-based access control (RBAC).
/// Stored as string in database (Role column on Users table).
/// </summary>
public static class UserRoles
{
    public const string SuperAdmin = "superadmin";
    public const string Admin = "admin";
    public const string FinanceAdmin = "financeadmin";
    public const string ProcurementManager = "procurementmanager";
    public const string Employee = "employee";
    public const string DepartmentManager = "departmentmanager";

    /// <summary>All valid roles for validation.</summary>
    public static readonly IReadOnlySet<string> All = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        SuperAdmin, Admin, FinanceAdmin, ProcurementManager, Employee, DepartmentManager
    };

    /// <summary>Checks if a role string is valid.</summary>
    public static bool IsValid(string role) => All.Contains(role);
}