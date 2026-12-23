/**
 * Client-safe role routing helpers.
 * Keep this module free of server-only imports (next/headers, mongodb, etc.)
 * so Client Components can use it without pulling the auth server into the browser bundle.
 */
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
