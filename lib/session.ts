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
    // Next.js uses this thrown error internally to switch a route to dynamic rendering.
    // Let it propagate instead of treating it as an auth failure.
    const digest = (error as { digest?: string } | null)?.digest;
    if (digest === "DYNAMIC_SERVER_USAGE" || digest === "NEXT_DYNAMIC_SERVER_USAGE") {
      throw error;
    }
    console.error("[session] Failed to read session:", error);
    return null;
  }
});

export { getDashboardPath } from "@/lib/dashboard";
