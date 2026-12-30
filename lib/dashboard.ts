




export function getDashboardPath(role?: string | null): string {
  switch (role) {
    case "admin":
      return "/dashboard/admin";
    case "manager":
      return "/dashboard/manager";
    case "customer":
      return "/dashboard/customer";
    default:
      return "/dashboard";
  }
}
