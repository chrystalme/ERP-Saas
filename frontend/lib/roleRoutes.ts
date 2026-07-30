export function getRoleHomeRoute(role?: string | null): string {
  const normalized = (role ?? "").toLowerCase();

  if (normalized === "admin" || normalized === "superadmin") {
    return "/dashboard";
  }

  if (normalized.startsWith("finance")) {
    return "/finance";
  }

  if (normalized.startsWith("procurement")) {
    return "/procurement";
  }

  if (normalized.startsWith("hr")) {
    return "/hr";
  }

  return "/hr?tab=leave-requests";
}
