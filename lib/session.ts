import { headers } from "next/headers";
import { cache } from "react";
import { auth, type AuthSession } from "@/lib/auth";

/**
 * Read the BetterAuth session on the server (layouts, pages, route handlers).
 * Returns null when there is no valid session or the auth store is unreachable.
 */
export const getServerSession = cache(async (): Promise<AuthSession | null> => {
  try {
    return await auth.api.getSession({ headers: await headers() });
  } catch (error) {
    console.error("[session] Failed to read session:", error);
    return null;
  }
});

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
